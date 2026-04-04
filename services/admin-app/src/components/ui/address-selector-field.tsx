"use client";

import React, { useCallback, useState } from 'react';
import { AddressSelectorModal, AddressSelectionData } from '@lebonplan/shared-address-selector';
import { AddressDisplay } from '@lebonplan/shared-address-selector';
import { MapPin } from 'lucide-react';
import Cookies from 'js-cookie';
import { TOKEN_KEY } from '@/config/services';

export interface AddressSelectorFieldProps {
    value?: AddressSelectionData | null;
    onChange: (address: AddressSelectionData | null) => void;
    label?: string;
    required?: boolean;
    className?: string;
    googleBaseUrl: string;
    maxAccuracy?: number;
    /** Afficher ou masquer le label (utile quand il y a déjà une légende de section) */
    showLabel?: boolean;
    /** Afficher ou masquer l'adresse Google formatée quand l'adresse est personnalisée */
    showFormattedAddress?: boolean;
}

/**
 * Composant wrapper pour intégrer le sélecteur d'adresse dans les formulaires
 * Affiche l'adresse sélectionnée et permet de la modifier via un modal
 * Les champs (address, city, latitude, longitude, etc.) sont automatiquement remplis depuis les données Google
 */
export const AddressSelectorField: React.FC<AddressSelectorFieldProps> = ({
    value,
    onChange,
    label = "Adresse",
    required = false,
    className = '',
    googleBaseUrl,
    maxAccuracy = 50,
    showLabel = true,
    showFormattedAddress = true,
}) => {
    const [isModalOpen, setIsModalOpen] = useState(false);

    const handleComplete = (address: AddressSelectionData) => {
        // ⚠️ Cette fonction ne fait QUE mettre à jour l'état local via onChange.
        // Aucun appel API ou sauvegarde automatique n'est effectué ici.
        // L'enregistrement doit être géré par le formulaire parent lors du submit.
        onChange(address);
        setIsModalOpen(false);
    };

    const handleEdit = () => {
        setIsModalOpen(true);
    };

    const getRequestHeaders = useCallback((): Record<string, string> => {
        const token = Cookies.get(TOKEN_KEY);
        if (!token) {
            return {};
        }

        return { Authorization: `Bearer ${token}` };
    }, []);

    return (
        <div className={`form-control ${className}`}>
            {showLabel && label && (
                <label className="label">
                    <span className="label-text font-medium">
                        {label} {required && '*'}
                    </span>
                </label>
            )}

            {value ? (
                <AddressDisplay
                    address={value}
                    onEdit={handleEdit}
                    className="mb-2"
                    showFormattedAddress={showFormattedAddress}
                />
            ) : (
                <div className="flex items-center gap-2 p-4 border border-base-300 rounded-lg bg-base-200">
                    <MapPin size={20} className="text-base-content/50" />
                    <span className="text-base-content/50 flex-1">Aucune adresse sélectionnée</span>
                    <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={handleEdit}
                    >
                        Sélectionner une adresse
                    </button>
                </div>
            )}

            {/* Champs cachés read-only envoyés au backend (toujours en string pour FormData) */}
            {value && (
                <>
                    <input type="hidden" name="latitude" value={String(value.latitude ?? '')} readOnly />
                    <input type="hidden" name="longitude" value={String(value.longitude ?? '')} readOnly />
                    <input type="hidden" name="address" value={String(value.displayAddress ?? '')} readOnly />
                    <input type="hidden" name="city" value={String(value.city ?? '')} readOnly />
                    <input type="hidden" name="googlePlaceId" value={String(value.googlePlaceId ?? '')} readOnly />
                    <input type="hidden" name="accuracy" value={String(value.accuracy ?? '')} readOnly />
                </>
            )}

            <AddressSelectorModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onComplete={handleComplete}
                googleBaseUrl={googleBaseUrl}
                getRequestHeaders={getRequestHeaders}
                maxAccuracy={maxAccuracy}
            />
        </div>
    );
};
