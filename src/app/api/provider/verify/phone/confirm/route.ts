import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: '未登入' }, { status: 401 })

  const body = await request.json()
  const { otp } = body
  if (!otp || otp.length !== 6) {
    return NextResponse.json({ error: '請輸入 6 位驗證碼' }, { status: 400 })
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sb = supabase as any

  const { data: cleanerRow } = await sb
    .from('cleaners')
    .select('id, phone_otp, phone_otp_expires_at')
    .eq('profile_id', user.id)
    .single()

  if (!cleanerRow) return NextResponse.json({ error: '找不到清潔師帳號' }, { status: 404 })
  if (!cleanerRow.phone_otp) return NextResponse.json({ error: '尚未發送驗證碼' }, { status: 400 })
  if (new Date(cleanerRow.phone_otp_expires_at) < new Date()) {
    return NextResponse.json({ error: '驗證碼已過期，請重新發送' }, { status: 400 })
  }
  if (cleanerRow.phone_otp !== otp) {
    return NextResponse.json({ error: '驗證碼錯誤' }, { status: 400 })
  }

  // Mark phone as verified, clear OTP
  await sb.from('cleaners').update({
    phone_verified: true,
    phone_otp: null,
    phone_otp_expires_at: null,
  }).eq('profile_id', user.id)

  return NextResponse.json({ success: true, message: '手機號碼驗證成功' })
}
