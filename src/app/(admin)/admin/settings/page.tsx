import { createClient } from '@/lib/supabase/server'

interface SettingRow {
  key: string
  value: string
  description: string | null
  updated_at: string
}

export default async function AdminSettingsPage() {
  const supabase = await createClient()
  const { data: rawSettings } = await supabase
    .from('platform_settings')
    .select('*')
    .order('key')

  const settings = rawSettings as unknown as SettingRow[] | null

  return (
    <div>
      <h1 className="text-2xl font-semibold text-[#1A1A1A] mb-6">平台設定</h1>

      <div className="bg-white rounded-2xl border border-[#E8EDE6] overflow-hidden">
        {!settings || settings.length === 0 ? (
          <div className="text-center py-16 text-[#9CA3AF]">
            <p className="text-4xl mb-3">⚙️</p>
            <p>目前沒有平台設定項目</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E8EDE6] bg-[#F8F9F6]">
                <th className="text-left px-5 py-3 font-medium text-[#6B7280]">設定鍵</th>
                <th className="text-left px-5 py-3 font-medium text-[#6B7280]">值</th>
                <th className="text-left px-5 py-3 font-medium text-[#6B7280]">說明</th>
                <th className="text-left px-5 py-3 font-medium text-[#6B7280]">更新時間</th>
              </tr>
            </thead>
            <tbody>
              {settings.map((s, i) => (
                <tr key={s.key} className={i < settings.length - 1 ? 'border-b border-[#E8EDE6]' : ''}>
                  <td className="px-5 py-3 font-mono text-[#1A1A1A] text-xs">{s.key}</td>
                  <td className="px-5 py-3 text-[#1A1A1A]">{s.value}</td>
                  <td className="px-5 py-3 text-[#9CA3AF]">{s.description || '—'}</td>
                  <td className="px-5 py-3 text-[#9CA3AF] text-xs">{new Date(s.updated_at).toLocaleDateString('zh-TW')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
