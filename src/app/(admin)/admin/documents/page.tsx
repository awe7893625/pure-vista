'use client'
import { useState, useEffect } from 'react'

interface DocumentRow {
  id: string
  doc_type: string
  file_url: string
  status: string
  reviewer_notes: string | null
  reviewed_at: string | null
  created_at: string
  cleaner: {
    id: string
    display_name: string
    profile: { email: string; full_name: string } | null
  } | null
}

const DOC_LABELS: Record<string, string> = {
  criminal_check: '良民證',
  certificate: '執照/證書',
  id_card: '身分證',
}

const STATUS_COLOR: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700',
  approved: 'bg-green-50 text-green-700',
  rejected: 'bg-red-50 text-red-700',
}

export default function AdminDocumentsPage() {
  const [docs, setDocs] = useState<DocumentRow[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending')
  const [reviewing, setReviewing] = useState<string | null>(null)
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({})

  useEffect(() => {
    fetch('/api/admin/documents')
      .then(r => r.json())
      .then(data => { setDocs(Array.isArray(data) ? data : []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  async function reviewDoc(docId: string, status: 'approved' | 'rejected') {
    setReviewing(docId)
    const res = await fetch(`/api/admin/documents/${docId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, reviewerNotes: reviewNotes[docId] || null }),
    })
    if (res.ok) {
      setDocs(prev => prev.map(d => d.id === docId ? { ...d, status, reviewer_notes: reviewNotes[docId] || null } : d))
    }
    setReviewing(null)
  }

  const filtered = docs.filter(d => filter === 'all' || d.status === filter)
  const pendingCount = docs.filter(d => d.status === 'pending').length

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-[#1A1A1A]">文件審核</h1>
          {pendingCount > 0 && (
            <p className="text-sm text-amber-600 mt-1">{pendingCount} 份文件等待審核</p>
          )}
        </div>
        <div className="flex gap-2">
          {(['pending', 'approved', 'rejected', 'all'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-xl text-sm font-medium transition-colors ${
                filter === f ? 'bg-[#8FAD82] text-white' : 'bg-white text-[#6B7280] border border-[#E8EDE6] hover:border-[#8FAD82]'
              }`}
            >
              {f === 'all' ? '全部' : f === 'pending' ? '待審核' : f === 'approved' ? '已核可' : '已拒絕'}
              {f === 'pending' && pendingCount > 0 && (
                <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 text-xs">{pendingCount}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-20 text-[#9CA3AF]">
          <div className="animate-spin w-8 h-8 border-2 border-[#8FAD82] border-t-transparent rounded-full mx-auto mb-4" />
          載入中...
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-[#9CA3AF] bg-white rounded-2xl border border-[#E8EDE6]">
          <p className="text-4xl mb-3">📂</p>
          <p>沒有{filter === 'pending' ? '待審核' : ''}的文件</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((doc) => (
            <div key={doc.id} className="bg-white rounded-2xl border border-[#E8EDE6] p-6">
              <div className="flex items-start gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold text-[#1A1A1A]">
                      {doc.cleaner?.display_name || '未知清潔師'}
                    </h3>
                    <span className="text-xs text-[#9CA3AF]">{doc.cleaner?.profile?.email}</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_COLOR[doc.status] || 'bg-gray-100 text-gray-600'}`}>
                      {doc.status === 'pending' ? '待審核' : doc.status === 'approved' ? '已核可' : '已拒絕'}
                    </span>
                  </div>
                  <div className="flex gap-4 text-sm text-[#9CA3AF]">
                    <span>文件類型：<strong className="text-[#6B7280]">{DOC_LABELS[doc.doc_type] || doc.doc_type}</strong></span>
                    <span>提交時間：{new Date(doc.created_at).toLocaleDateString('zh-TW')}</span>
                  </div>

                  {/* File preview link */}
                  <a
                    href={doc.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 mt-3 text-sm text-[#8FAD82] hover:text-[#6B8F5E]"
                  >
                    📄 查看文件
                  </a>

                  {doc.reviewer_notes && (
                    <p className="text-sm text-[#6B7280] mt-2">備註：{doc.reviewer_notes}</p>
                  )}
                </div>
              </div>

              {doc.status === 'pending' && (
                <div className="border-t border-[#E8EDE6] mt-4 pt-4">
                  <div className="mb-3">
                    <label className="block text-xs text-[#6B7280] mb-1">審核備註（選填）</label>
                    <input
                      type="text"
                      value={reviewNotes[doc.id] || ''}
                      onChange={(e) => setReviewNotes(prev => ({ ...prev, [doc.id]: e.target.value }))}
                      placeholder="如有問題請說明原因..."
                      className="w-full px-3 py-2 rounded-xl border border-[#E8EDE6] focus:outline-none focus:ring-2 focus:ring-[#8FAD82] text-sm text-[#1A1A1A]"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => reviewDoc(doc.id, 'approved')}
                      disabled={reviewing === doc.id}
                      className="flex-1 py-2 bg-green-600 text-white rounded-xl text-sm font-medium hover:bg-green-700 disabled:opacity-50 transition-colors"
                    >
                      {reviewing === doc.id ? '處理中...' : '✓ 核可'}
                    </button>
                    <button
                      onClick={() => reviewDoc(doc.id, 'rejected')}
                      disabled={reviewing === doc.id}
                      className="flex-1 py-2 bg-red-50 text-red-700 border border-red-200 rounded-xl text-sm font-medium hover:bg-red-100 disabled:opacity-50 transition-colors"
                    >
                      ✗ 拒絕
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
