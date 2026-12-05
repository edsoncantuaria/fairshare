import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import ptBR from './locales/pt-BR.json';
import es from './locales/es.json';

export const resources = {
  en: { translation: en },
  'pt-BR': { translation: ptBR },
  es: { translation: es },
} as const;

export type AppLanguage = keyof typeof resources;

export const SUPPORTED_LANGUAGES: { code: AppLanguage; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'pt-BR', label: 'Português (Brasil)' },
  { code: 'es', label: 'Español' },
];

export const DEFAULT_LANGUAGE: AppLanguage = 'en';

export function normalizeLanguage(tag: string | undefined | null): AppLanguage {
  if (!tag) return DEFAULT_LANGUAGE;
  const lower = tag.toLowerCase();
  if (lower.startsWith('pt')) return 'pt-BR';
  if (lower.startsWith('es')) return 'es';
  if (lower.startsWith('en')) return 'en';
  return DEFAULT_LANGUAGE;
}

export function detectDeviceLanguage(): AppLanguage {
  try {
    const Localization = require('expo-localization') as {
      getLocales?: () => { languageTag?: string; languageCode?: string | null }[];
    };
    const locales = Localization.getLocales?.() ?? [];
    const first = locales[0];
    return normalizeLanguage(first?.languageTag ?? first?.languageCode ?? null);
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

let initialized = false;

export function initI18n(language?: AppLanguage): typeof i18n {
  if (initialized) {
    if (language) void i18n.changeLanguage(language);
    return i18n;
  }
  initialized = true;
  void i18n.use(initReactI18next).init({
    resources,
    lng: language ?? DEFAULT_LANGUAGE,
    fallbackLng: 'en',
    supportedLngs: Object.keys(resources),
    interpolation: { escapeValue: false },
  });
  return i18n;
}

export default i18n;
