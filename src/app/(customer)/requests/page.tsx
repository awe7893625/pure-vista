'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

interface CleanerInfo {
  id: string
  display_name: string
  avatar_url?: string
  average_rating: number
}

interface Bid {
  id: string
  proposed_price: number
  proposed_hours: number | null
  message: string | null
  status: string
  created_at: string
  cleaner: CleanerInfo | null
}

interface ServiceRequest {
  id: string
  title: string
  description: string | null
  status: string
  hours_needed: number
  location: string
  preferred_date: string | null
  budget_max: number | null
  created_at: string
  bids: Bid[]
}

const statusLabel: Record<string, string> = {
  open: '接受報價中',
  matched: '已媒合',
  cancelled: '已取消',
  expired: '已過期',
}
const statusColor: Record<string, string> = {
  open: 'bg-green-50 text-green-700',
  matched: 'bg-blue-50 text-blue-700',
  cancelled: 'bg-red-50 text-red-600',
  expired: 'bg-gray-100 text-gray-500',
}

export default function RequestsPage() {
  const [requests, setRequests] = useState<ServiceRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [accepting, setAccepting] = useState<string | null>(null)
  const [acceptError, setAcceptError] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    fetch('/api/requests')
      .then(r => r.json())
      .then(data => { setRequests(Array.isArray(data) ? data : []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  async function acceptBid(requestId: string, bidId: string) {
    setAccepting(bidId)
    const res = await fetch(`/api/requests/${requestId}/accept`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bidId }),
    })
    const data = await res.json()
    if (res.ok) {
      router.push(`/book/${data.bookingId}/payment`)
    } else {
      setAcceptError(data.error || '操作失敗，請稍後再試')
      setAccepting(null)
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      {acceptError && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 text-red-700 text-sm flex items-center justify-between">
          <span>{acceptError}</span>
          <button onClick={() => setAcceptError(null)} className="text-red-400 hover:text-red-600 ml-3">✕</button>
        </div>
      )}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-[#1A1A1A]">我的需求</h1>
          <p className="text-sm text-[#9CA3AF] mt-1">管理你發布的清潔需求</p>
        </div>
        <Link
          href="/requests/new"
          className="px-4 py-2 bg-[#8FAD82] text-white rounded-xl text-sm font-medium hover:bg-[#6B8F5E] transition-colors"
        >
          + 發布新需求
        </Link>
      </div>

      {loading ? (
        <div className="text-center py-20 text-[#9CA3AF]">
          <div className="animate-spin w-8 h-8 border-2 border-[#8FAD82] border-t-transparent rounded-full mx-auto mb-4" />
          載入中...
        </div>
      ) : requests.length === 0 ? (
        <div className="text-center py-20 text-[#9CA3AF] bg-white rounded-2xl border border-[#E8EDE6]">
          <p className="text-4xl mb-4">📋</p>
          <p className="text-lg mb-2">還沒有發布需求</p>
          <p className="text-sm mb-6">發布需求，讓清潔師主動向你報價</p>
          <Link href="/requests/new" className="px-6 py-3 bg-[#8FAD82] text-white rounded-xl text-sm font-medium hover:bg-[#6B8F5E] transition-colors">
            發布第一個需求
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {requests.map((req) => {
            const pendingBids = (req.bids || []).filter(b => b.status === 'pending')
            const acceptedBid = (req.bids || []).find(b => b.status === 'accepted')

            return (
              <div key={req.id} className="bg-white rounded-2xl border border-[#E8EDE6] p-6">
                {/* Request Header */}
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div>
                    <h3 className="font-semibold text-[#1A1A1A] text-lg">{req.title}</h3>
                    <p className="text-sm text-[#9CA3AF] mt-0.5">
                      {req.hours_needed} 小時 · {req.location}
                      {req.preferred_date && ` · ${req.preferred_date}`}
                    </p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${statusColor[req.status] || 'bg-gray-100 text-gray-600'}`}>
                    {statusLabel[req.status] || req.status}
                  </span>
                </div>

                {req.budget_max && (
                  <p className="text-sm text-[#6B7280] mb-4">預算上限：NT${req.budget_max.toLocaleString('zh-TW')}</p>
                )}

                {/* Bids */}
                {req.status === 'open' && pendingBids.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-[#1A1A1A] mb-3">
                      收到 {pendingBids.length} 個報價
                    </p>
                    <div className="space-y-3">
                      {pendingBids.map((bid) => (
                        <div key={bid.id} className="border border-[#E8EDE6] rounded-xl p-4">
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-[#8FAD82]/10 flex items-center justify-center overflow-hidden flex-shrink-0">
                                {bid.cleaner?.avatar_url ? (
                                  <img src={bid.cleaner.avatar_url} alt="" className="w-full h-full object-cover" />
                                ) : (
                                  <span className="text-[#8FAD82] font-semibold">
                                    {bid.cleaner?.display_name?.[0] || '?'}
                                  </span>
                                )}
                              </div>
                              <div>
                                <p className="font-medium text-[#1A1A1A] text-sm">
                                  {bid.cleaner?.display_name || '清潔師'}
                                </p>
                                {(bid.cleaner?.average_rating ?? 0) > 0 && (
                                  <p className="text-xs text-[#9CA3AF]">
                                    ★ {Number(bid.cleaner?.average_rating).toFixed(1)}
                                  </p>
                                )}
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-[#8FAD82] text-lg">
                                NT${bid.proposed_price.toLocaleString('zh-TW')}
                              </p>
                              {bid.proposed_hours && (
                                <p className="text-xs text-[#9CA3AF]">{bid.proposed_hours} 小時</p>
                              )}
                            </div>
                          </div>
                          {bid.message && (
                            <p className="text-sm text-[#6B7280] mt-3 pt-3 border-t border-[#E8EDE6]">
                              {bid.message}
                            </p>
                          )}
                          <div className="flex gap-2 mt-3">
                            <button
                              onClick={() => acceptBid(req.id, bid.id)}
                              disabled={accepting === bid.id}
                              className="flex-1 py-2 bg-[#8FAD82] text-white rounded-xl text-sm font-medium hover:bg-[#6B8F5E] disabled:opacity-50 transition-colors"
                            >
                              {accepting === bid.id ? '處理中...' : '接受並付款'}
                            </button>
                            <Link
                              href={`/cleaners/${bid.cleaner?.id}`}
                              className="px-4 py-2 border border-[#E8EDE6] rounded-xl text-sm text-[#6B7280] hover:bg-[#F8F9F6]"
                            >
                              查看清潔師
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {req.status === 'open' && pendingBids.length === 0 && (
                  <p className="text-sm text-[#9CA3AF] border-t border-[#E8EDE6] pt-4">
                    等待清潔師報價中...
                  </p>
                )}

                {req.status === 'matched' && acceptedBid && (
                  <div className="border-t border-[#E8EDE6] pt-4">
                    <p className="text-sm text-[#6B7280]">
                      已接受 <strong className="text-[#1A1A1A]">{acceptedBid.cleaner?.display_name}</strong> 的報價
                      —— NT${acceptedBid.proposed_price.toLocaleString('zh-TW')}
                    </p>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
