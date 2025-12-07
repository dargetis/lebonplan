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

export const SettingCard: React.FC<SettingCardProps> = ({
  service,
  settingKey,
  value: initialValue,
  description,
  category,
  source = 'db',
  onUpdate,
}) => {
  const [value, setValue] = useState<any>(initialValue);
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    // Validation
    const validation = validateSetting(service, settingKey, value);
    if (!validation.valid) {
      setError(validation.error || 'Invalid value');
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      await updateSetting(service, settingKey, value, category, description);
      setIsEditing(false);
      onUpdate?.();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erreur lors de la sauvegarde');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setValue(initialValue);
    setIsEditing(false);
    setError(null);
  };

  const renderValue = () => {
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
