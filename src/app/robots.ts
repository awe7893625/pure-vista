import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin', '/provider', '/api', '/auth'],
      },
      {
        userAgent: ['ClaudeBot', 'GPTBot', 'PerplexityBot', 'Google-Extended', 'Amazonbot'],
        allow: '/',
        disallow: ['/admin', '/provider', '/api', '/auth'],
      },
    ],
    sitemap: 'https://pure-vista.vercel.app/sitemap.xml',
  }
}
