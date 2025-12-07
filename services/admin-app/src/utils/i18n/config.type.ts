import Cookies from "js-cookie";
import { Locale, locales } from './types';

// src/utils/i18n/config.ts
export const currentLocale = Cookies.get("APP_LOCALE") || 'fr';

// Ré-exporter les types pour compatibilité
export type { Locale, Translation } from './types';
export { locales };
