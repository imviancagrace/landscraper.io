'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { Locale } from '@/lib/i18n'

export async function setLanguage(locale: Locale) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { error } = await supabase
    .from('profiles')
    .update({ language: locale })
    .eq('id', user.id)

  if (error) throw new Error(error.message)

  revalidatePath('/', 'layout')
}
