'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { Pingram } from 'pingram'

// ─── SMS helper ──────────────────────────────────────────────────────────────

async function sendOwnerSms(ownerPhone: string, message: string, type: string) {
  const apiKey = process.env.PINGRAM_API_KEY

  if (!apiKey) {
    console.warn('PINGRAM_API_KEY not set — skipping SMS')
    return
  }

  try {
    const client = new Pingram({ apiKey })
    await client.send({
      type,
      to: { number: ownerPhone },
      sms: { message },
    })
  } catch (err) {
    console.error('Pingram SMS failed:', err)
  }
}

function formatDateTime(iso: string) {
  const d = new Date(iso)
  return d.toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

// ─── Auth + org helpers ───────────────────────────────────────────────────────

async function getSessionData() {
  const supabase = await createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('*, organizations(owner_phone, name)')
    .eq('id', user.id)
    .single()

  if (profileError || !profile) throw new Error('Profile not found')

  return { supabase, user, profile }
}

// ─── Clock In ────────────────────────────────────────────────────────────────

export async function clockIn() {
  const { supabase, user, profile } = await getSessionData()

  // Ensure no active shift already
  const { data: existing } = await supabase
    .from('shifts')
    .select('id')
    .eq('user_id', user.id)
    .in('status', ['active', 'paused'])
    .maybeSingle()

  if (existing) throw new Error('Already clocked in')

  const { error } = await supabase.from('shifts').insert({
    user_id: user.id,
    org_id: profile.org_id,
    clock_in: new Date().toISOString(),
    status: 'active',
  })

  if (error) throw new Error(error.message)

  const org = (profile as any).organizations
  await sendOwnerSms(
    org.owner_phone,
    `${profile.full_name} clocked IN\n${formatDateTime(new Date().toISOString())}`,
    'clock_in'
  )

  revalidatePath('/dashboard')
  revalidatePath('/history')
}

// ─── Clock Out ───────────────────────────────────────────────────────────────

export async function clockOut() {
  const { supabase, user, profile } = await getSessionData()

  const { data: shift, error: shiftError } = await supabase
    .from('shifts')
    .select('*')
    .eq('user_id', user.id)
    .in('status', ['active', 'paused'])
    .order('clock_in', { ascending: false })
    .limit(1)
    .single()

  if (shiftError || !shift) throw new Error('No active shift found')

  // Close any open break
  await supabase
    .from('breaks')
    .update({ ended_at: new Date().toISOString() })
    .eq('shift_id', shift.id)
    .is('ended_at', null)

  const clockOutTime = new Date().toISOString()
  const { error } = await supabase
    .from('shifts')
    .update({ clock_out: clockOutTime, status: 'completed' })
    .eq('id', shift.id)

  if (error) throw new Error(error.message)

  const org = (profile as any).organizations
  await sendOwnerSms(
    org.owner_phone,
    `${profile.full_name} clocked OUT\n${formatDateTime(clockOutTime)}`,
    'clock_out'
  )

  revalidatePath('/dashboard')
  revalidatePath('/history')
}

// ─── Pause (start break) ─────────────────────────────────────────────────────

export async function pauseShift() {
  const { supabase, user } = await getSessionData()

  const { data: shift, error: shiftError } = await supabase
    .from('shifts')
    .select('id')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .single()

  if (shiftError || !shift) throw new Error('No active shift to pause')

  await supabase
    .from('shifts')
    .update({ status: 'paused' })
    .eq('id', shift.id)

  await supabase.from('breaks').insert({
    shift_id: shift.id,
    started_at: new Date().toISOString(),
  })

  revalidatePath('/dashboard')
}

// ─── Resume (end break) ───────────────────────────────────────────────────────

export async function resumeShift() {
  const { supabase, user } = await getSessionData()

  const { data: shift, error: shiftError } = await supabase
    .from('shifts')
    .select('id')
    .eq('user_id', user.id)
    .eq('status', 'paused')
    .single()

  if (shiftError || !shift) throw new Error('No paused shift found')

  await supabase
    .from('breaks')
    .update({ ended_at: new Date().toISOString() })
    .eq('shift_id', shift.id)
    .is('ended_at', null)

  await supabase
    .from('shifts')
    .update({ status: 'active' })
    .eq('id', shift.id)

  revalidatePath('/dashboard')
}

// ─── Sign Out ────────────────────────────────────────────────────────────────

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath('/')
}
