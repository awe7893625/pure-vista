import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ docId: string }> }) {
  const { docId } = await params
  // W4: validate docId is a valid UUID
  if (!UUID_RE.test(docId)) {
    return NextResponse.json({ error: '無效的文件 ID' }, { status: 400 })
  }
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sb = supabase as any
  const { data: profile } = await sb.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await request.json()
  const { status, reviewerNotes } = body

  if (!['approved', 'rejected'].includes(status)) {
    return NextResponse.json({ error: '狀態必須是 approved 或 rejected' }, { status: 400 })
  }

  // Update document status
  const { data: doc, error } = await sb
    .from('cleaner_documents')
    .update({
      status,
      reviewer_notes: reviewerNotes || null,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', docId)
    .select('cleaner_id, doc_type')
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // If criminal_check approved, set criminal_check_verified = true on cleaner
  if (doc.doc_type === 'criminal_check' && status === 'approved') {
    await sb.from('cleaners')
      .update({ criminal_check_verified: true })
      .eq('id', doc.cleaner_id)
  } else if (doc.doc_type === 'criminal_check' && status === 'rejected') {
    await sb.from('cleaners')
      .update({ criminal_check_verified: false })
      .eq('id', doc.cleaner_id)
  }

  return NextResponse.json({ success: true })
}
