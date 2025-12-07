// src/utils/i18n/index.ts
import { fr } from './fr';
import { en } from './en';
import { Locale } from './types';

export const translations: Record<Locale, typeof fr> = {
    fr,
    en,
};

export * from './types';
export * from './config.type';