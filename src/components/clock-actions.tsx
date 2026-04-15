'use client'

import { useEffect, useOptimistic, useState, useTransition } from 'react'
import { toast } from 'sonner'
import { clockIn, clockOut, pauseShift, resumeShift } from '@/actions/clock'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useLocale } from '@/contexts/locale-context'
import type { Shift, Break } from '@/types'

interface Props {
  activeShift: (Shift & { breaks: Break[] }) | null
  todayShifts: (Shift & { breaks: Break[] })[]
  userName: string
  isToday: boolean
}

function msToHuman(ms: number) {
  const totalSec = Math.floor(ms / 1000)
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

function computeBreakMs(breaks: Break[]): number {
  return breaks.reduce((acc, b) => {
    if (!b.ended_at) return acc
    return acc + (new Date(b.ended_at).getTime() - new Date(b.started_at).getTime())
  }, 0)
}

function formatDuration(seconds: number) {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h > 0) return `${h}h ${m.toString().padStart(2, '0')}m ${s.toString().padStart(2, '0')}s`
  return `${m.toString().padStart(2, '0')}m ${s.toString().padStart(2, '0')}s`
}

function computeElapsed(shift: Shift & { breaks: Break[] }): number {
  const now = Date.now()
  const clockIn = new Date(shift.clock_in).getTime()
  const totalShiftMs = now - clockIn

  const completedBreakMs = shift.breaks.reduce((acc, b) => {
    if (!b.ended_at) return acc
    return acc + (new Date(b.ended_at).getTime() - new Date(b.started_at).getTime())
  }, 0)

  const openBreak = shift.breaks.find((b) => !b.ended_at)
  const currentBreakMs = openBreak ? now - new Date(openBreak.started_at).getTime() : 0

  const workMs = totalShiftMs - completedBreakMs - currentBreakMs
  return Math.floor(workMs / 1000)
}

