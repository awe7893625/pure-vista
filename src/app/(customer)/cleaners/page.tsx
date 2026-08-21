import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

const PAGE_SIZE = 12

interface SearchParams {
  category?: string
  q?: string
  district?: string
  date?: string
  startTime?: string
  page?: string
}

interface CategoryRow {
  id: string
  name: string
  slug: string
  icon: string | null
}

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

async function searchCleaners(params: SearchParams): Promise<{ results: CleanerRow[]; total: number }> {
  // Use supabase directly for SSR
  const supabase = await createClient()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sb = supabase as any
  let query = sb
    .from('cleaners')
    .select(`
      id, display_name, bio, avatar_url, city, district,
      total_reviews, average_rating,
      services!inner(id, title, price_per_session, pricing_type, price_per_hour, category_id,
        category:categories(name, slug))
    `)
    .eq('status', 'approved')
    .eq('services.is_active', true)

  if (params.category) query = query.eq('services.category.slug', params.category)
  if (params.district) query = query.eq('district', params.district)
  if (params.q) query = query.or(`display_name.ilike.%${params.q}%,bio.ilike.%${params.q}%`)

  const { data } = await query.order('average_rating', { ascending: false })
  let results = (data as unknown as CleanerRow[]) || []

  // Date/time filter
  if (params.date && params.startTime) {
    const dayOfWeek = new Date(params.date + 'T00:00:00Z').getUTCDay()
    const { data: availData } = await sb
      .from('availability_rules')
      .select('cleaner_id, start_time, end_time')
      .eq('day_of_week', dayOfWeek)
      .eq('is_active', true)
    const { data: exceptionData } = await sb
      .from('availability_exceptions')
      .select('cleaner_id')
      .eq('exception_date', params.date)
      .eq('is_blocked', true)

    const blockedIds = new Set<string>((exceptionData || []).map((e: { cleaner_id: string }) => e.cleaner_id))
    const availableIds = new Set<string>()
    for (const rule of (availData || [])) {
      if (blockedIds.has(rule.cleaner_id)) continue
      const rStart = rule.start_time.substring(0, 5)
      const rEnd = rule.end_time.substring(0, 5)
      if (params.startTime! >= rStart && params.startTime! < rEnd) {
        availableIds.add(rule.cleaner_id)
      }
    }
    results = results.filter((c) => availableIds.has(c.id))
  }

  const total = results.length
  const page = Math.max(1, parseInt(params.page ?? '1', 10) || 1)
  const start = (page - 1) * PAGE_SIZE
  return { results: results.slice(start, start + PAGE_SIZE), total }
}

async function getCategories() {
  const supabase = await createClient()
  const { data } = await supabase.from('categories').select('*').eq('is_active', true).order('sort_order')
  return (data as unknown as CategoryRow[]) || []
}

