'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

interface ServiceRequest {
  id: string
  title: string
  description: string | null
  preferred_date: string | null
  preferred_start_time: string | null
  hours_needed: number
  location: string
  district: string | null
  area_sqm: number | null
  budget_max: number | null
  status: string
  created_at: string
  category: { name: string; icon?: string } | null
}

export default function ProviderRequestsPage() {
  const [requests, setRequests] = useState<ServiceRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [bidForms, setBidForms] = useState<Record<string, { price: string; hours: string; message: string }>>({})
  const [submitting, setSubmitting] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState<Set<string>>(new Set())
  const [cleanerId, setCleanerId] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      // Get cleaner id
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: cleanerRow } = await supabase
        .from('cleaners')
        .select('id')
        .eq('profile_id', user.id)
        .eq('status', 'approved')
        .single()

      if (!cleanerRow) { setLoading(false); return }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      setCleanerId((cleanerRow as any).id)

      // Fetch open requests
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const sb = supabase as any
      const { data } = await sb
        .from('service_requests')
        .select('*, category:categories(name, icon)')
        .eq('status', 'open')
        .order('created_at', { ascending: false })

      setRequests(data || [])
      setLoading(false)
    }
    load()
  }, [])

  function updateBidForm(requestId: string, field: string, value: string) {
    setBidForms(prev => ({
      ...prev,
      [requestId]: { ...(prev[requestId] || { price: '', hours: '', message: '' }), [field]: value }
    }))
  }

  async function submitBid(requestId: string) {
    const form = bidForms[requestId]
    if (!form?.price) { alert('請填寫報價金額'); return }

    setSubmitting(requestId)
    const res = await fetch(`/api/requests/${requestId}/bids`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        proposedPrice: parseInt(form.price),
        proposedHours: form.hours ? parseFloat(form.hours) : null,
        message: form.message || null,
      }),
    })
    const data = await res.json()
    if (res.ok) {
      setSubmitted(prev => new Set([...prev, requestId]))
    } else {
      alert(data.error || '出價失敗')
    }
    setSubmitting(null)
  }

  if (loading) {
    return (
      <div className="text-center py-20 text-[#9CA3AF]">
        <div className="animate-spin w-8 h-8 border-2 border-[#8FAD82] border-t-transparent rounded-full mx-auto mb-4" />
        載入中...
      </div>
    )
  }

  if (!cleanerId) {
    return (
      <div className="text-center py-20 text-[#9CA3AF]">
        <p className="text-lg">需要清潔師帳號才能查看需求</p>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-[#1A1A1A]">客戶需求</h1>
          <p className="text-sm text-[#9CA3AF] mt-1">瀏覽客戶發布的清潔需求，提交你的報價</p>
        </div>
      </div>

      {requests.length === 0 ? (
        <div className="text-center py-16 text-[#9CA3AF] bg-white rounded-2xl border border-[#E8EDE6]">
          <p className="text-4xl mb-3">📭</p>
          <p className="text-lg mb-2">目前沒有開放的需求</p>
          <p className="text-sm">請稍後再來查看</p>
        </div>
      ) : (
        <div className="space-y-6">
          {requests.map((req) => {
            const isSubmitted = submitted.has(req.id)
            const form = bidForms[req.id] || { price: '', hours: '', message: '' }

            return (
              <div key={req.id} className="bg-white rounded-2xl border border-[#E8EDE6] p-6">
                {/* Request Info */}
                <div className="mb-4">
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <h3 className="font-semibold text-[#1A1A1A] text-lg">{req.title}</h3>
                    {req.category && (
                      <span className="px-2 py-0.5 rounded-full text-xs bg-[#8FAD82]/10 text-[#6B8F5E] whitespace-nowrap">
                        {req.category.icon} {req.category.name}
                      </span>
                    )}
                  </div>
                  {req.description && (
                    <p className="text-sm text-[#6B7280] mb-3">{req.description}</p>
                  )}
                  <div className="flex flex-wrap gap-3 text-sm text-[#9CA3AF]">
                    <span>⏱ {req.hours_needed} 小時</span>
                    <span>📍 {req.location}{req.district ? ` (${req.district})` : ''}</span>
                    {req.area_sqm && <span>📐 {req.area_sqm} 坪</span>}
                    {req.preferred_date && <span>📅 {req.preferred_date}{req.preferred_start_time ? ` ${req.preferred_start_time}` : ''}</span>}
                    {req.budget_max && <span>💰 預算上限 NT${req.budget_max.toLocaleString('zh-TW')}</span>}
                  </div>
                </div>

                {/* Bid Form */}
                {isSubmitted ? (
                  <div className="bg-[#8FAD82]/5 border border-[#8FAD82]/20 rounded-xl p-4 text-center">
                    <p className="text-[#6B8F5E] font-medium text-sm">已成功提交報價！等待客戶回覆</p>
                  </div>
                ) : (
                  <div className="border-t border-[#E8EDE6] pt-4">
                    <p className="text-sm font-medium text-[#1A1A1A] mb-3">提交報價</p>
                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <div>
                        <label className="block text-xs text-[#6B7280] mb-1">報價金額（NT$）*</label>
                        <input
                          type="number"
                          value={form.price}
                          onChange={(e) => updateBidForm(req.id, 'price', e.target.value)}
                          placeholder={req.budget_max ? `建議低於 ${req.budget_max}` : '例如：2500'}
                          min="0"
                          step="100"
                          className="w-full px-3 py-2 rounded-xl border border-[#E8EDE6] focus:outline-none focus:ring-2 focus:ring-[#8FAD82] text-[#1A1A1A] text-sm bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-[#6B7280] mb-1">預計時數（小時）</label>
                        <input
                          type="number"
                          value={form.hours}
                          onChange={(e) => updateBidForm(req.id, 'hours', e.target.value)}
                          placeholder={String(req.hours_needed)}
                          min="0.5"
                          step="0.5"
                          className="w-full px-3 py-2 rounded-xl border border-[#E8EDE6] focus:outline-none focus:ring-2 focus:ring-[#8FAD82] text-[#1A1A1A] text-sm bg-white"
                        />
                      </div>
                    </div>
                    <div className="mb-3">
                      <label className="block text-xs text-[#6B7280] mb-1">附加說明</label>
                      <textarea
                        value={form.message}
                        onChange={(e) => updateBidForm(req.id, 'message', e.target.value)}
                        placeholder="說明你的服務特色、可配合時間等..."
                        rows={2}
                        className="w-full px-3 py-2 rounded-xl border border-[#E8EDE6] focus:outline-none focus:ring-2 focus:ring-[#8FAD82] text-[#1A1A1A] text-sm bg-white resize-none"
                      />
                    </div>
                    <button
                      onClick={() => submitBid(req.id)}
                      disabled={submitting === req.id}
                      className="w-full py-2.5 bg-[#8FAD82] text-white rounded-xl text-sm font-medium hover:bg-[#6B8F5E] disabled:opacity-50 transition-colors"
                    >
                      {submitting === req.id ? '提交中...' : '提交報價'}
                    </button>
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
