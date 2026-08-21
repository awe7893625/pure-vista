import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateBookingNumber, calculateFinancials } from '@/lib/booking'

interface BidRow {
  id: string
  cleaner_id: string
  proposed_price: number
  proposed_hours: number | null
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: '未登入' }, { status: 401 })

  const body = await request.json()
  const { bidId } = body

  if (!bidId) return NextResponse.json({ error: '缺少 bidId' }, { status: 400 })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sb = supabase as any

  // Verify customer owns this request and it is still open
  const { data: serviceReq } = await sb
    .from('service_requests')
    .select('id, customer_id, location, district, area_sqm, preferred_date, preferred_start_time, hours_needed')
    .eq('id', id)
    .eq('customer_id', user.id)
    .eq('status', 'open')
    .single()

  if (!serviceReq) return NextResponse.json({ error: '需求不存在或已關閉' }, { status: 404 })

  // Get the target bid
  const { data: rawBid } = await sb
    .from('service_request_bids')
    .select('id, cleaner_id, proposed_price, proposed_hours')
    .eq('id', bidId)
    .eq('request_id', id)
    .eq('status', 'pending')
    .single()

  const bid = rawBid as BidRow | null
  if (!bid) return NextResponse.json({ error: '出價不存在' }, { status: 404 })

  // ── Optimistic lock: atomically claim this bid ──────────────────────────────
  // Update bid status only if it is still 'pending'.
  // If a concurrent request already claimed it, this update affects 0 rows.
  const { data: claimedBid, error: claimError } = await sb
    .from('service_request_bids')
    .update({ status: 'accepted' })
    .eq('id', bidId)
    .eq('status', 'pending')   // guard: only matches when still pending
    .select('id')
    .single()

  if (claimError || !claimedBid) {
    // Another concurrent request already claimed this bid
    return NextResponse.json({ error: '此出價已被接受或已取消，請重新整理' }, { status: 409 })
  }

  // Also mark the request as matched (guard on status=open to catch duplicate requests)
  const { data: matchedReq, error: matchError } = await sb
    .from('service_requests')
    .update({
      status: 'matched',
      matched_cleaner_id: bid.cleaner_id,
      matched_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('status', 'open')      // guard: only matches when request is still open
    .select('id')
    .single()

  if (matchError || !matchedReq) {
    // DB-4: Rollback the bid claim with error logging
    const { error: rbError } = await sb.from('service_request_bids').update({ status: 'pending' }).eq('id', bidId)
    if (rbError) console.error('DB-4: rollback bid claim failed', rbError)
    return NextResponse.json({ error: '需求已被其他操作佔用，請重新整理' }, { status: 409 })
  }

  // Reject all other pending bids on this request
  await sb
    .from('service_request_bids')
    .update({ status: 'rejected' })
    .eq('request_id', id)
    .neq('id', bidId)
    .eq('status', 'pending')

  const totalAmount = bid.proposed_price
  const hoursBooked = bid.proposed_hours ?? serviceReq.hours_needed
  const { platformCommission, cleanerPayout, commissionRate } = calculateFinancials(totalAmount)

  const scheduledDate = serviceReq.preferred_date || new Date().toISOString().split('T')[0]
  const scheduledStartTime = serviceReq.preferred_start_time || '09:00'
  const [h, m] = scheduledStartTime.split(':').map(Number)
  const endMinutes = h * 60 + m + Math.round(hoursBooked * 60)
  const scheduledEndTime = `${String(Math.floor(endMinutes / 60)).padStart(2, '0')}:${String(endMinutes % 60).padStart(2, '0')}`

  const bookingNumber = generateBookingNumber()

  // Create booking (service_id is nullable after migration 004)
  const { data: booking, error: bookingError } = await sb
    .from('bookings')
    .insert({
      booking_number: bookingNumber,
      customer_id: user.id,
      cleaner_id: bid.cleaner_id,
      service_id: null,
      status: 'pending_payment',
      scheduled_date: scheduledDate,
      scheduled_start_time: scheduledStartTime,
      scheduled_end_time: scheduledEndTime,
      address: serviceReq.location,
      district: serviceReq.district || null,
      area_sqm: serviceReq.area_sqm || null,
      notes: `來自需求媒合，需求編號：${id}`,
      total_amount: totalAmount,
      platform_commission: platformCommission,
      cleaner_payout: cleanerPayout,
      commission_rate: commissionRate,
    })
    .select('id')
    .single()

  if (bookingError || !booking) {
    // DB-4: Rollback — reopen bid and request, log errors
    const { error: rbBidError } = await sb.from('service_request_bids').update({ status: 'pending' }).eq('id', bidId)
    if (rbBidError) console.error('DB-4: rollback bid status failed', rbBidError)
    const { error: rbReqError } = await sb.from('service_requests').update({ status: 'open', matched_cleaner_id: null, matched_at: null }).eq('id', id)
    if (rbReqError) console.error('DB-4: rollback service request failed', rbReqError)
    return NextResponse.json({ error: '建立訂單失敗' }, { status: 500 })
  }

  // Create payment record
  await sb.from('payments').insert({
    booking_id: booking.id,
    ecpay_trade_no: bookingNumber,
    amount: totalAmount,
    status: 'pending',
  })

  // Log booking status
  await sb.from('booking_status_logs').insert({
    booking_id: booking.id,
    to_status: 'pending_payment',
    changed_by: user.id,
    notes: '需求媒合成立',
  })

  return NextResponse.json({ bookingId: booking.id, bookingNumber })
}