export default async function CleanersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const params = await searchParams
  const currentPage = Math.max(1, parseInt(params.page ?? '1', 10) || 1)
  const [{ results: cleaners, total }, categories] = await Promise.all([
    searchCleaners(params),
    getCategories(),
  ])
  const totalPages = Math.ceil(total / PAGE_SIZE)

  const hasDateFilter = !!(params.date && params.startTime)

  function buildPageHref(page: number) {
    const qs = new URLSearchParams()
    if (params.category) qs.set('category', params.category)
    if (params.q) qs.set('q', params.q)
    if (params.district) qs.set('district', params.district)
    if (params.date) qs.set('date', params.date)
    if (params.startTime) qs.set('startTime', params.startTime)
    if (page > 1) qs.set('page', String(page))
    const str = qs.toString()
    return `/cleaners${str ? '?' + str : ''}`
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-semibold text-[#1A1A1A] mb-2">尋找清潔師</h1>
        <p className="text-[#6B7280]">找到最適合你的專業清潔師</p>
      </div>

      {/* Date/Time Search */}
      <form method="GET" action="/cleaners" className="bg-white rounded-2xl border border-[#E8EDE6] p-5 mb-6">
        <p className="text-sm font-medium text-[#1A1A1A] mb-3">選擇日期與時間，查看可預約的清潔師</p>
        <div className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[160px]">
            <label className="block text-xs text-[#6B7280] mb-1">服務日期</label>
            <input
              type="date"
              name="date"
              defaultValue={params.date || ''}
              min={new Date().toISOString().split('T')[0]}
              className="w-full px-3 py-2 rounded-xl border border-[#E8EDE6] focus:outline-none focus:ring-2 focus:ring-[#8FAD82] text-[#1A1A1A] text-sm bg-white"
            />
          </div>
          <div className="flex-1 min-w-[140px]">
            <label className="block text-xs text-[#6B7280] mb-1">開始時間</label>
            <select
              name="startTime"
              defaultValue={params.startTime || ''}
              className="w-full px-3 py-2 rounded-xl border border-[#E8EDE6] focus:outline-none focus:ring-2 focus:ring-[#8FAD82] text-[#1A1A1A] text-sm bg-white"
            >
              <option value="">不限時段</option>
              {['08:00','09:00','10:00','11:00','13:00','14:00','15:00','16:00'].map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          {params.category && <input type="hidden" name="category" value={params.category} />}
          {params.q && <input type="hidden" name="q" value={params.q} />}
          {params.district && <input type="hidden" name="district" value={params.district} />}
          <button
            type="submit"
            className="px-5 py-2 bg-[#8FAD82] text-white rounded-xl text-sm font-medium hover:bg-[#6B8F5E] transition-colors whitespace-nowrap"
          >
            查詢可用清潔師
          </button>
          {hasDateFilter && (
            <Link
              href={params.category ? `/cleaners?category=${params.category}` : '/cleaners'}
              className="px-4 py-2 border border-[#E8EDE6] rounded-xl text-sm text-[#6B7280] hover:bg-[#F8F9F6] whitespace-nowrap"
            >
              清除日期
            </Link>
          )}
        </div>
        {hasDateFilter && (
          <p className="text-xs text-[#8FAD82] mt-2">
            顯示 {params.date} {params.startTime} 可接單的清潔師（共 {cleaners.length} 位）
          </p>
        )}
      </form>

      {/* Category Filters */}
      <div className="flex flex-wrap gap-2 mb-8">
        <Link
          href={hasDateFilter ? `/cleaners?date=${params.date}&startTime=${params.startTime}` : '/cleaners'}
          className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
            !params.category
              ? 'bg-[#8FAD82] text-white border-[#8FAD82]'
              : 'bg-white text-[#6B7280] border-[#E8EDE6] hover:border-[#8FAD82]'
          }`}
        >
          全部
        </Link>
        {categories.map((cat) => {
          const href = hasDateFilter
            ? `/cleaners?category=${cat.slug}&date=${params.date}&startTime=${params.startTime}`
            : `/cleaners?category=${cat.slug}`
          return (
            <Link
              key={cat.id}
              href={href}
              className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
                params.category === cat.slug
                  ? 'bg-[#8FAD82] text-white border-[#8FAD82]'
                  : 'bg-white text-[#6B7280] border-[#E8EDE6] hover:border-[#8FAD82]'
              }`}
            >
              {cat.icon} {cat.name}
            </Link>
          )
        })}
      </div>

      {/* Post Request CTA */}
      <div className="bg-[#8FAD82]/5 border border-[#8FAD82]/20 rounded-2xl p-5 mb-8 flex items-center justify-between gap-4">
        <div>
          <p className="font-medium text-[#1A1A1A] text-sm">找不到合適的清潔師？</p>
          <p className="text-xs text-[#6B7280] mt-0.5">發布需求，讓清潔師主動向你報價</p>
        </div>
        <Link
          href="/requests/new"
          className="px-4 py-2 bg-[#8FAD82] text-white rounded-xl text-sm font-medium hover:bg-[#6B8F5E] transition-colors whitespace-nowrap"
        >
          發布需求
        </Link>
      </div>

      {/* Results */}
      {cleaners.length === 0 ? (
        <div className="text-center py-20 text-[#9CA3AF]">
          <p className="text-5xl mb-4">🔍</p>
          <p className="text-lg mb-2">
            {hasDateFilter ? '此時段暫無可預約的清潔師' : '找不到符合條件的清潔師'}
          </p>
          <p className="text-sm">請嘗試其他搜尋條件</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {cleaners.map((cleaner) => {
              const services = cleaner.services || []
              const minPrice = services.reduce((min, s) => {
                const price = s.pricing_type === 'hourly' ? (s.price_per_hour || 0) : s.price_per_session
                return Math.min(min, price)
              }, Infinity)
              const hasHourly = services.some(s => s.pricing_type === 'hourly')
              const catNames = [...new Set(
                services.map((s) => s.category?.name).filter((n): n is string => Boolean(n))
              )]
              const cleanerHref = hasDateFilter
                ? `/cleaners/${cleaner.id}?date=${params.date}&startTime=${params.startTime}`
                : `/cleaners/${cleaner.id}`

              return (
                <Link key={cleaner.id} href={cleanerHref}>
                  <div className="bg-white rounded-2xl border border-[#E8EDE6] hover:shadow-md hover:border-[#8FAD82]/40 transition-all p-6 h-full">
                    <div className="flex items-center gap-4 mb-4">
                      <div className="w-14 h-14 rounded-full bg-[#8FAD82]/10 flex items-center justify-center overflow-hidden flex-shrink-0">
                        {cleaner.avatar_url ? (
                          <img src={cleaner.avatar_url} alt={cleaner.display_name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-[#8FAD82] text-xl font-semibold">{cleaner.display_name[0]}</span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-[#1A1A1A] truncate">{cleaner.display_name}</h3>
                        <p className="text-sm text-[#9CA3AF]">{cleaner.city} {cleaner.district}</p>
                      </div>
                    </div>
                    {catNames.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {catNames.slice(0, 3).map((cat) => (
                          <span key={cat} className="px-2 py-0.5 rounded-full text-xs bg-[#8FAD82]/10 text-[#6B8F5E]">{cat}</span>
                        ))}
                      </div>
                    )}
                    {cleaner.bio && (
                      <p className="text-sm text-[#6B7280] mb-4 line-clamp-2">{cleaner.bio}</p>
                    )}
                    <div className="flex items-center justify-between mt-auto pt-2">
                      <div className="flex items-center gap-1">
                        <span className="text-amber-400">★</span>
                        <span className="text-sm font-medium text-[#1A1A1A]">
                          {cleaner.average_rating > 0 ? Number(cleaner.average_rating).toFixed(1) : '新'}
                        </span>
                        {cleaner.total_reviews > 0 && (
                          <span className="text-xs text-[#9CA3AF]">({cleaner.total_reviews})</span>
                        )}
                      </div>
                      {minPrice !== Infinity && (
                        <span className="text-sm font-semibold text-[#8FAD82]">
                          NT${minPrice.toLocaleString('zh-TW')} {hasHourly ? '/hr 起' : '起'}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-10">
              {currentPage > 1 && (
                <Link
                  href={buildPageHref(currentPage - 1)}
                  className="min-h-[44px] px-4 flex items-center rounded-xl border border-[#E8EDE6] text-sm text-[#6B7280] hover:bg-[#F8F9F6] transition-colors"
                >
                  ← 上一頁
                </Link>
              )}
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter((p) => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 2)
                .reduce<(number | 'ellipsis')[]>((acc, p, idx, arr) => {
                  if (idx > 0 && p - (arr[idx - 1] as number) > 1) acc.push('ellipsis')
                  acc.push(p)
                  return acc
                }, [])
                .map((item, idx) =>
                  item === 'ellipsis' ? (
                    <span key={`ellipsis-${idx}`} className="px-2 text-[#9CA3AF] text-sm">…</span>
                  ) : (
                    <Link
                      key={item}
                      href={buildPageHref(item)}
                      className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-sm font-medium transition-colors ${
                        item === currentPage
                          ? 'bg-[#8FAD82] text-white'
                          : 'border border-[#E8EDE6] text-[#6B7280] hover:bg-[#F8F9F6]'
                      }`}
                    >
                      {item}
                    </Link>
                  )
                )}
              {currentPage < totalPages && (
                <Link
                  href={buildPageHref(currentPage + 1)}
                  className="min-h-[44px] px-4 flex items-center rounded-xl border border-[#E8EDE6] text-sm text-[#6B7280] hover:bg-[#F8F9F6] transition-colors"
                >
                  下一頁 →
                </Link>
              )}
            </div>
          )}

          <p className="text-center text-xs text-[#9CA3AF] mt-3">
            共 {total} 位清潔師，第 {currentPage} / {totalPages} 頁
          </p>
        </>
      )}
    </div>
  )
}
