import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL('https://pure-vista.vercel.app'),
  title: '澄境清潔 | Pure Vista — 清潔服務媒合平台',
  description:
    '澄境清潔 Pure Vista 是台灣專業的清潔服務媒合平台，連結有需求的家庭與經過審核的清潔師，提供居家清潔、辦公室清潔、搬家打掃等多元服務。',
  keywords: '清潔服務, 居家清潔, 清潔師, 台灣清潔, Pure Vista, 澄境清潔',
  authors: [{ name: 'Pure Vista Team' }],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  openGraph: {
    title: '澄境清潔 | Pure Vista',
    description: '台灣專業清潔服務媒合平台，快速找到優質清潔師。',
    locale: 'zh_TW',
    type: 'website',
    url: 'https://pure-vista.vercel.app',
    siteName: '澄境清潔 Pure Vista',
    images: [
      {
        url: 'https://pure-vista.vercel.app/og-image.png',
        width: 1200,
        height: 630,
        alt: '澄境清潔 Pure Vista',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: '澄境清潔 | Pure Vista',
    description: '台灣專業清潔服務媒合平台',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="zh-TW">
      <body className="antialiased bg-[#F8F9F6] text-[#1A1A1A]">
        {children}
      </body>
    </html>
  )
}
