'use client'

import { createContext, useContext, useState } from 'react'
import translations, { Language } from '@/lib/translations'

const STORAGE_KEY = 'iaso-language'

type Translations = (typeof translations)[Language]

type LanguageContextType = {
  language: Language
  t: Translations
  toggleLanguage: () => void
}

const LanguageContext = createContext<LanguageContextType | null>(null)

function getInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'fr'
  const saved = localStorage.getItem(STORAGE_KEY)
  return saved === 'en' ? 'en' : 'fr'
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>(getInitialLanguage)

  const toggleLanguage = () => setLanguage((l) => {
    const next: Language = l === 'fr' ? 'en' : 'fr'
    localStorage.setItem(STORAGE_KEY, next)
    return next
  })

  return (
    <LanguageContext.Provider value={{ language, t: translations[language], toggleLanguage }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useLanguage must be used within a LanguageProvider')
  return ctx
}
