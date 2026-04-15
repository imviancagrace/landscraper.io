'use client'

import { useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useLocale } from '@/contexts/locale-context'

interface Props {
  viewDate: Date
  isToday: boolean
}

function toDateParam(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function formatViewDate(d: Date, locale: string, isToday: boolean, isTodayStr: string, isYesterdayStr: string): string {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)

  const dMidnight = new Date(d)
  dMidnight.setHours(0, 0, 0, 0)

  if (isToday) return isTodayStr
  if (dMidnight.getTime() === yesterday.getTime()) return isYesterdayStr

  return d.toLocaleDateString(locale === 'es' ? 'es-ES' : 'en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function DateNavigator({ viewDate, isToday }: Props) {
  const router = useRouter()
  const { locale, t } = useLocale()

  function navigate(direction: -1 | 1) {
    const next = new Date(viewDate)
    next.setDate(next.getDate() + direction)

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    next.setHours(0, 0, 0, 0)

    if (next > today) return // never advance past today

    if (next.getTime() === today.getTime()) {
      router.push('/dashboard') // back to today — drop the query param
    } else {
      router.push(`/dashboard?date=${toDateParam(next)}`)
    }
  }

  const label = formatViewDate(viewDate, locale, isToday, t('date.today'), t('date.yesterday'))

  return (
    <div className="flex items-center justify-between">
      <button
        onClick={() => navigate(-1)}
        className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        aria-label="Previous day"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>

      <span className="text-sm font-medium text-foreground">{label}</span>

      {isToday ? (
        <div className="h-8 w-8" /> // invisible spacer to keep label centred
      ) : (
        <button
          onClick={() => navigate(1)}
          className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label="Next day"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      )}
    </div>
  )
}
