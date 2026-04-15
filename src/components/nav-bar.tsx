'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Clock, History, LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { signOut } from '@/actions/clock'
import { useLocale } from '@/contexts/locale-context'
import { LanguageSwitcher } from '@/components/language-switcher'

function NavLinks() {
  const pathname = usePathname()
  const { t } = useLocale()

  const linkClass = (href: string) =>
    `flex h-9 items-center gap-1.5 rounded-md px-3 text-sm transition-colors cursor-pointer ` +
    (pathname === href
      ? 'bg-muted text-foreground'
      : 'text-muted-foreground hover:bg-muted hover:text-foreground')

  return (
    <>
      <Link href="/dashboard" className={linkClass('/dashboard')}>
        <Clock className="h-4 w-4" />
        <span className="hidden sm:inline">{t('nav.clock')}</span>
      </Link>
      <Link href="/history" className={linkClass('/history')}>
        <History className="h-4 w-4" />
        <span className="hidden sm:inline">{t('nav.history')}</span>
      </Link>
    </>
  )
}

interface NavBarProps {
  userName: string
}

export function NavBar({ userName }: NavBarProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/80 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-lg items-center justify-between px-4">
        {/* Logo */}
        <Link href="/dashboard" className="flex items-center gap-2 font-semibold cursor-pointer">
          <Clock className="h-5 w-5 text-primary" />
          <span className="text-sm">Landscraper</span>
        </Link>

        {/* Nav links + user */}
        <div className="flex items-center gap-1">
          <NavLinks />

          <div className="ml-2 flex items-center gap-2 border-l border-border pl-3">
            <LanguageSwitcher />
            <span className="hidden text-sm text-muted-foreground sm:block">{userName}</span>
            <form action={signOut}>
              <Button
                variant="ghost"
                size="icon"
                type="submit"
                className="h-9 w-9 cursor-pointer"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </div>
      </div>
    </header>
  )
}
