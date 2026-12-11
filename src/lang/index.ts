import { createI18n } from 'vue-i18n';

import deAdjust from './de/adjust.json' with { type: 'json' };
import deApp from './de/app.json' with { type: 'json' };
import deFile from './de/file.json' with { type: 'json' };
import deLanguage from './de/language.json' with { type: 'json' };
import deLevel from './de/level.json' with { type: 'json' };
import deMicrophone from './de/microphone.json' with { type: 'json' };
import dePegel from './de/pegel.json' with { type: 'json' };
import deProfile from './de/profile.json' with { type: 'json' };
import deProject from './de/project.json' with { type: 'json' };
import deSettings from './de/settings.json' with { type: 'json' };
import deTheme from './de/theme.json' with { type: 'json' };
import enAdjust from './en/adjust.json' with { type: 'json' };
import enApp from './en/app.json' with { type: 'json' };
import enFile from './en/file.json' with { type: 'json' };
import enLanguage from './en/language.json' with { type: 'json' };
import enLevel from './en/level.json' with { type: 'json' };
import enMicrophone from './en/microphone.json' with { type: 'json' };
import enPegel from './en/pegel.json' with { type: 'json' };
import enProfile from './en/profile.json' with { type: 'json' };
import enProject from './en/project.json' with { type: 'json' };
import enSettings from './en/settings.json' with { type: 'json' };
import enTheme from './en/theme.json' with { type: 'json' };
import { DEFAULT_LOCALE, detectLocale } from './locales';
import type { LanguagePreference, Locale } from './locales';
import { languagePreference } from './preference';

const en = {
  app: enApp,
  settings: enSettings,
  language: enLanguage,
  theme: enTheme,
  microphone: enMicrophone,
  level: enLevel,
  adjust: enAdjust,
  pegel: enPegel,
  profile: enProfile,
  project: enProject,
  file: enFile,
};

// `en` is the reference: its keys type every `t('…')` call. `messages.test.ts` checks that the
// placeholders match.
type MessageSchema = typeof en;

// The same messages, at every level with only the keys of the reference: `never` for an extra key.
type SameKeys<T, Reference> = T extends string
  ? string
  : { [K in keyof T]: K extends keyof Reference ? SameKeys<T[K], Reference[K]> : never };

// Takes a translation only if it has exactly the keys of English: a missing or an extra key does
// not compile.
function translation<T extends MessageSchema>(messages: T & SameKeys<T, MessageSchema>): T {
  return messages;
}

const de = translation({
  app: deApp,
  settings: deSettings,
  language: deLanguage,
  theme: deTheme,
  microphone: deMicrophone,
  level: deLevel,
  adjust: deAdjust,
  pegel: dePegel,
  profile: deProfile,
  project: deProject,
  file: deFile,
});

export const messages = { en, de };

declare module 'vue-i18n' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the documented way to type keys
  export interface DefineLocaleMessage extends MessageSchema {}
}

// The language for a preference: the browser language for "auto", otherwise the chosen one.
export function resolveLocale(
  preference: LanguagePreference,
  languages: readonly string[] = navigator.languages,
): Locale {
  return preference === 'auto' ? detectLocale(languages) : preference;
}

export const i18n = createI18n({
  legacy: false,
  locale: resolveLocale(languagePreference.read()),
  fallbackLocale: DEFAULT_LOCALE,
  messages,
});

// Translates outside of components (stores, helpers, error messages).
export const t = i18n.global.t;

// Switches the language of the whole app, including the `lang` attribute of the page.
export function setLocale(locale: Locale): void {
  i18n.global.locale.value = locale;
  document.documentElement.lang = locale;
}

export { SUPPORTED_LOCALES, LANGUAGE_NAMES } from './locales';
export type { LanguagePreference, Locale } from './locales';
