// src/utils/i18n/index.ts
import { fr } from './fr';
import { en } from './en';
import { Locale } from './config.type';

export const translations: Record<Locale, typeof fr> = {
    fr,
    en,
};

export * from './config.type';