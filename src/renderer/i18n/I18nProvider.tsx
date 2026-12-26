import { createContext, useContext, useMemo, type ReactElement, type ReactNode } from 'react';
import type { LocaleId } from '@shared/types';
import { cs } from './cs';
import { en, type TranslationKey } from './en';

const DICTIONARIES: Record<LocaleId, Record<TranslationKey, string>> = {
  en,
  cs
};

export interface I18nContextValue {
  locale: LocaleId;
  setLocale: (locale: LocaleId) => void;
  toggleLocale: () => void;
  t: (key: TranslationKey) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

interface I18nProviderProps {
  locale: LocaleId;
  onChangeLocale: (locale: LocaleId) => void;
  children: ReactNode;
}

export function I18nProvider({
  locale,
  onChangeLocale,
  children
}: I18nProviderProps): ReactElement {
  const value = useMemo<I18nContextValue>(() => {
    const dict = DICTIONARIES[locale] ?? en;
    return {
      locale,
      setLocale: onChangeLocale,
      toggleLocale: () => onChangeLocale(locale === 'en' ? 'cs' : 'en'),
      t: (key: TranslationKey) => dict[key] ?? en[key]
    };
  }, [locale, onChangeLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
