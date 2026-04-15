import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { ClockActions } from '@/components/clock-actions'
import { DateNavigator } from '@/components/date-navigator'
import type { Shift, Break } from '@/types'

interface PageProps {
  searchParams: Promise<{ date?: string }>
}

export default async function DashboardPage({ searchParams }: PageProps) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name')
    .eq('id', user.id)
    .single()

  // Resolve the selected date from query param
  const { date: dateParam } = await searchParams

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  let viewDate: Date
  if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
    const parsed = new Date(dateParam + 'T00:00:00')
    viewDate = isNaN(parsed.getTime()) || parsed > today ? today : parsed
  } else {
    viewDate = today
  }

  const isToday = viewDate.getTime() === today.getTime()

  const dayStart = new Date(viewDate)
  const dayEnd = new Date(viewDate)
  dayEnd.setDate(dayEnd.getDate() + 1)

  // Active/paused shift — only relevant for today
  let shift = null
  if (isToday) {
    const { data } = await supabase
      .from('shifts')
      .select('*, breaks(*)')
      .eq('user_id', user.id)
      .in('status', ['active', 'paused'])
      .order('clock_in', { ascending: false })
      .limit(1)
      .maybeSingle()
    shift = data
  }

  // Completed shifts for the selected day
  const { data: dayShifts } = await supabase
    .from('shifts')
    .select('*, breaks(*)')
    .eq('user_id', user.id)
    .eq('status', 'completed')
    .gte('clock_in', dayStart.toISOString())
    .lt('clock_in', dayEnd.toISOString())
    .order('clock_in', { ascending: true })

  return (
    <div className="space-y-4">
      <DateNavigator viewDate={viewDate} isToday={isToday} />
      <ClockActions
        activeShift={shift as (Shift & { breaks: Break[] }) | null}
        todayShifts={(dayShifts ?? []) as (Shift & { breaks: Break[] })[]}
        userName={profile?.full_name ?? 'there'}
        isToday={isToday}
      />
    </div>
  )
}
