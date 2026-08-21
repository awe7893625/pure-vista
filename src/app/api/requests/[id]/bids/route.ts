import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// GET: List bids for a request (customer sees their request's bids)
export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: '未登入' }, { status: 401 })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sb = supabase as any

  // Verify user owns this request
  const { data: req } = await sb
    .from('service_requests')
    .select('id')
    .eq('id', id)
    .eq('customer_id', user.id)
    .single()

  if (!req) return NextResponse.json({ error: '需求不存在' }, { status: 404 })

  const { data, error } = await sb
    .from('service_request_bids')
    .select(`
      *,
      cleaner:cleaners(id, display_name, avatar_url, average_rating, total_reviews)
    `)
    .eq('request_id', id)
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

// POST: Cleaner submits a bid
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: '未登入' }, { status: 401 })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sb = supabase as any

  // Verify user is an approved cleaner
  const { data: cleanerRow } = await sb
    .from('cleaners')
    .select('id')
    .eq('profile_id', user.id)
    .eq('status', 'approved')
    .single()

  if (!cleanerRow) return NextResponse.json({ error: '需要清潔師身份' }, { status: 403 })

  // Verify request is still open
  const { data: serviceReq } = await sb
    .from('service_requests')
    .select('id, status')
    .eq('id', id)
    .eq('status', 'open')
    .single()

  if (!serviceReq) return NextResponse.json({ error: '需求不存在或已關閉' }, { status: 404 })

  const body = await request.json()
  const { proposedPrice, proposedHours, message } = body

  if (!proposedPrice) {
    return NextResponse.json({ error: '請填寫報價金額' }, { status: 400 })
  }

  const { data, error } = await sb
    .from('service_request_bids')
    .insert({
      request_id: id,
      cleaner_id: cleanerRow.id,
      proposed_price: proposedPrice,
      proposed_hours: proposedHours || null,
      message: message || null,
    })
    .select()
    .single()

  if (error) {
    if (error.code === '23505') {
      return NextResponse.json({ error: '您已對此需求出價' }, { status: 409 })
    }
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json(data, { status: 201 })
}
