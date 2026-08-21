import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

function generateOTP(): string {
  // Use crypto.getRandomValues() instead of Math.random() for cryptographic safety
  const array = new Uint32Array(1)
  crypto.getRandomValues(array)
  return (100000 + (array[0] % 900000)).toString()
}

// Rate limit: minimum 60 seconds between OTP sends
const OTP_COOLDOWN_SECONDS = 60
// OTP validity window
const OTP_EXPIRY_MINUTES = 10

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: '未登入' }, { status: 401 })

  const body = await request.json()
  const { phone } = body
  if (!phone || !/^09\d{8}$/.test(phone.replace(/\s/g, ''))) {
    return NextResponse.json({ error: '請輸入有效的台灣手機號碼（09開頭10位數）' }, { status: 400 })
  }

  const cleanPhone = phone.replace(/\s/g, '')

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sb = supabase as any

  // Rate limit check: read current OTP expiry to infer last sent time
  const { data: cleanerRow } = await sb
    .from('cleaners')
    .select('phone_otp_expires_at')
    .eq('profile_id', user.id)
    .single()

  if (cleanerRow?.phone_otp_expires_at) {
    const expiresAt = new Date(cleanerRow.phone_otp_expires_at)
    const sentAt = new Date(expiresAt.getTime() - OTP_EXPIRY_MINUTES * 60 * 1000)
    const secondsSinceSent = (Date.now() - sentAt.getTime()) / 1000
    if (secondsSinceSent < OTP_COOLDOWN_SECONDS) {
      const waitSeconds = Math.ceil(OTP_COOLDOWN_SECONDS - secondsSinceSent)
      return NextResponse.json(
        { error: `請等待 ${waitSeconds} 秒後再重新發送` },
        { status: 429 }
      )
    }
  }

  const otp = generateOTP()
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000).toISOString()

  // Save OTP to cleaners table (must be an approved or pending cleaner)
  const { error } = await sb
    .from('cleaners')
    .update({
      phone_otp: otp,
      phone_otp_expires_at: expiresAt,
      phone_otp_attempts: 0, // W1: reset attempt counter on new OTP send
    })
    .eq('profile_id', user.id)

  if (error) return NextResponse.json({ error: '更新失敗，請確認清潔師帳號' }, { status: 500 })

  // Also update profile phone
  await sb.from('profiles').update({ phone: cleanPhone }).eq('id', user.id)

  // TODO: send SMS via Twilio/other provider in production
  // In development, return OTP in response for testing convenience
  const isDev = process.env.NODE_ENV === 'development'
  if (isDev) {
    console.log(`[DEV ONLY] OTP for ${cleanPhone}: ${otp}`)
  }

  return NextResponse.json({
    success: true,
    message: '驗證碼已發送',
    ...(isDev && { _demo_otp: otp }), // FE-3: only exposed in development
  })
}
