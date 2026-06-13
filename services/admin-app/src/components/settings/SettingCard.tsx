"use client";

import React, { useState } from 'react';
import { SourceIndicator } from './SourceIndicator';
import { validateSetting } from '@/schemas/settings-schemas';
import { SettingsService } from '@/services/settings-service';
import { updateSetting } from '@/services/settings-service';
import { formatSettingLabel } from '@/utils/format-setting-label';

interface SettingCardProps {
  service: SettingsService;
  settingKey: string;
  value: any;
  description?: string;
  category: string;
  source?: 'db' | 'env' | 'default';
  onUpdate?: () => void;
}

/**
 * Clés stockées en centimes côté payments-service mais saisies/affichées en FCFA
 * dans l'admin pour éviter toute confusion (1000 FCFA = 100000 centimes).
 */
const CENTIMES_AMOUNT_KEYS = new Set<string>([
  'promo_first_purchase_amount',
  'promo_first_purchase_min_order',
  'wallet_min_cashout_amount',
]);

const MARQUEE_MESSAGES_KEY = 'promo_marquee_messages';

const messagesArrayToText = (raw: unknown): string => {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => (typeof item === 'string' ? item : ''))
      .filter(Boolean)
      .join('\n');
  }
  if (typeof raw === 'string') {
    return raw;
  }
  return '';
};

const messagesTextToArray = (text: string): string[] =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

const centimesToFcfa = (raw: any): number => {
  const n = Number(raw);
  return Number.isFinite(n) ? Math.round(n / 100) : 0;
};

const fcfaToCentimes = (raw: any): string => {
  const n = Number(raw);
  return String(Number.isFinite(n) ? Math.round(n * 100) : 0);
};

export const SettingCard: React.FC<SettingCardProps> = ({
  service,
  settingKey,
  value: initialValue,
  description,
  category,
  source = 'db',
  onUpdate,
}) => {
  const isCentimesAmount = CENTIMES_AMOUNT_KEYS.has(settingKey);
  const isMarqueeMessages = settingKey === MARQUEE_MESSAGES_KEY;

  // Pour les montants en centimes, on travaille en FCFA dans l'UI.
  const [value, setValue] = useState<any>(
    isCentimesAmount
      ? centimesToFcfa(initialValue)
      : isMarqueeMessages
        ? messagesArrayToText(initialValue)
        : initialValue
  );
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    // Reconvertir en centimes avant validation/sauvegarde pour les montants.
    const outgoingValue = isCentimesAmount
      ? fcfaToCentimes(value)
      : isMarqueeMessages
        ? messagesTextToArray(String(value ?? ''))
        : value;

    // Validation
    const validation = validateSetting(service, settingKey, outgoingValue);
    if (!validation.valid) {
      setError(validation.error || 'Invalid value');
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      await updateSetting(service, settingKey, outgoingValue, category, description);
      setIsEditing(false);
      onUpdate?.();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors de la sauvegarde');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setValue(
      isCentimesAmount
        ? centimesToFcfa(initialValue)
        : isMarqueeMessages
          ? messagesArrayToText(initialValue)
          : initialValue
    );
    setIsEditing(false);
    setError(null);
  };

  const renderValue = () => {
    if (isMarqueeMessages) {
      return (
        <div>
          <textarea
            value={value ?? ''}
            onChange={(e) => setValue(e.target.value)}
            disabled={!isEditing}
            className="textarea textarea-bordered w-full text-sm"
            rows={6}
            placeholder={'🎁 {{amount}} FCFA offerts pour votre 1er achat\n💸 Crédités sur votre solde après réception'}
          />
          <p className="text-xs text-base-content/60 mt-1">
            Un message par ligne. Utilisez <code>{'{{amount}}'}</code> pour insérer le montant du bonus 1er achat.
          </p>
        </div>
      );
    }

    if (isCentimesAmount) {
      return (
        <div>
          <div className="join w-full">
            <input
              type="number"
              min={0}
              step={1}
              value={value ?? ''}
              onChange={(e) =>
                setValue(e.target.value === '' ? '' : Number(e.target.value))
              }
              disabled={!isEditing}
              className="input input-bordered w-full join-item"
            />
            <span className="btn btn-disabled join-item">FCFA</span>
          </div>
          <p className="text-xs text-base-content/60 mt-1">
            Saisie en FCFA (converti automatiquement pour le stockage).
          </p>
        </div>
      );
    }

    if (typeof value === 'boolean') {
      return (
        <input
          type="checkbox"
          checked={value}
          onChange={(e) => setValue(e.target.checked)}
          disabled={!isEditing}
          className="toggle toggle-primary"
        />
      );
    }

    if (typeof value === 'number') {
      return (
        <input
          type="number"
          value={value}
          onChange={(e) => setValue(Number(e.target.value))}
          disabled={!isEditing}
          className="input input-bordered w-full"
        />
      );
    }

    if (Array.isArray(value) || (typeof value === 'object' && value !== null)) {
      return (
        <textarea
          value={JSON.stringify(value, null, 2)}
          onChange={(e) => {
            try {
              setValue(JSON.parse(e.target.value));
              setError(null);
            } catch {
              setError('JSON invalide');
            }
          }}
          disabled={!isEditing}
          className="textarea textarea-bordered w-full font-mono text-sm"
          rows={6}
        />
      );
    }

    // Pour les clés API, utiliser un input de type password en mode lecture
    const isApiKey = settingKey.includes('API_KEY') || settingKey.includes('SECRET') || settingKey.includes('TOKEN');

    return (
      <input
        type={isApiKey && !isEditing ? "password" : "text"}
        value={value || ''}
        onChange={(e) => setValue(e.target.value)}
        disabled={!isEditing}
        className="input input-bordered w-full"
        placeholder={isApiKey && !value ? "Clé API non configurée" : ""}
      />
    );
  };

  const isApiKey = settingKey.includes('API_KEY') || settingKey.includes('SECRET') || settingKey.includes('TOKEN');

  return (
    <div className="card bg-base-100 shadow-md">
      <div className="card-body">
        <div className="flex justify-between items-start mb-2">
          <div className="flex-1">
            <h3 className="card-title text-lg">{formatSettingLabel(settingKey)}</h3>
            {description && <p className="text-sm text-base-content/70 mt-1">{description}</p>}
            {isApiKey && !value && (
              <div className="alert alert-warning mt-2 py-2">
                <span className="text-xs">⚠️ Clé API non configurée. Veuillez la configurer pour activer cette fonctionnalité.</span>
              </div>
            )}
          </div>
          <SourceIndicator source={source} />
        </div>

        <div className="mt-4">
          {renderValue()}
          {error && <p className="text-error text-sm mt-2">{error}</p>}
        </div>

        <div className="card-actions justify-end mt-4">
          {!isEditing ? (
            <button
              className="btn btn-sm btn-primary"
              onClick={() => setIsEditing(true)}
              disabled={source === 'env' || source === 'default'}
            >
              Modifier
            </button>
          ) : (
            <>
              <button className="btn btn-sm btn-ghost" onClick={handleCancel} disabled={isSaving}>
                Annuler
              </button>
              <button className="btn btn-sm btn-primary" onClick={handleSave} disabled={isSaving}>
                {isSaving ? (
                  <>
                    <span className="loading loading-spinner loading-xs"></span>
                    Sauvegarde...
                  </>
                ) : (
                  'Enregistrer'
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
