"use client";

import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import { useCustom, useCustomMutation } from '@refinedev/core';
import { translations } from '@/utils/i18n';
import { MainLayout } from '@/components/layout/main-layout';
import { Building2, Save } from 'lucide-react';
import { LOGISTICS_SERVICE_URL, GOOGLE_PROXY_BASE_URL } from '@/config/services';
import { Agency } from '@/models';
import { AddressSelectorField } from '@/components/ui/address-selector-field';
import { AddressSelectionData } from '@lebonplan/shared-address-selector';

const MyAgencyProfilePage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    // ✅ Utiliser useCustom pour GET /agencies/me
    const { result: agencyResult, query: agencyQuery } = useCustom<Agency>({
        url: `${LOGISTICS_SERVICE_URL}/agencies/me`,
        method: "get",
    });

    // Vérifier que l'agence existe vraiment (pas juste une erreur 404)
    const isError = agencyQuery.isError;
    const agency = !isError && agencyResult.data ? (agencyResult.data as Agency) : undefined;
    const hasAgency = !!agency && !isError;
    const isLoading = agencyQuery.isLoading;
    const refetch = agencyQuery.refetch;

    // Debug: Afficher la structure de la réponse
    React.useEffect(() => {
        if (agencyResult) {
            console.log('Agency result:', agencyResult);
            console.log('Agency result.data:', agencyResult.data);
            console.log('Agency:', agency);
            console.log('hasAgency:', hasAgency);
            console.log('Agency address:', agency?.address);
            console.log('Agency city:', agency?.city);
        }
    }, [agencyResult, agency, hasAgency]);

    // ✅ Utiliser useCustomMutation pour les mutations custom
    const { mutate: updateAgency, mutation: updateMutation } = useCustomMutation();
    const { mutate: registerAgency, mutation: registerMutation } = useCustomMutation();

    const isUpdating = updateMutation.isPending;
    const isRegistering = registerMutation.isPending;

    // État pour l'adresse sélectionnée
    // ⚠️ IMPORTANT: La modification de l'adresse ne déclenche AUCUNE sauvegarde automatique.
    // L'enregistrement ne se fait QUE lors du clic sur le bouton "Enregistrer" (handleSubmit).
    const [selectedAddress, setSelectedAddress] = useState<AddressSelectionData | null>(null);
    const initializedAgencyIdRef = useRef<string | null>(null);

    // Initialiser l'adresse depuis l'agence existante
    useEffect(() => {
        // Ne rien faire si on est encore en train de charger
        if (isLoading) {
            return;
        }

        console.log('useEffect address init:', {
            isLoading,
            hasAgency,
            agencyId: agency?.id,
            agencyAddress: agency?.address,
            agencyCity: agency?.city,
            initializedAgencyId: initializedAgencyIdRef.current,
            currentSelectedAddress: selectedAddress?.displayAddress,
        });

        if (agency && agency.address) {
            // Extraire la ville depuis l'adresse si elle n'est pas fournie
            let city = agency.city || '';
            if (!city && agency.address) {
                // Essayer d'extraire la ville depuis l'adresse (dernier élément après la dernière virgule)
                const parts = agency.address.split(',').map(p => p.trim());
                if (parts.length > 1) {
                    city = parts[parts.length - 1];
                }
            }

            // Créer l'objet AddressSelectionData depuis les données de l'agence
            const addressData: AddressSelectionData = {
                type: 'google_place',
                googlePlaceId: (agency as any).googlePlaceId || '',
                latitude: (agency as any).latitude ? Number((agency as any).latitude) : 0,
                longitude: (agency as any).longitude ? Number((agency as any).longitude) : 0,
                accuracy: 50,
                formattedAddress: agency.address,
                displayAddress: agency.address,
                isCustomDisplayAddress: true,
                city: city,
            };

            // Toujours mettre à jour si c'est une nouvelle agence
            const isNewAgency = initializedAgencyIdRef.current !== agency.id;

            // Vérifier si l'adresse a réellement changé (comparaison stricte)
            const addressChanged = initializedAgencyIdRef.current === agency.id &&
                (selectedAddress?.displayAddress !== agency.address ||
                    selectedAddress?.city !== city ||
                    selectedAddress?.formattedAddress !== agency.address);

            if (isNewAgency || addressChanged || !selectedAddress) {
                console.log('Updating address data:', { isNewAgency, addressChanged, addressData });
                setSelectedAddress(addressData);
                initializedAgencyIdRef.current = agency.id;
            }
        } else if (!isLoading && !agency) {
            // Si on a fini de charger et qu'il n'y a pas d'agence, réinitialiser
            console.log('No agency after loading, resetting address');
            setSelectedAddress(null);
            initializedAgencyIdRef.current = null;
        }
    }, [isLoading, agency?.id, agency?.address, agency?.city]);

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        const formData = new FormData(e.currentTarget);

        // Utiliser l'adresse sélectionnée si disponible, sinon les champs du formulaire
        const address = selectedAddress?.displayAddress || (formData.get('address') as string);
        const city = selectedAddress?.city || (formData.get('city') as string);

        const agencyData = {
            name: formData.get('name') as string,
            description: formData.get('description') as string || undefined,
            phoneNumber: formData.get('phoneNumber') as string,
            email: formData.get('email') as string,
            address: address,
            city: city,
            licenseNumber: formData.get('licenseNumber') as string || undefined,
        };

        if (hasAgency) {
            // ✅ Mise à jour via PUT /agencies/me/update
            updateAgency(
                {
                    url: `${LOGISTICS_SERVICE_URL}/agencies/me/update`,
                    method: "put",
                    values: agencyData,
                },
                {
                    onSuccess: async () => {
                        alert('Agence mise à jour avec succès');
                        // Réinitialiser la référence pour forcer la mise à jour de l'adresse
                        initializedAgencyIdRef.current = null;
                        await refetch();
                    },
                    onError: (error) => {
                        console.error('Failed to update agency:', error);
                        alert('Erreur lors de la mise à jour de l\'agence');
                    },
                }
            );
        } else {
            // ✅ Création via POST /agencies/register
            registerAgency(
                {
                    url: `${LOGISTICS_SERVICE_URL}/agencies/register`,
                    method: "post",
                    values: agencyData,
                },
                {
                    onSuccess: () => {
                        alert('Agence créée avec succès');
                        refetch();
                    },
                    onError: (error) => {
                        console.error('Failed to create agency:', error);
                        alert('Erreur lors de la création de l\'agence');
                    },
                }
            );
        }
    };

    if (isLoading) {
        return (
            <MainLayout translations={t}>
                <div className="flex justify-center items-center h-64">
                    <span className="loading loading-spinner loading-lg"></span>
                </div>
            </MainLayout>
        );
    }

    const isSaving = isUpdating || isRegistering;

    return (
        <MainLayout translations={t}>
            <div className="flex flex-col space-y-6">
                <div className="flex items-center gap-3">
                    <Building2 size={32} className="text-primary" />
                    <h1 className="text-2xl font-bold">{t.myAgency.profileTitle}</h1>
                </div>

                {!hasAgency && (
                    <div className="alert alert-info">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" className="stroke-current shrink-0 w-6 h-6">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                        <span>{t.myAgency.noAgency}</span>
                    </div>
                )}

                <div className="card bg-base-100 shadow-xl">
                    <div className="card-body">
                        <form onSubmit={handleSubmit} className="space-y-6">
                            {/* Informations générales */}
                            <fieldset className="border border-base-300 rounded-lg p-4">
                                <legend className="text-lg font-semibold px-2">Informations générales</legend>

                                <div className="space-y-4 mt-4">
                                    <div className="form-control">
                                        <label className="label">
                                            <span className="label-text font-medium">{t.agencies.name} *</span>
                                        </label>
                                        <input
                                            type="text"
                                            name="name"
                                            className="input input-bordered w-full"
                                            defaultValue={agency?.name || ''}
                                            placeholder="FINEX Transport"
                                            required
                                        />
                                    </div>

                                    <div className="form-control">
                                        <label className="label">
                                            <span className="label-text font-medium">{t.agencies.description}</span>
                                        </label>
                                        <textarea
                                            name="description"
                                            className="textarea textarea-bordered w-full"
                                            defaultValue={agency?.description || ''}
                                            placeholder="Description de l'agence"
                                            rows={3}
                                        />
                                    </div>

                                    <div className="form-control">
                                        <label className="label">
                                            <span className="label-text font-medium">{t.agencies.licenseNumber}</span>
                                        </label>
                                        <input
                                            type="text"
                                            name="licenseNumber"
                                            className="input input-bordered w-full"
                                            defaultValue={agency?.licenseNumber || ''}
                                            placeholder="TL-2024-0042"
                                        />
                                    </div>
                                </div>
                            </fieldset>

                            {/* Coordonnées */}
                            <fieldset className="border border-base-300 rounded-lg p-4">
                                <legend className="text-lg font-semibold px-2">Coordonnées</legend>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                                    <div className="form-control">
                                        <label className="label">
                                            <span className="label-text font-medium">{t.agencies.email} *</span>
                                        </label>
                                        <input
                                            type="email"
                                            name="email"
                                            className="input input-bordered w-full"
                                            defaultValue={agency?.email || ''}
                                            placeholder="contact@finex.cm"
                                            required
                                        />
                                    </div>

                                    <div className="form-control">
                                        <label className="label">
                                            <span className="label-text font-medium">{t.agencies.phoneNumber} *</span>
                                        </label>
                                        <input
                                            type="text"
                                            name="phoneNumber"
                                            className="input input-bordered w-full"
                                            defaultValue={agency?.phoneNumber || ''}
                                            placeholder="+237 6XXXXXXXX"
                                            required
                                        />
                                    </div>
                                </div>
                            </fieldset>

                            {/* Adresse */}
                            <fieldset className="border border-base-300 rounded-lg p-4">
                                <legend className="text-lg font-semibold px-2">Adresse</legend>

                                <div className="space-y-4 mt-4">
                                    {/* 
                                        ⚠️ La sélection/modification de l'adresse ne fait QUE mettre à jour l'état local (selectedAddress).
                                        Aucun appel API n'est effectué. L'enregistrement se fait uniquement via le bouton "Enregistrer" en bas.
                                    */}
                                    <AddressSelectorField
                                        value={selectedAddress}
                                        onChange={setSelectedAddress}
                                        label={t.agencies.address}
                                        required={true}
                                        googleBaseUrl={GOOGLE_PROXY_BASE_URL}
                                        showLabel={false}
                                    />
                                </div>
                            </fieldset>

                            <div className="flex justify-end pt-4">
                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                    disabled={isSaving}
                                >
                                    {isSaving ? (
                                        <span className="loading loading-spinner"></span>
                                    ) : (
                                        <>
                                            <Save size={18} />
                                            {t.common.save}
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>

                <div className="card bg-base-100 shadow-xl">
                    <div className="card-body">
                        <h2 className="card-title">Informations</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <p className="text-sm text-gray-500">{t.agencies.status}</p>
                                <p className="font-semibold">
                                    {hasAgency && agency ? (
                                        <span className={`badge ${agency.isActive ? 'badge-success' : 'badge-error'}`}>
                                            {agency.isActive ? t.agencies.active : t.agencies.inactive}
                                        </span>
                                    ) : (
                                        <span className="badge badge-warning">Non créée</span>
                                    )}
                                </p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">{t.agencies.createdAt}</p>
                                <p className="font-semibold">
                                    {hasAgency && agency ? new Date(agency.createdAt).toLocaleDateString() : '---'}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </MainLayout>
    );
};

export default MyAgencyProfilePage;
