import { createClient } from '@/lib/supabase/server'

interface ReviewRow {
  id: string
  rating: number
  comment: string | null
  is_visible: boolean
  created_at: string
  customer: { full_name: string } | null
  cleaner: { display_name: string } | null
}

export default async function AdminReviewsPage() {
  const supabase = await createClient()
  const { data: rawReviews } = await supabase
    .from('reviews')
    .select('id, rating, comment, is_visible, created_at, customer:profiles(full_name), cleaner:cleaners(display_name)')
    .order('created_at', { ascending: false })
    .limit(50)

  const reviews = rawReviews as unknown as ReviewRow[] | null

  return (
    <div>
      <h1 className="text-2xl font-semibold text-[#1A1A1A] mb-6">評價管理</h1>

      {!reviews || reviews.length === 0 ? (
        <div className="text-center py-16 text-[#9CA3AF] bg-white rounded-2xl border border-[#E8EDE6]">
          <p className="text-4xl mb-3">⭐</p>
          <p>目前沒有評價記錄</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <div key={review.id} className="bg-white rounded-2xl border border-[#E8EDE6] p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-amber-400 text-sm">{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</span>
                    <span className="text-xs text-[#9CA3AF]">{review.rating} 分</span>
                    {!review.is_visible && (
                      <span className="px-2 py-0.5 rounded-full text-xs bg-red-50 text-red-600 border border-red-100">已隱藏</span>
                    )}
                  </div>
                  <p className="text-sm text-[#1A1A1A] mb-2">{review.comment || '（無文字評價）'}</p>
                  <p className="text-xs text-[#9CA3AF]">
                    {review.customer?.full_name || '客戶'} → {review.cleaner?.display_name || '清潔師'} ·{' '}
                    {new Date(review.created_at).toLocaleDateString('zh-TW')}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
