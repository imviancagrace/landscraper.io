import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { translations } from '@/lib/i18n'
import type { Shift, Break } from '@/types'
import type { Locale } from '@/lib/i18n'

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

export default async function HistoryPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('language')
    .eq('id', user.id)
    .single()

  const lang = (profile?.language ?? 'en') as Locale
  const dateLocale = lang === 'es' ? 'es-ES' : 'en-US'

  const { data: shifts } = await supabase
    .from('shifts')
    .select('*, breaks(*)')
    .eq('user_id', user.id)
    .order('clock_in', { ascending: false })
    .limit(50)

  const rows = (shifts ?? []) as (Shift & { breaks: Break[] })[]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">{translations[lang]['history.title']}</h2>
        <p className="text-sm text-muted-foreground">{translations[lang]['history.subtitle']}</p>
      </div>

      {rows.length === 0 ? (
        <Card className="border-border bg-card">
          <CardContent className="py-12 text-center text-muted-foreground">
            {translations[lang]['history.empty']}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {rows.map((shift) => {
            const start = new Date(shift.clock_in)
            const end = shift.clock_out ? new Date(shift.clock_out) : null
            const breakMs = computeBreakMs(shift.breaks)
            const totalMs = end ? end.getTime() - start.getTime() : null
            const workMs = totalMs !== null ? totalMs - breakMs : null

            const dateLabel = start.toLocaleDateString(dateLocale, {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            })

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

            const statusLabel =
              shift.status === 'completed'
                ? translations[lang]['status.completed']
                : shift.status === 'paused'
                ? translations[lang]['status.paused']
                : translations[lang]['status.active']

            return (
              <Card key={shift.id} className="border-border bg-card">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base font-semibold">{dateLabel}</CardTitle>
                    <Badge
                      className={
                        shift.status === 'completed'
                          ? 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30'
                          : shift.status === 'paused'
                          ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                          : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                      }
                    >
                      {statusLabel}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                    <div>
                      <p className="text-xs text-muted-foreground">{translations[lang]['shift.clockIn']}</p>
                      <p className="font-medium">{timeIn}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">{translations[lang]['shift.clockOut']}</p>
                      <p className="font-medium">{timeOut ?? '—'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">{translations[lang]['shift.workTime']}</p>
                      <p className="font-medium">
                        {workMs !== null ? msToHuman(workMs) : '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">{translations[lang]['shift.breakTime']}</p>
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
    </div>
  )
}