export function ClockActions({ activeShift, todayShifts, userName, isToday }: Props) {
  const [isPending, startTransition] = useTransition()
  const { t, locale } = useLocale()

  const [optimisticShift, setOptimisticShift] = useOptimistic(
    activeShift,
    (current, action: 'clockOut' | 'pause' | 'resume') => {
      if (action === 'clockOut') return null
      if (action === 'pause') return { ...current!, status: 'paused' as const }
      return { ...current!, status: 'active' as const }
    }
  )

  const [elapsed, setElapsed] = useState(() =>
    optimisticShift ? computeElapsed(optimisticShift) : 0
  )

  useEffect(() => {
    if (!optimisticShift) return
    const id = setInterval(() => {
      setElapsed(computeElapsed(optimisticShift))
    }, 1000)
    return () => clearInterval(id)
  }, [optimisticShift])

  const greeting = () => {
    const h = new Date().getHours()
    if (h < 12) return t('greeting.morning')
    if (h < 17) return t('greeting.afternoon')
    return t('greeting.evening')
  }

  const dateLocale = locale === 'es' ? 'es-ES' : 'en-US'

  function run(
    action: () => Promise<void>,
    label: string,
    optimisticAction?: 'clockOut' | 'pause' | 'resume'
  ) {
    startTransition(async () => {
      if (optimisticAction) setOptimisticShift(optimisticAction)
      try {
        await action()
        toast.success(label)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : t('error.generic'))
      }
    })
  }

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div>
        <h2 className="text-2xl font-bold">
          {greeting()}, {userName.split(' ')[0]}
        </h2>
      </div>

      {/* Selected day's completed shifts */}
      {todayShifts.length > 0 && (
        <div className="space-y-2">
          {todayShifts.map((shift) => {
            const start = new Date(shift.clock_in)
            const end = shift.clock_out ? new Date(shift.clock_out) : null
            const breakMs = computeBreakMs(shift.breaks)
            const totalMs = end ? end.getTime() - start.getTime() : null
            const workMs = totalMs !== null ? totalMs - breakMs : null

            const timeIn = start.toLocaleTimeString(dateLocale, {
              hour: 'numeric',
              minute: '2-digit',
              hour12: true,
            })
            const timeOut = end
              ? end.toLocaleTimeString(dateLocale, {
                  hour: 'numeric',
                  minute: '2-digit',
                  hour12: true,
                })
              : null

            return (
              <Card key={shift.id} className="border-border bg-card">
                <CardContent className="py-3">
                  <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                    <div>
                      <p className="text-xs text-muted-foreground">{t('shift.clockIn')}</p>
                      <p className="font-medium">{timeIn}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">{t('shift.clockOut')}</p>
                      <p className="font-medium">{timeOut ?? '—'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">{t('shift.workTime')}</p>
                      <p className="font-medium">
                        {workMs !== null ? msToHuman(workMs) : '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">{t('shift.breakTime')}</p>
                      <p className="font-medium">
                        {breakMs > 0 ? msToHuman(breakMs) : '—'}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Status card — only shown when viewing today */}
      {isToday && (
        <Card className="border-border bg-card">
          <CardContent className="py-6">
            {optimisticShift ? (
              <div className="flex flex-col items-center gap-3 text-center">
                <Badge
                  className={
                    optimisticShift.status === 'paused'
                      ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                      : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                  }
                >
                  {optimisticShift.status === 'paused' ? t('clock.onBreak') : t('clock.clockedIn')}
                </Badge>
                <div
                  className="font-mono text-4xl font-bold tabular-nums tracking-tight"
                  aria-live="polite"
                  aria-label={`Work time: ${formatDuration(elapsed)}`}
                >
                  {formatDuration(elapsed)}
                </div>
                <p className="text-xs text-muted-foreground">
                  {t('clock.startedAt')}{' '}
                  {new Date(optimisticShift.clock_in).toLocaleTimeString(dateLocale, {
                    hour: 'numeric',
                    minute: '2-digit',
                    hour12: true,
                  })}
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 py-2 text-center">
                <Badge className="bg-zinc-500/20 text-zinc-400 border-zinc-500/30">
                  {t('clock.notClockedIn')}
                </Badge>
                <p className="text-sm text-muted-foreground mt-1">
                  {t('clock.startPrompt')}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Action buttons — only shown when viewing today */}
      {isToday ? (
        <div className="space-y-3">
          {!optimisticShift ? (
            <Button
              className="h-16 w-full cursor-pointer bg-emerald-600 text-base font-bold hover:bg-emerald-500 active:scale-[0.98] transition-all duration-150 disabled:opacity-50"
              disabled={isPending}
              onClick={() => run(clockIn, t('clock.clockInSuccess'))}
            >
              {t('clock.clockIn')}
            </Button>
          ) : (
            <>
              <Button
                className="h-16 w-full cursor-pointer bg-red-600 text-base font-bold hover:bg-red-500 active:scale-[0.98] transition-all duration-150 disabled:opacity-50"
                disabled={isPending}
                onClick={() => run(clockOut, t('clock.clockOutSuccess'), 'clockOut')}
              >
                {t('clock.clockOut')}
              </Button>

              <Button
                className="h-14 w-full cursor-pointer bg-amber-600 text-base font-semibold hover:bg-amber-500 active:scale-[0.98] transition-all duration-150 disabled:opacity-50"
                disabled={isPending}
                onClick={() =>
                  optimisticShift.status === 'paused'
                    ? run(resumeShift, t('clock.resumeSuccess'), 'resume')
                    : run(pauseShift, t('clock.pauseSuccess'), 'pause')
                }
              >
                {optimisticShift.status === 'paused' ? t('clock.resume') : t('clock.pause')}
              </Button>
            </>
          )}
        </div>
      ) : (
        /* Past date — read-only notice */
        todayShifts.length === 0 && (
          <Card className="border-border bg-card">
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              {t('date.past.noShifts')}
            </CardContent>
          </Card>
        )
      )}
    </div>
  )
}
