import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: '未登入' }, { status: 401 })

  const body = await request.json()
  const { bankCode, bankAccount, bankAccountName } = body

  if (!bankCode || !bankAccount || !bankAccountName) {
    return NextResponse.json({ error: '請填寫完整銀行資訊' }, { status: 400 })
  }
  if (!/^\d{3}$/.test(bankCode)) {
    return NextResponse.json({ error: '銀行代碼需為 3 位數字' }, { status: 400 })
  }
  if (!/^\d{10,16}$/.test(bankAccount)) {
    return NextResponse.json({ error: '銀行帳號需為 10-16 位數字' }, { status: 400 })
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sb = supabase as any
  const { error } = await sb
    .from('cleaners')
    .update({
      bank_code: bankCode,
      bank_account: bankAccount,
      bank_account_name: bankAccountName,
      bank_verified: true,
    })
    .eq('profile_id', user.id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true, message: '銀行帳戶資訊已儲存' })
}
