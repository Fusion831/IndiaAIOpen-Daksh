import { useEffect, useState, type ReactNode } from 'react'
import type { LanguageCode } from '../types'
import { LanguageContext } from './useLanguage'

const STORAGE_KEY = 'dellivery_ui_lang'
const VALID_LANGS: LanguageCode[] = ['en', 'hinglish', 'hi', 'ta']

function readStoredLanguage(): LanguageCode {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw && VALID_LANGS.includes(raw as LanguageCode)) {
      return raw as LanguageCode
    }
  } catch {
    return 'en'
  }
  return 'en'
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>(readStoredLanguage)

  useEffect(() => {
    document.documentElement.lang = language === 'hinglish' ? 'en-IN' : language
  }, [language])

  const setLanguage = (lang: LanguageCode) => {
    setLanguageState(lang)
    try {
      window.localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      return
    }
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  )
}
