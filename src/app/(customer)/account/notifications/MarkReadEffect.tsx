'use client'
import { useEffect } from 'react'

export default function MarkReadEffect() {
  useEffect(() => {
    // UX-2: delay 2 seconds to ensure user has had time to see notifications
    const timer = setTimeout(() => {
      fetch('/api/notifications/read', { method: 'POST' })
    }, 2000)
    return () => clearTimeout(timer)
  }, [])
  return null
}
