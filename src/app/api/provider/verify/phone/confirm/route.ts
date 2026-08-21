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
    .select('id, phone_otp, phone_otp_expires_at, phone_otp_attempts')
    .eq('profile_id', user.id)
    .single()

  if (!cleanerRow) return NextResponse.json({ error: '找不到清潔師帳號' }, { status: 404 })
  if (!cleanerRow.phone_otp) return NextResponse.json({ error: '尚未發送驗證碼' }, { status: 400 })

  // W1: Lock after 5 failed attempts
  if ((cleanerRow.phone_otp_attempts || 0) >= 5) {
    return NextResponse.json({ error: '驗證碼已鎖定，請重新發送驗證碼' }, { status: 423 })
  }

  if (new Date(cleanerRow.phone_otp_expires_at) < new Date()) {
    return NextResponse.json({ error: '驗證碼已過期，請重新發送' }, { status: 400 })
  }
  if (cleanerRow.phone_otp !== otp) {
    // Increment failed attempts counter
    await sb.from('cleaners')
      .update({ phone_otp_attempts: (cleanerRow.phone_otp_attempts || 0) + 1 })
      .eq('profile_id', user.id)
    const remaining = 4 - (cleanerRow.phone_otp_attempts || 0)
    return NextResponse.json({ error: `驗證碼錯誤，還剩 ${remaining} 次機會` }, { status: 400 })
  }

  // Mark phone as verified, clear OTP and reset attempts
  await sb.from('cleaners').update({
    phone_verified: true,
    phone_otp: null,
    phone_otp_expires_at: null,
    phone_otp_attempts: 0,
  }).eq('profile_id', user.id)

  return NextResponse.json({ success: true, message: '手機號碼驗證成功' })
}
