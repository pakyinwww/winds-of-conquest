import React, { createContext, useContext, useEffect, useState } from 'react';
import { BuildingType, GeneralSkill, Season, TerrainType, UnitTypeId } from '../engine/types';
import { Dictionary, FactionText, CityText, zhHant } from './zhHant';
import { en } from './en';

export type Locale = 'zh-Hant' | 'en';

const DICTS: Record<Locale, Dictionary> = {
  'zh-Hant': zhHant,
  en,
};

const STORAGE_KEY = 'woc_locale';

let currentLocale: Locale = (() => {
  try {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null;
    if (saved === 'en' || saved === 'zh-Hant') return saved;
  } catch {
    // ignore storage errors in test/headless environments
  }
  return 'zh-Hant';
})();

export function getLocale(): Locale {
  return currentLocale;
}

export function setGlobalLocale(locale: Locale): void {
  currentLocale = locale;
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, locale);
      document.documentElement.lang = locale;
      document.title = DICTS[locale].ui.pageTitle;
    }
  } catch {
    // ignore
  }
}

export function getDict(locale: Locale = currentLocale): Dictionary {
  return DICTS[locale];
}

export function t(key: string, params?: Record<string, string | number>, locale: Locale = currentLocale): string {
  const dict = DICTS[locale];
  let str = dict.ui[key] ?? DICTS['zh-Hant'].ui[key] ?? key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      str = str.replaceAll(`{${k}}`, String(v));
    }
  }
  return str;
}

export function tSeason(season: Season, locale: Locale = currentLocale): string {
  return DICTS[locale].seasons[season];
}

export function tTerrain(terrain: TerrainType, locale: Locale = currentLocale): string {
  return DICTS[locale].terrains[terrain];
}

export function tBuilding(b: BuildingType, locale: Locale = currentLocale) {
  return DICTS[locale].buildings[b];
}

export function tUnit(u: UnitTypeId, locale: Locale = currentLocale) {
  return DICTS[locale].units[u];
}

export function tSkill(s: GeneralSkill, locale: Locale = currentLocale) {
  return DICTS[locale].skills[s];
}

export function tFaction(id: string, locale: Locale = currentLocale): FactionText {
  return (
    DICTS[locale].factions[id] ?? {
      name: id,
      shortName: id,
      rulerName: id,
      region: '',
      description: '',
    }
  );
}

export function tCity(id: string, fallbackName?: string, locale: Locale = currentLocale): CityText {
  return (
    DICTS[locale].cities[id] ?? {
      name: fallbackName ?? id,
      specialty: '',
    }
  );
}

export function tGeneral(id: string, fallbackName?: string, locale: Locale = currentLocale): string {
  return DICTS[locale].generals[id] ?? fallbackName ?? id;
}

interface I18nContextValue {
  locale: Locale;
  setLocale: (loc: Locale) => void;
  toggleLocale: () => void;
}

const I18nContext = createContext<I18nContextValue>({
  locale: 'zh-Hant',
  setLocale: () => {},
  toggleLocale: () => {},
});

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<Locale>(currentLocale);

  useEffect(() => {
    setGlobalLocale(locale);
  }, [locale]);

  const setLocale = (loc: Locale) => {
    setGlobalLocale(loc);
    setLocaleState(loc);
  };

  const toggleLocale = () => {
    setLocale(locale === 'zh-Hant' ? 'en' : 'zh-Hant');
  };

  return (
    <I18nContext.Provider value={{ locale, setLocale, toggleLocale }}>
      {children}
    </I18nContext.Provider>
  );
};

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
