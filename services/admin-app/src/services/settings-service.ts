import { PAYMENTS_SERVICE_URL, LOGISTICS_SERVICE_URL } from '@/config/services';
import { axiosInstance } from '@/utils/axios-instance';

export type SettingsService = 'payments' | 'logistics';

export interface Setting {
  key: string;
  value: any;
  description?: string;
  category: string;
  source?: 'db' | 'env' | 'default';
  isActive?: boolean;
  priority?: number;
}

export interface SettingsByCategory {
  [category: string]: Record<string, any>;
}

export interface SettingsOverview {
  payments: SettingsByCategory;
  logistics: SettingsByCategory;
  timestamp: string;
}

const getServiceUrl = (service: SettingsService): string => {
  return service === 'payments' ? PAYMENTS_SERVICE_URL : LOGISTICS_SERVICE_URL;
};

/**
 * Récupère tous les settings d'un service
 */
export const getSettingsByService = async (service: SettingsService): Promise<SettingsByCategory> => {
  const url = `${getServiceUrl(service)}/settings`;
  const response = await axiosInstance.get(url);
  return response.data;
};

/**
 * Récupère les settings d'une catégorie spécifique
 */
export const getSettingsByCategory = async (
  service: SettingsService,
  category: string
): Promise<Record<string, any>> => {
  const url = `${getServiceUrl(service)}/settings/${category}`;
  const response = await axiosInstance.get(url);
  return response.data;
};

/**
 * Récupère un setting spécifique par sa clé
 */
export const getSetting = async (
  service: SettingsService,
  key: string
): Promise<{ key: string; value: any }> => {
  const url = `${getServiceUrl(service)}/settings/${key}`;
  const response = await axiosInstance.get(url);
  return response.data;
};

/**
 * Met à jour un setting
 */
export const updateSetting = async (
  service: SettingsService,
  key: string,
  value: any,
  category?: string,
  description?: string
): Promise<{ message: string; key: string; value: any }> => {
  const url = `${getServiceUrl(service)}/settings/${key}`;
  const response = await axiosInstance.post(url, {
    value: typeof value === 'string' ? value : JSON.stringify(value),
    category,
    description,
  });
  return response.data;
};

/**
 * Récupère la vue d'ensemble de tous les settings
 */
export const getSettingsOverview = async (): Promise<SettingsOverview> => {
  const [payments, logistics] = await Promise.all([
    getSettingsByService('payments'),
    getSettingsByService('logistics'),
  ]);

  return {
    payments,
    logistics,
    timestamp: new Date().toISOString(),
  };
};

/**
 * Initialise les settings par défaut pour un service
 */
export const initializeDefaults = async (
  service: SettingsService,
  erase: boolean = false
): Promise<{ message: string; timestamp: Date }> => {
  const url = `${getServiceUrl(service)}/settings/initialize-defaults?erase=${erase}`;
  const response = await axiosInstance.post(url);
  return response.data;
};
