import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

interface CleanerServiceRow {
  id: string
  title: string
  price_per_session: number
  pricing_type: string
  price_per_hour: number | null
  category: { name: string; slug: string } | null
}

interface CleanerRow {
  id: string
  display_name: string
  bio: string | null
  avatar_url: string | null
  city: string
  district: string | null
  total_reviews: number
  average_rating: number
  services: CleanerServiceRow[]
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const category = searchParams.get('category')
  const district = searchParams.get('district')
  const q = searchParams.get('q')
  const date = searchParams.get('date')
  const startTime = searchParams.get('startTime')
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10) || 1)
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') ?? '12', 10) || 12))

  const supabase = await createClient()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sb = supabase as any
  let query = sb
    .from('cleaners')
    .select(`
      id, display_name, bio, avatar_url, city, district,
      total_reviews, average_rating,
      services(id, title, price_per_session, pricing_type, price_per_hour, category:categories(name, slug))
    `)
    .eq('status', 'approved')

  if (district) query = query.eq('district', district)
  if (q) query = query.or(`display_name.ilike.%${q}%,bio.ilike.%${q}%`)

  const { data, error } = await query.order('average_rating', { ascending: false })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  let results = (data as CleanerRow[]) || []

  // Filter by category
  if (category) {
    results = results.filter((c) =>
      c.services?.some((s) => s.category?.slug === category)
    )
  }

  // Filter by date availability
  if (date && startTime) {
    const dayOfWeek = new Date(date + 'T00:00:00Z').getUTCDay()

    // Get all availability rules for this day of week
    const { data: availData } = await sb
      .from('availability_rules')
      .select('cleaner_id, start_time, end_time')
      .eq('day_of_week', dayOfWeek)
      .eq('is_active', true)

    // Get exceptions (blocked dates)
    const { data: exceptionData } = await sb
      .from('availability_exceptions')
      .select('cleaner_id')
      .eq('exception_date', date)
      .eq('is_blocked', true)

    const availableCleanerIds = new Set<string>()
    const blockedCleanerIds = new Set<string>((exceptionData || []).map((e: { cleaner_id: string }) => e.cleaner_id))

    for (const rule of (availData || [])) {
      if (blockedCleanerIds.has(rule.cleaner_id)) continue
      const ruleStart = rule.start_time.substring(0, 5)
      const ruleEnd = rule.end_time.substring(0, 5)
      if (startTime >= ruleStart && startTime < ruleEnd) {
        availableCleanerIds.add(rule.cleaner_id)
      }
    }

    results = results.filter((c) => availableCleanerIds.has(c.id))
  }

  const total = results.length
  const start = (page - 1) * limit
  const paginatedResults = results.slice(start, start + limit)

  return NextResponse.json({
    data: paginatedResults,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  })
}
