import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { NavBar } from '@/components/nav-bar'
import { LocaleProvider } from '@/contexts/locale-context'
import type { Locale } from '@/lib/i18n'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, language')
    .eq('id', user.id)
    .single()

  const locale = (profile?.language ?? 'en') as Locale

  return (
    <LocaleProvider locale={locale}>
      <div className="flex min-h-screen flex-col">
        <NavBar userName={profile?.full_name ?? user.email ?? 'Employee'} />
        <main className="mx-auto w-full max-w-lg flex-1 px-4 py-8">
          {children}
        </main>
      </div>
    </LocaleProvider>
  )
}
