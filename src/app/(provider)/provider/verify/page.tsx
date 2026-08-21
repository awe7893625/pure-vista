'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

interface CleanerInfo {
  id: string
  phone_verified: boolean
  bank_verified: boolean
  criminal_check_verified: boolean
  bank_code: string | null
  bank_account: string | null
  bank_account_name: string | null
  profile: { phone: string | null } | null
}

type VerifySection = 'phone' | 'bank' | 'criminal'

export default function VerifyPage() {
  const [cleaner, setCleaner] = useState<CleanerInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeSection, setActiveSection] = useState<VerifySection>('phone')

  // Phone state
  const [phone, setPhone] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [otp, setOtp] = useState('')
  const [demoOtp, setDemoOtp] = useState('')
  const [phoneLoading, setPhoneLoading] = useState(false)
  const [phoneMsg, setPhoneMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Bank state
  const [bankCode, setBankCode] = useState('')
  const [bankAccount, setBankAccount] = useState('')
  const [bankAccountName, setBankAccountName] = useState('')
  const [bankLoading, setBankLoading] = useState(false)
  const [bankMsg, setBankMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Criminal check state
  const [criminalFile, setCriminalFile] = useState<File | null>(null)
  const [criminalLoading, setCriminalLoading] = useState(false)
  const [criminalMsg, setCriminalMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [hasSubmittedDoc, setHasSubmittedDoc] = useState(false)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const sb = supabase as any
      const { data } = await sb
        .from('cleaners')
        .select('id, phone_verified, bank_verified, criminal_check_verified, bank_code, bank_account, bank_account_name, profile:profiles(phone)')
        .eq('profile_id', user.id)
        .single()

      if (data) {
        setCleaner(data)
        if (data.profile?.phone) setPhone(data.profile.phone)
        if (data.bank_code) setBankCode(data.bank_code)
        if (data.bank_account) setBankAccount(data.bank_account)
        if (data.bank_account_name) setBankAccountName(data.bank_account_name)
      }

      // Check if criminal doc already submitted
      const { data: docs } = await sb
        .from('cleaner_documents')
        .select('id, status')
        .eq('cleaner_id', data?.id)
        .eq('doc_type', 'criminal_check')
        .order('created_at', { ascending: false })
        .limit(1)
      if (docs && docs.length > 0) setHasSubmittedDoc(true)

      setLoading(false)
    }
    load()
  }, [])

  async function sendOTP() {
    setPhoneLoading(true)
    setPhoneMsg(null)
    const res = await fetch('/api/provider/verify/phone/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone }),
    })
    const data = await res.json()
    setPhoneLoading(false)
    if (res.ok) {
      setOtpSent(true)
      setDemoOtp(data._demo_otp || '')
      setPhoneMsg({ type: 'success', text: '驗證碼已發送（測試模式）' })
    } else {
      setPhoneMsg({ type: 'error', text: data.error || '發送失敗' })
    }
  }

  async function confirmOTP() {
    setPhoneLoading(true)
    setPhoneMsg(null)
    const res = await fetch('/api/provider/verify/phone/confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ otp }),
    })
    const data = await res.json()
    setPhoneLoading(false)
    if (res.ok) {
      setCleaner(prev => prev ? { ...prev, phone_verified: true } : null)
      setPhoneMsg({ type: 'success', text: '手機號碼驗證成功！' })
      setOtpSent(false)
    } else {
      setPhoneMsg({ type: 'error', text: data.error || '驗證失敗' })
      // W1: If locked (423), reset OTP sent state so user can re-send
      if (res.status === 423) setOtpSent(false)
    }
  }

  async function submitBank() {
    setBankLoading(true)
    setBankMsg(null)
    const res = await fetch('/api/provider/verify/bank', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bankCode, bankAccount, bankAccountName }),
    })
    const data = await res.json()
    setBankLoading(false)
    if (res.ok) {
      // W2: bank_verified set by admin, not auto. Just show pending message.
      setBankMsg({ type: 'success', text: '銀行帳戶資訊已儲存，待管理員審核後啟用付款' })
    } else {
      setBankMsg({ type: 'error', text: data.error || '儲存失敗' })
    }
  }

  async function uploadCriminalCheck() {
    if (!criminalFile || !cleaner) return
    setCriminalLoading(true)
    setCriminalMsg(null)

    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setCriminalLoading(false); return }

    const ext = criminalFile.name.split('.').pop()
    const filePath = `${user.id}/criminal_check_${Date.now()}.${ext}`

    // Upload to storage
    const { error: uploadError } = await supabase.storage
      .from('cleaner-documents')
      .upload(filePath, criminalFile)

    if (uploadError) {
      setCriminalMsg({ type: 'error', text: `上傳失敗：${uploadError.message}` })
      setCriminalLoading(false)
      return
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('cleaner-documents')
      .getPublicUrl(filePath)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sb = supabase as any

    // Create document record
    const { error: dbError } = await sb
      .from('cleaner_documents')
      .insert({
        cleaner_id: cleaner.id,
        doc_type: 'criminal_check',
        file_url: publicUrl || filePath,
        status: 'pending',
      })

    setCriminalLoading(false)
    if (dbError) {
      setCriminalMsg({ type: 'error', text: `記錄失敗：${dbError.message}` })
    } else {
      setHasSubmittedDoc(true)
      setCriminalMsg({ type: 'success', text: '已上傳，等待管理員審核（通常 1-2 個工作天）' })
    }
  }

  const sections: { id: VerifySection; label: string; icon: string; verified: boolean }[] = [
    { id: 'phone', label: '手機驗證', icon: '📱', verified: cleaner?.phone_verified || false },
    { id: 'bank', label: '銀行帳戶', icon: '🏦', verified: cleaner?.bank_verified || false },
    { id: 'criminal', label: '良民證', icon: '📋', verified: cleaner?.criminal_check_verified || false },
  ]

  if (loading) {
    return (
      <div className="text-center py-20 text-[#9CA3AF]">
        <div className="animate-spin w-8 h-8 border-2 border-[#8FAD82] border-t-transparent rounded-full mx-auto mb-4" />
        載入中...
      </div>
    )
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-[#1A1A1A]">身份驗證中心</h1>
        <p className="text-sm text-[#9CA3AF] mt-1">完成驗證，提升消費者信任，獲得更多訂單</p>
      </div>

      {/* Verification Status Overview */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {sections.map((s) => (
          <button
            key={s.id}
            onClick={() => setActiveSection(s.id)}
            className={`p-4 rounded-2xl border text-center transition-all ${
              activeSection === s.id
                ? 'border-[#8FAD82] bg-[#8FAD82]/5'
                : 'border-[#E8EDE6] bg-white hover:border-[#8FAD82]/40'
            }`}
          >
            <div className="text-2xl mb-2">{s.icon}</div>
            <p className="text-xs font-medium text-[#1A1A1A]">{s.label}</p>
            <div className={`mt-1.5 text-xs font-medium ${s.verified ? 'text-green-600' : 'text-[#9CA3AF]'}`}>
              {s.verified ? '✓ 已驗證' : '未驗證'}
            </div>
          </button>
        ))}
      </div>

      {/* Phone Verification */}
      {activeSection === 'phone' && (
        <div className="bg-white rounded-2xl border border-[#E8EDE6] p-6">
          <div className="flex items-center gap-3 mb-6">
            <span className="text-2xl">📱</span>
            <div>
              <h2 className="font-semibold text-[#1A1A1A]">手機號碼驗證</h2>
              <p className="text-sm text-[#9CA3AF]">驗證後顯示「手機已驗證」徽章</p>
            </div>
            {cleaner?.phone_verified && (
              <span className="ml-auto px-3 py-1 rounded-full bg-green-50 text-green-700 text-xs font-medium">✓ 已驗證</span>
            )}
          </div>

          {cleaner?.phone_verified ? (
            <div className="text-center py-4 text-[#6B8F5E]">
              <p className="text-4xl mb-2">✅</p>
              <p className="font-medium">手機號碼已驗證</p>
              <p className="text-sm text-[#9CA3AF] mt-1">{cleaner.profile?.phone}</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-[#6B7280] mb-1.5">台灣手機號碼</label>
                <div className="flex gap-2">
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0912345678"
                    disabled={otpSent}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-[#E8EDE6] focus:outline-none focus:ring-2 focus:ring-[#8FAD82] text-[#1A1A1A] placeholder-[#9CA3AF] bg-white disabled:bg-[#F8F9F6]"
                  />
                  {!otpSent && (
                    <button
                      onClick={sendOTP}
                      disabled={phoneLoading || !phone}
                      className="px-4 py-2.5 bg-[#8FAD82] text-white rounded-xl text-sm font-medium hover:bg-[#6B8F5E] disabled:opacity-50 whitespace-nowrap"
                    >
                      {phoneLoading ? '發送中...' : '發送驗證碼'}
                    </button>
                  )}
                </div>
              </div>

              {otpSent && (
                <>
                  {demoOtp && (
                    <div className="px-4 py-3 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800">
                      <span className="font-medium">測試模式：</span> 您的驗證碼是 <strong className="text-amber-900 text-base tracking-widest">{demoOtp}</strong>
                      <span className="block text-xs mt-1 text-amber-600">（正式環境將透過 SMS 發送）</span>
                    </div>
                  )}
                  <div>
                    <label className="block text-sm text-[#6B7280] mb-1.5">輸入 6 位驗證碼</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="123456"
                        maxLength={6}
                        className="flex-1 px-4 py-2.5 rounded-xl border border-[#E8EDE6] focus:outline-none focus:ring-2 focus:ring-[#8FAD82] text-[#1A1A1A] placeholder-[#9CA3AF] bg-white text-center text-lg tracking-widest"
                      />
                      <button
                        onClick={confirmOTP}
                        disabled={phoneLoading || otp.length !== 6}
                        className="px-4 py-2.5 bg-[#8FAD82] text-white rounded-xl text-sm font-medium hover:bg-[#6B8F5E] disabled:opacity-50"
                      >
                        {phoneLoading ? '驗證中...' : '確認驗證'}
                      </button>
                    </div>
                  </div>
                  <button
                    onClick={() => { setOtpSent(false); setOtp(''); setDemoOtp('') }}
                    className="text-sm text-[#9CA3AF] hover:text-[#6B7280]"
                  >
                    重新輸入號碼
                  </button>
                </>
              )}

              {phoneMsg && (
                <div className={`px-4 py-3 rounded-xl text-sm ${phoneMsg.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                  {phoneMsg.text}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Bank Account */}
      {activeSection === 'bank' && (
        <div className="bg-white rounded-2xl border border-[#E8EDE6] p-6">
          <div className="flex items-center gap-3 mb-6">
            <span className="text-2xl">🏦</span>
            <div>
              <h2 className="font-semibold text-[#1A1A1A]">銀行帳戶</h2>
              <p className="text-sm text-[#9CA3AF]">用於接收服務款項，顯示「銀行帳戶已驗證」徽章</p>
            </div>
            {cleaner?.bank_verified && (
              <span className="ml-auto px-3 py-1 rounded-full bg-green-50 text-green-700 text-xs font-medium">✓ 已設定</span>
            )}
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm text-[#6B7280] mb-1.5">銀行代碼（3位數）</label>
              <input
                type="text"
                value={bankCode}
                onChange={(e) => setBankCode(e.target.value.replace(/\D/g, '').slice(0, 3))}
                placeholder="004（台灣銀行）"
                maxLength={3}
                className="w-full px-4 py-2.5 rounded-xl border border-[#E8EDE6] focus:outline-none focus:ring-2 focus:ring-[#8FAD82] text-[#1A1A1A] placeholder-[#9CA3AF] bg-white"
              />
            </div>
            <div>
              <label className="block text-sm text-[#6B7280] mb-1.5">銀行帳號</label>
              <input
                type="text"
                value={bankAccount}
                onChange={(e) => setBankAccount(e.target.value.replace(/\D/g, ''))}
                placeholder="10-16 位數字"
                className="w-full px-4 py-2.5 rounded-xl border border-[#E8EDE6] focus:outline-none focus:ring-2 focus:ring-[#8FAD82] text-[#1A1A1A] placeholder-[#9CA3AF] bg-white"
              />
            </div>
            <div>
              <label className="block text-sm text-[#6B7280] mb-1.5">戶名（與存摺相同）</label>
              <input
                type="text"
                value={bankAccountName}
                onChange={(e) => setBankAccountName(e.target.value)}
                placeholder="王小明"
                className="w-full px-4 py-2.5 rounded-xl border border-[#E8EDE6] focus:outline-none focus:ring-2 focus:ring-[#8FAD82] text-[#1A1A1A] placeholder-[#9CA3AF] bg-white"
              />
            </div>
            <div className="px-4 py-3 bg-[#8FAD82]/5 border border-[#8FAD82]/20 rounded-xl text-xs text-[#6B7280]">
              銀行帳戶資訊僅用於服務款項撥付，由平台加密保存。
            </div>
            <button
              onClick={submitBank}
              disabled={bankLoading || !bankCode || !bankAccount || !bankAccountName}
              className="w-full py-3 bg-[#8FAD82] text-white rounded-xl font-medium hover:bg-[#6B8F5E] disabled:opacity-50 transition-colors"
            >
              {bankLoading ? '儲存中...' : '儲存銀行帳戶'}
            </button>
            {bankMsg && (
              <div className={`px-4 py-3 rounded-xl text-sm ${bankMsg.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                {bankMsg.text}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Criminal Check */}
      {activeSection === 'criminal' && (
        <div className="bg-white rounded-2xl border border-[#E8EDE6] p-6">
          <div className="flex items-center gap-3 mb-6">
            <span className="text-2xl">📋</span>
            <div>
              <h2 className="font-semibold text-[#1A1A1A]">良民證</h2>
              <p className="text-sm text-[#9CA3AF]">警察刑事紀錄證明書，審核通過顯示「良民證認證」徽章</p>
            </div>
            {cleaner?.criminal_check_verified && (
              <span className="ml-auto px-3 py-1 rounded-full bg-green-50 text-green-700 text-xs font-medium">✓ 已核可</span>
            )}
          </div>

          {cleaner?.criminal_check_verified ? (
            <div className="text-center py-4 text-[#6B8F5E]">
              <p className="text-4xl mb-2">✅</p>
              <p className="font-medium">良民證已通過審核</p>
            </div>
          ) : hasSubmittedDoc ? (
            <div className="text-center py-8 text-[#9CA3AF]">
              <p className="text-4xl mb-3">⏳</p>
              <p className="font-medium text-[#1A1A1A]">文件審核中</p>
              <p className="text-sm mt-1">通常 1-2 個工作天，審核結果將通知您</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="px-4 py-3 bg-blue-50 border border-blue-200 rounded-xl text-sm text-blue-800">
                <p className="font-medium mb-1">如何取得良民證？</p>
                <p>至任一警察局或派出所申請「警察刑事紀錄證明書」，費用約 NT$100，約 1-2 週取件。</p>
              </div>
              <div>
                <label className="block text-sm text-[#6B7280] mb-1.5">上傳良民證（JPG/PNG/PDF，最大 10MB）</label>
                <div
                  className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
                    criminalFile ? 'border-[#8FAD82] bg-[#8FAD82]/5' : 'border-[#E8EDE6] hover:border-[#8FAD82]/50'
                  }`}
                  onClick={() => document.getElementById('criminal-file-input')?.click()}
                >
                  {criminalFile ? (
                    <>
                      <p className="text-[#8FAD82] font-medium">{criminalFile.name}</p>
                      <p className="text-xs text-[#9CA3AF] mt-1">{(criminalFile.size / 1024 / 1024).toFixed(1)} MB</p>
                    </>
                  ) : (
                    <>
                      <p className="text-3xl mb-2">📄</p>
                      <p className="text-sm text-[#6B7280]">點擊選擇文件</p>
                      <p className="text-xs text-[#9CA3AF] mt-1">支援 JPG、PNG、PDF</p>
                    </>
                  )}
                </div>
                <input
                  id="criminal-file-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  className="hidden"
                  onChange={(e) => setCriminalFile(e.target.files?.[0] || null)}
                />
              </div>
              <button
                onClick={uploadCriminalCheck}
                disabled={criminalLoading || !criminalFile}
                className="w-full py-3 bg-[#8FAD82] text-white rounded-xl font-medium hover:bg-[#6B8F5E] disabled:opacity-50 transition-colors"
              >
                {criminalLoading ? '上傳中...' : '提交審核'}
              </button>
              {criminalMsg && (
                <div className={`px-4 py-3 rounded-xl text-sm ${criminalMsg.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                  {criminalMsg.text}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
