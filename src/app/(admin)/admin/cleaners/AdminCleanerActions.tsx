'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface Props {
  cleanerId: string
  currentStatus: string
  hasBankInfo?: boolean
  bankVerified?: boolean
}

export default function AdminCleanerActions({ cleanerId, currentStatus, hasBankInfo, bankVerified }: Props) {
  const [loading, setLoading] = useState<string | null>(null)
  const router = useRouter()

  async function updateStatus(status: string) {
    setLoading(status)
    await fetch(`/api/admin/cleaners/${cleanerId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    setLoading(null)
    router.refresh()
  }

  async function toggleBankVerified() {
    setLoading('bank')
    await fetch(`/api/admin/cleaners/${cleanerId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bank_verified: !bankVerified }),
    })
    setLoading(null)
    router.refresh()
  }

  return (
    <div className="flex flex-wrap gap-2 flex-shrink-0 justify-end">
      {currentStatus === 'pending' && (
        <>
          <button
            onClick={() => updateStatus('approved')}
            disabled={loading === 'approved'}
            className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm hover:bg-emerald-700 disabled:opacity-50"
          >
            {loading === 'approved' ? '...' : '✅ 核准'}
          </button>
          <button
            onClick={() => updateStatus('suspended')}
            disabled={loading === 'suspended'}
            className="px-4 py-2 border border-red-300 text-red-600 rounded-xl text-sm hover:bg-red-50 disabled:opacity-50"
          >
            {loading === 'suspended' ? '...' : '拒絕'}
          </button>
        </>
      )}
      {currentStatus === 'approved' && (
        <button
          onClick={() => updateStatus('suspended')}
          disabled={loading === 'suspended'}
          className="px-4 py-2 border border-red-300 text-red-600 rounded-xl text-sm hover:bg-red-50 disabled:opacity-50"
        >
          {loading === 'suspended' ? '...' : '停用'}
        </button>
      )}
      {currentStatus === 'suspended' && (
        <button
          onClick={() => updateStatus('approved')}
          disabled={loading === 'approved'}
          className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm hover:bg-emerald-700 disabled:opacity-50"
        >
          {loading === 'approved' ? '...' : '重新啟用'}
        </button>
      )}
      {/* W2: Bank account verification button */}
      {hasBankInfo && (
        <button
          onClick={toggleBankVerified}
          disabled={loading === 'bank'}
          className={`px-4 py-2 rounded-xl text-sm disabled:opacity-50 ${
            bankVerified
              ? 'border border-amber-300 text-amber-600 hover:bg-amber-50'
              : 'border border-blue-300 text-blue-600 hover:bg-blue-50'
          }`}
        >
          {loading === 'bank' ? '...' : bankVerified ? '🏦 取消帳戶核可' : '🏦 核可帳戶'}
        </button>
      )}
    </div>
  )
}
