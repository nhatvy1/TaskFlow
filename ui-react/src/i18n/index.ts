import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import enAuth from './locales/en/auth.json'
import enBoard from './locales/en/board.json'
import enCommon from './locales/en/common.json'
import enHome from './locales/en/home.json'
import enLayout from './locales/en/layout.json'
import enMarketing from './locales/en/marketing.json'
import enSettings from './locales/en/settings.json'
import enTemplates from './locales/en/templates.json'
import enWorkspace from './locales/en/workspace.json'
import viAuth from './locales/vi/auth.json'
import viBoard from './locales/vi/board.json'
import viCommon from './locales/vi/common.json'
import viHome from './locales/vi/home.json'
import viLayout from './locales/vi/layout.json'
import viMarketing from './locales/vi/marketing.json'
import viSettings from './locales/vi/settings.json'
import viTemplates from './locales/vi/templates.json'
import viWorkspace from './locales/vi/workspace.json'

export const LANGUAGE_STORAGE_KEY = 'pipeline-language'

export const LANGUAGES = [
  { code: 'vi', label: 'Tiếng Việt', shortLabel: 'VI' },
  { code: 'en', label: 'English', shortLabel: 'EN' },
] as const

export type Language = (typeof LANGUAGES)[number]['code']

export const DEFAULT_LANGUAGE: Language = 'vi'

export const NAMESPACES = [
  'common',
  'auth',
  'workspace',
  'settings',
  'board',
  'templates',
  'home',
  'layout',
  'marketing',
] as const

export function isLanguage(value: unknown): value is Language {
  return value === 'vi' || value === 'en'
}

export function getStoredLanguage(): Language {
  if (typeof window === 'undefined') {
    return DEFAULT_LANGUAGE
  }

  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY)
    return isLanguage(stored) ? stored : DEFAULT_LANGUAGE
  } catch {
    return DEFAULT_LANGUAGE
  }
}

const resources = {
  en: {
    common: enCommon,
    auth: enAuth,
    workspace: enWorkspace,
    settings: enSettings,
    board: enBoard,
    templates: enTemplates,
    home: enHome,
    layout: enLayout,
    marketing: enMarketing,
  },
  vi: {
    common: viCommon,
    auth: viAuth,
    workspace: viWorkspace,
    settings: viSettings,
    board: viBoard,
    templates: viTemplates,
    home: viHome,
    layout: viLayout,
    marketing: viMarketing,
  },
}

function syncDocumentLanguage(language: string) {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = language
  }
}

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources,
    lng: getStoredLanguage(),
    fallbackLng: DEFAULT_LANGUAGE,
    supportedLngs: LANGUAGES.map((language) => language.code),
    defaultNS: 'common',
    fallbackNS: 'common',
    ns: [...NAMESPACES],
    interpolation: { escapeValue: false },
    initAsync: false,
    react: { useSuspense: false },
  })
}

syncDocumentLanguage(i18n.language)

i18n.on('languageChanged', (language) => {
  syncDocumentLanguage(language)

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language)
    } catch {
      // Ignore storage failures (private mode, quota, ...).
    }
  }
})

export default i18n
