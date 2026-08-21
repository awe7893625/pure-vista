import type { MetadataRoute } from 'next'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://pure-vista.vercel.app'

  const supabase = await createClient()

  // 抓已通過審核的清潔師
  const { data: cleaners } = await supabase
    .from('cleaners')
    .select('id, updated_at')
    .eq('status', 'approved') as { data: { id: string; updated_at: string }[] | null }

  const cleanerUrls: MetadataRoute.Sitemap = (cleaners ?? []).map((c) => ({
    url: `${baseUrl}/cleaners/${c.id}`,
    lastModified: c.updated_at ? new Date(c.updated_at) : new Date(),
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }))

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${baseUrl}/cleaners`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    ...cleanerUrls,
  ]
}
