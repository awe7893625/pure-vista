'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

interface Category {
  id: string
  name: string
  icon?: string
}

export default function NewRequestPage() {
  const [form, setForm] = useState({
    title: '',
    description: '',
    categoryId: '',
    preferredDate: '',
    preferredStartTime: '',
    hoursNeeded: 2,
    location: '',
    district: '',
    areaSqm: '',
    budgetMax: '',
  })
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  useEffect(() => {
    const supabase = createClient()
    supabase.from('categories').select('*').eq('is_active', true).order('sort_order')
      .then(({ data }) => setCategories(data || []))
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.title || !form.location || !form.hoursNeeded) {
      setError('請填寫標題、服務地點和所需時數')
      return
    }
    setLoading(true)
    setError('')

    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/auth/login')
      return
    }

    const res = await fetch('/api/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: form.title,
        description: form.description || null,
        categoryId: form.categoryId || null,
        preferredDate: form.preferredDate || null,
        preferredStartTime: form.preferredStartTime || null,
        hoursNeeded: form.hoursNeeded,
        location: form.location,
        district: form.district || null,
        areaSqm: form.areaSqm ? parseInt(form.areaSqm) : null,
        budgetMax: form.budgetMax ? parseInt(form.budgetMax) : null,
      }),
    })

    const data = await res.json()
    if (!res.ok) {
      setError(data.error || '發布失敗，請稍後再試')
      setLoading(false)
      return
    }

    router.push('/requests')
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <Link href="/cleaners" className="inline-flex items-center gap-1 text-sm text-[#6B7280] hover:text-[#1A1A1A] mb-6">
        ← 返回
      </Link>

      <h1 className="text-2xl font-semibold text-[#1A1A1A] mb-2">發布清潔需求</h1>
      <p className="text-[#9CA3AF] text-sm mb-8">描述你的需求，讓清潔師主動向你報價</p>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="bg-white rounded-2xl border border-[#E8EDE6] p-6 space-y-4">
          <h2 className="font-medium text-[#1A1A1A]">基本資訊</h2>
          <div>
            <label className="block text-sm text-[#6B7280] mb-1.5">需求標題 *</label>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="例：三房兩廳深度清潔，約35坪"
              required
              className="w-full px-4 py-2.5 rounded-xl border border-[#E8EDE6] focus:outline-none focus:ring-2 focus:ring-[#8FAD82] text-[#1A1A1A] placeholder-[#9CA3AF] bg-white"
            />
          </div>
          <div>
            <label className="block text-sm text-[#6B7280] mb-1.5">詳細說明</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="說明清潔範圍、特殊需求、注意事項..."
              rows={4}
              className="w-full px-4 py-2.5 rounded-xl border border-[#E8EDE6] focus:outline-none focus:ring-2 focus:ring-[#8FAD82] text-[#1A1A1A] placeholder-[#9CA3AF] bg-white resize-none"
            />
          </div>
          <div>
            <label className="block text-sm text-[#6B7280] mb-1.5">服務類別</label>
            <select
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-[#E8EDE6] focus:outline-none focus:ring-2 focus:ring-[#8FAD82] text-[#1A1A1A] bg-white"
            >
              <option value="">不限類別</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.icon} {cat.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Schedule */}
        <div className="bg-white rounded-2xl border border-[#E8EDE6] p-6 space-y-4">
          <h2 className="font-medium text-[#1A1A1A]">時間安排</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-[#6B7280] mb-1.5">偏好日期</label>
              <input
                type="date"
                value={form.preferredDate}
                onChange={(e) => setForm({ ...form, preferredDate: e.target.value })}
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-4 py-2.5 rounded-xl border border-[#E8EDE6] focus:outline-none focus:ring-2 focus:ring-[#8FAD82] text-[#1A1A1A] bg-white"
              />
            </div>
            <div>
              <label className="block text-sm text-[#6B7280] mb-1.5">偏好時段</label>
              <select
                value={form.preferredStartTime}
                onChange={(e) => setForm({ ...form, preferredStartTime: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-[#E8EDE6] focus:outline-none focus:ring-2 focus:ring-[#8FAD82] text-[#1A1A1A] bg-white"
              >
                <option value="">不限時段</option>
                {['08:00','09:00','10:00','11:00','13:00','14:00','15:00','16:00'].map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm text-[#6B7280] mb-1.5">所需時數 *</label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setForm({ ...form, hoursNeeded: Math.max(1, form.hoursNeeded - 0.5) })}
                className="w-10 h-10 rounded-full border border-[#E8EDE6] hover:border-[#8FAD82] text-[#1A1A1A] text-lg flex items-center justify-center"
              >−</button>
              <span className="text-xl font-semibold text-[#1A1A1A] w-20 text-center">{form.hoursNeeded} 小時</span>
              <button
                type="button"
                onClick={() => setForm({ ...form, hoursNeeded: Math.min(12, form.hoursNeeded + 0.5) })}
                className="w-10 h-10 rounded-full border border-[#E8EDE6] hover:border-[#8FAD82] text-[#1A1A1A] text-lg flex items-center justify-center"
              >+</button>
            </div>
          </div>
        </div>

        {/* Location */}
        <div className="bg-white rounded-2xl border border-[#E8EDE6] p-6 space-y-4">
          <h2 className="font-medium text-[#1A1A1A]">服務地點</h2>
          <div>
            <label className="block text-sm text-[#6B7280] mb-1.5">完整地址 *</label>
            <input
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="台北市信義區..."
              required
              className="w-full px-4 py-2.5 rounded-xl border border-[#E8EDE6] focus:outline-none focus:ring-2 focus:ring-[#8FAD82] text-[#1A1A1A] placeholder-[#9CA3AF] bg-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-[#6B7280] mb-1.5">區域</label>
              <input
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                placeholder="信義區"
                className="w-full px-4 py-2.5 rounded-xl border border-[#E8EDE6] focus:outline-none focus:ring-2 focus:ring-[#8FAD82] text-[#1A1A1A] placeholder-[#9CA3AF] bg-white"
              />
            </div>
            <div>
              <label className="block text-sm text-[#6B7280] mb-1.5">坪數</label>
              <input
                type="number"
                value={form.areaSqm}
                onChange={(e) => setForm({ ...form, areaSqm: e.target.value })}
                placeholder="30"
                min="1"
                className="w-full px-4 py-2.5 rounded-xl border border-[#E8EDE6] focus:outline-none focus:ring-2 focus:ring-[#8FAD82] text-[#1A1A1A] placeholder-[#9CA3AF] bg-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm text-[#6B7280] mb-1.5">預算上限（NT$）</label>
            <input
              type="number"
              value={form.budgetMax}
              onChange={(e) => setForm({ ...form, budgetMax: e.target.value })}
              placeholder="例如：3000"
              min="0"
              step="100"
              className="w-full px-4 py-2.5 rounded-xl border border-[#E8EDE6] focus:outline-none focus:ring-2 focus:ring-[#8FAD82] text-[#1A1A1A] placeholder-[#9CA3AF] bg-white"
            />
          </div>
        </div>

        {error && (
          <div className="px-4 py-3 rounded-xl bg-red-50 text-red-700 text-sm">{error}</div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-4 bg-[#8FAD82] text-white rounded-xl font-medium hover:bg-[#6B8F5E] transition-colors disabled:opacity-50 text-base"
        >
          {loading ? '發布中...' : '發布需求'}
        </button>
      </form>
    </div>
  )
}
