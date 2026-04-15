'use client'

import { useLocale } from '@/contexts/locale-context'
import { setLanguage } from '@/actions/preferences'
import type { Locale } from '@/lib/i18n'

export function LanguageSwitcher() {
  const { locale } = useLocale()
  const next: Locale = locale === 'en' ? 'es' : 'en'

  return (
    <button
      onClick={() => setLanguage(next)}
      className="rounded px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      aria-label={locale === 'en' ? 'Switch to Spanish' : 'Switch to English'}
    >
      {locale === 'en' ? 'ES' : 'EN'}
    </button>
  )
}
