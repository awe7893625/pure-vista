'use client'
import { useRouter } from 'next/navigation'

export default function BackButton() {
  const router = useRouter()
  return (
    <button
      onClick={() => router.back()}
      className="px-6 py-3 border border-[#E8EDE6] text-[#6B7280] rounded-xl text-sm font-medium hover:bg-white transition-colors"
    >
      返回上頁
    </button>
  )
}
