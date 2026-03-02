import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: '未登入' }, { status: 401 })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sb = supabase as any
  const { data, error } = await sb
    .from('service_requests')
    .select(`
      *,
      category:categories(name, icon),
      bids:service_request_bids(
        id, proposed_price, proposed_hours, message, status, created_at,
        cleaner:cleaners(id, display_name, avatar_url, average_rating)
      )
    `)
    .eq('customer_id', user.id)
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: '未登入' }, { status: 401 })

  const body = await request.json()
  const { title, description, categoryId, preferredDate, preferredStartTime, hoursNeeded, location, district, areaSqm, budgetMax } = body

  if (!title || !location || !hoursNeeded) {
    return NextResponse.json({ error: '缺少必要欄位：標題、地點、所需時數' }, { status: 400 })
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sb = supabase as any
  const { data, error } = await sb
    .from('service_requests')
    .insert({
      customer_id: user.id,
      title,
      description: description || null,
      category_id: categoryId || null,
      preferred_date: preferredDate || null,
      preferred_start_time: preferredStartTime || null,
      hours_needed: hoursNeeded,
      location,
      district: district || null,
      area_sqm: areaSqm || null,
      budget_max: budgetMax || null,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
