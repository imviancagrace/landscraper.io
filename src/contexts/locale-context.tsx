'use client'

import { createContext, useContext } from 'react'
import { translations, type Locale, type TranslationKey } from '@/lib/i18n'

interface LocaleContextValue {
  locale: Locale
  t: (key: TranslationKey) => string
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: 'en',
  t: (key) => translations.en[key],
})

export function LocaleProvider({
  locale,
  children,
}: {
  locale: Locale
  children: React.ReactNode
}) {
  const t = (key: TranslationKey): string => translations[locale][key]
  return (
    <LocaleContext.Provider value={{ locale, t }}>
      {children}
    </LocaleContext.Provider>
  )
}

export function useLocale() {
  return useContext(LocaleContext)
}
