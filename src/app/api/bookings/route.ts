import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateBookingNumber, calculateFinancials } from '@/lib/booking'

interface ServiceRow {
  price_per_session: number
  price_per_hour: number | null
  pricing_type: string
  duration_hours: number
}

interface CleanerRow {
  id: string
  status: string
}

interface BookingRow {
  id: string
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: '未登入' }, { status: 401 })
  }

  const body = await request.json()
  const { cleanerId, serviceId, scheduledDate, scheduledStartTime, address, areaSqm, notes, hoursBooked } = body

  if (!cleanerId || !serviceId || !scheduledDate || !scheduledStartTime || !address) {
    return NextResponse.json({ error: '缺少必要欄位' }, { status: 400 })
  }

  // SEC-3: Validate date/time formats to prevent NaN arithmetic and injection
  if (!/^\d{4}-\d{2}-\d{2}$/.test(scheduledDate)) {
    return NextResponse.json({ error: '日期格式錯誤（需為 YYYY-MM-DD）' }, { status: 400 })
  }
  if (!/^\d{2}:\d{2}$/.test(scheduledStartTime)) {
    return NextResponse.json({ error: '時間格式錯誤（需為 HH:MM）' }, { status: 400 })
  }

  // Validate scheduledDate is today or in the future
  const todayStr = new Date().toISOString().split('T')[0]
  if (scheduledDate < todayStr) {
    return NextResponse.json({ error: '預約日期不可早於今天' }, { status: 400 })
  }

  // Validate areaSqm is a positive number if provided
  if (areaSqm !== undefined && areaSqm !== null) {
    const area = Number(areaSqm)
    if (!Number.isFinite(area) || area <= 0 || area > 10000) {
      return NextResponse.json({ error: '坪數必須為正整數（1–10000）' }, { status: 400 })
    }
  }

  // Validate notes length
  if (notes !== undefined && notes !== null && String(notes).length > 500) {
    return NextResponse.json({ error: '備註說明不可超過 500 字' }, { status: 400 })
  }

  if (hoursBooked !== undefined && (hoursBooked <= 0 || hoursBooked > 24)) {
    return NextResponse.json({ error: '時數無效（1-24 小時）' }, { status: 400 })
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sb = supabase as any

  // Validate service belongs to cleaner and is active
  const { data: rawService, error: serviceError } = await sb
    .from('services')
    .select('*')
    .eq('id', serviceId)
    .eq('cleaner_id', cleanerId)
    .eq('is_active', true)
    .single()

  const service = rawService as ServiceRow | null

  if (serviceError || !service) {
    return NextResponse.json({ error: '服務不存在或已停用' }, { status: 404 })
  }

  // Validate cleaner is approved
  const { data: rawCleaner } = await sb
    .from('cleaners')
    .select('id, status')
    .eq('id', cleanerId)
    .eq('status', 'approved')
    .single()

  const cleaner = rawCleaner as CleanerRow | null

  if (!cleaner) {
    return NextResponse.json({ error: '清潔師不存在或未通過審核' }, { status: 404 })
  }

  let totalAmount: number
  if (service.pricing_type === 'hourly' && service.price_per_hour && hoursBooked) {
    totalAmount = service.price_per_hour * hoursBooked
  } else {
    totalAmount = service.price_per_session
  }

  const durationHours = service.pricing_type === 'hourly' && hoursBooked
    ? hoursBooked
    : service.duration_hours

  const { platformCommission, cleanerPayout, commissionRate } = calculateFinancials(totalAmount)

  // Calculate end time (must be done before conflict check)
  const [hours, minutes] = scheduledStartTime.split(':').map(Number)
  const endMinutes = hours * 60 + minutes + Math.round(durationHours * 60)
  const endHour = Math.floor(endMinutes / 60)
  const endMin = endMinutes % 60
  const scheduledEndTime = `${String(endHour).padStart(2, '0')}:${String(endMin).padStart(2, '0')}`

  // Check cleaner availability rules for this day
  const bookingDayOfWeek = new Date(scheduledDate + 'T00:00:00Z').getUTCDay() // 0=Sun, 1=Mon...
  const { data: availRules } = await sb
    .from('availability_rules')
    .select('start_time, end_time')
    .eq('cleaner_id', cleanerId)
    .eq('day_of_week', bookingDayOfWeek)

  if (!availRules || availRules.length === 0) {
    return NextResponse.json({ error: '清潔師此日不接單，請選擇其他日期' }, { status: 409 })
  }

  const hasAvailSlot = (availRules as { start_time: string; end_time: string }[]).some((rule) => {
    const ruleStart = rule.start_time.substring(0, 5)
    const ruleEnd = rule.end_time.substring(0, 5)
    return scheduledStartTime >= ruleStart && scheduledEndTime <= ruleEnd
  })
  if (!hasAvailSlot) {
    return NextResponse.json({ error: '清潔師此日無符合時段，請調整時間' }, { status: 409 })
  }

  // Check for scheduling conflicts — compare actual time ranges, not just dates
  const { data: rawConflicts } = await sb
    .from('bookings')
    .select('id, scheduled_start_time, scheduled_end_time')
    .eq('cleaner_id', cleanerId)
    .eq('scheduled_date', scheduledDate)
    .not('status', 'in', '("cancelled","disputed")')

  interface TimeSlot { scheduled_start_time: string; scheduled_end_time: string }
  const hasConflict = (rawConflicts as TimeSlot[] | null)?.some((b) => {
    // Overlap: new start < existing end AND new end > existing start
    return scheduledStartTime < b.scheduled_end_time && scheduledEndTime > b.scheduled_start_time
  })

  if (hasConflict) {
    return NextResponse.json({ error: '該清潔師在此時段已有預約，請選擇其他時間' }, { status: 409 })
  }

  const bookingNumber = generateBookingNumber()

  // Create booking
  const { data: rawBooking, error: bookingError } = await sb
    .from('bookings')
    .insert({
      booking_number: bookingNumber,
      customer_id: user.id,
      cleaner_id: cleanerId,
      service_id: serviceId,
      status: 'pending_payment',
      scheduled_date: scheduledDate,
      scheduled_start_time: scheduledStartTime,
      scheduled_end_time: scheduledEndTime,
      address,
      area_sqm: areaSqm || null,
      notes: notes || null,
      total_amount: totalAmount,
      platform_commission: platformCommission,
      cleaner_payout: cleanerPayout,
      commission_rate: commissionRate,
    })
    .select('id')
    .single()

  const booking = rawBooking as BookingRow | null

  if (bookingError || !booking) {
    console.error('Booking creation error:', bookingError)
    return NextResponse.json({ error: '預約建立失敗' }, { status: 500 })
  }

  // Create payment record
  await sb.from('payments').insert({
    booking_id: booking.id,
    ecpay_trade_no: bookingNumber,
    amount: totalAmount,
    status: 'pending',
  })

  // Log status
  await sb.from('booking_status_logs').insert({
    booking_id: booking.id,
    to_status: 'pending_payment',
    changed_by: user.id,
    notes: '訂單建立',
  })

  return NextResponse.json({ bookingId: booking.id, bookingNumber })
}
