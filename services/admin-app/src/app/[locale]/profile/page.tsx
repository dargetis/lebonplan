"use client";

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useCustom, useCustomMutation } from '@refinedev/core';
import { translations } from '@/utils/i18n';
import { MainLayout } from '@/components/layout/main-layout';
import { AddressSelectorField } from '@/components/ui/address-selector-field';
import { AddressSelectionData } from '@lebonplan/shared-address-selector';
import { Plus, Pencil, Trash2, Save, X } from 'lucide-react';
import { User } from '@/models';
import { USERS_SERVICE_URL, LOGISTICS_SERVICE_URL, GOOGLE_PROXY_BASE_URL } from '@/config/services';
import { axiosInstance } from '@/utils/axios-instance';
import Cookies from 'js-cookie';
import { USER_KEY } from '@/config/services';

interface Address {
    id: string;
    label: string;
    displayAddress: string;
    formattedAddress: string;
    city: string;
    district?: string;
    country: string;
    isDefault: boolean;
    latitude: string;
    longitude: string;
    googlePlaceId: string;
    createdAt: string;
    updatedAt: string;
}

const ProfilePage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    // Récupérer l'utilisateur depuis les cookies
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [profileData, setProfileData] = useState({
        username: '',
        phone: '',
        profilePicture: '',
    });
    const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
    type UsernameCheckStatus = 'idle' | 'checking' | 'available' | 'taken';
    const [usernameCheckStatus, setUsernameCheckStatus] = useState<UsernameCheckStatus>('idle');

    // Récupérer le profil depuis l'API
    const { result: profileResult, query: profileQuery } = useCustom<User>({
        url: `${USERS_SERVICE_URL}/users/profile/me`,
        method: 'get',
    });

    // Récupérer les adresses
    const { result: addressesResult, query: addressesQuery } = useCustom<Address[]>({
        url: `${LOGISTICS_SERVICE_URL}/addresses`,
        method: 'get',
    });

    const refetchAddresses = () => addressesQuery.refetch();

    const addresses = Array.isArray(addressesResult?.data) ? addressesResult.data : [];

    // État pour suivre si les données ont été initialisées
    const [isProfileDataInitialized, setIsProfileDataInitialized] = useState(false);

    // Au montage (ex. navigation depuis une autre page), refetch pour avoir des données fraîches
    useEffect(() => {
        setIsProfileDataInitialized(false);
        profileQuery.refetch();
    }, []);

    // Initialiser les données du profil une seule fois (sinon on écrase la saisie à chaque re-render)
    useEffect(() => {
        if (profileResult?.data && !isProfileDataInitialized) {
            const user = profileResult.data as User;
            setCurrentUser(user);
            setProfileData({
                username: user.username ?? '',
                phone: user.phone ?? '',
                profilePicture: user.profilePicture ?? '',
            });
            setIsProfileDataInitialized(true);
            return;
        }

        if (isProfileDataInitialized) return;

        const userFromCookies = Cookies.get(USER_KEY);
        if (userFromCookies) {
            try {
                const user = JSON.parse(userFromCookies) as User;
                setCurrentUser(user);
                setProfileData({
                    username: user.username ?? '',
                    phone: user.phone ?? '',
                    profilePicture: user.profilePicture ?? '',
                });
                setIsProfileDataInitialized(true);
            } catch (e) {
                console.error('Error parsing user from cookies:', e);
            }
        }
    }, [profileResult, isProfileDataInitialized]);

    // États pour la gestion des adresses
    const [isCreateAddressModalOpen, setIsCreateAddressModalOpen] = useState(false);
    const [isEditAddressModalOpen, setIsEditAddressModalOpen] = useState(false);
    const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);
    const [newAddress, setNewAddress] = useState<AddressSelectionData | null>(null);
    const [editAddress, setEditAddress] = useState<AddressSelectionData | null>(null);
    const [addressLabel, setAddressLabel] = useState('');
    const [addressIsDefault, setAddressIsDefault] = useState(false);
    const [isCreatingAddress, setIsCreatingAddress] = useState(false);
    const [isUpdatingAddress, setIsUpdatingAddress] = useState(false);

    // Mutations
    const { mutate: deleteAddressMutation } = useCustomMutation();

    // Vérifier la disponibilité du nom d'utilisateur (après saisie)
    const checkUsername = async (username: string) => {
        const trimmed = username?.trim();
        if (!trimmed) {
            setUsernameCheckStatus('idle');
            return;
        }
        if (currentUser && (currentUser as { username?: string }).username?.trim().toLowerCase() === trimmed.toLowerCase()) {
            setUsernameCheckStatus('available');
            return;
        }
        setUsernameCheckStatus('checking');
        try {
            const { data } = await axiosInstance.get<{ available: boolean }>(
                `${USERS_SERVICE_URL}/users/check-username`,
                { params: { username: trimmed } }
            );
            setUsernameCheckStatus(data.available ? 'available' : 'taken');
        } catch {
            setUsernameCheckStatus('idle');
        }
    };

    // Mettre à jour le profil (téléphone et nom d'utilisateur éditables)
    const handleUpdateProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        if (usernameCheckStatus === 'taken') {
            alert('Ce nom d\'utilisateur est déjà pris. Choisissez-en un autre.');
            return;
        }
        setIsUpdatingProfile(true);

        try {
            const { data: updatedUser } = await axiosInstance.put<User>(`${USERS_SERVICE_URL}/users`, {
                username: profileData.username?.trim() || undefined,
                phone: profileData.phone?.trim() || undefined,
            });

            setCurrentUser(updatedUser);
            setProfileData({
                username: updatedUser.username ?? '',
                phone: updatedUser.phone ?? '',
                profilePicture: updatedUser.profilePicture ?? '',
            });
            Cookies.set(USER_KEY, JSON.stringify(updatedUser));
            setUsernameCheckStatus('idle');
            profileQuery.refetch();
            alert('Profil mis à jour avec succès');
        } catch (error: any) {
            console.error('Erreur lors de la mise à jour du profil:', error);
            alert(error.response?.data?.message || 'Erreur lors de la mise à jour du profil');
        } finally {
            setIsUpdatingProfile(false);
        }
    };

    // Créer une adresse
    const handleCreateAddress = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newAddress) {
            alert('Veuillez sélectionner une adresse');
            return;
        }

        setIsCreatingAddress(true);

        try {
            const response = await axiosInstance.post(`${LOGISTICS_SERVICE_URL}/addresses`, {
                placeId: newAddress.googlePlaceId,
                latitude: newAddress.latitude,
                longitude: newAddress.longitude,
                accuracy: newAddress.accuracy || 50,
                displayAddress: newAddress.displayAddress,
                isCustomDisplayAddress: newAddress.isCustomDisplayAddress || false,
                label: addressLabel || undefined,
                isDefault: addressIsDefault,
            });

            // Vérifier que la réponse contient des données
            if (!response.data) {
                throw new Error('Réponse vide du serveur');
            }

            await refetchAddresses();
            setIsCreateAddressModalOpen(false);
            setNewAddress(null);
            setAddressLabel('');
            setAddressIsDefault(false);
            alert('Adresse créée avec succès');
        } catch (error: any) {
            console.error('Erreur lors de la création de l\'adresse:', error);
            alert(error.response?.data?.message || error.message || 'Erreur lors de la création de l\'adresse');
        } finally {
            setIsCreatingAddress(false);
        }
    };

    // Ouvrir le modal d'édition d'adresse
    const openEditAddressModal = (address: Address) => {
        setSelectedAddress(address);
        setEditAddress({
            type: 'google_place',
            googlePlaceId: address.googlePlaceId,
            latitude: Number(address.latitude),
            longitude: Number(address.longitude),
            accuracy: 50,
            formattedAddress: address.formattedAddress,
            displayAddress: address.displayAddress,
            isCustomDisplayAddress: true,
            city: address.city,
        });
        setAddressLabel(address.label);
        setAddressIsDefault(address.isDefault);
        setIsEditAddressModalOpen(true);
    };

    // Mettre à jour une adresse
    const handleUpdateAddress = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedAddress || !editAddress) {
            return;
        }

        setIsUpdatingAddress(true);

        try {
            await axiosInstance.patch(`${LOGISTICS_SERVICE_URL}/addresses/${selectedAddress.id}`, {
                displayAddress: editAddress.displayAddress,
                isCustomDisplayAddress: editAddress.isCustomDisplayAddress || false,
                label: addressLabel,
                isDefault: addressIsDefault,
            });

            await refetchAddresses();
            setIsEditAddressModalOpen(false);
            setSelectedAddress(null);
            setEditAddress(null);
            setAddressLabel('');
            setAddressIsDefault(false);
            alert('Adresse mise à jour avec succès');
        } catch (error: any) {
            console.error('Erreur lors de la mise à jour de l\'adresse:', error);
            alert(error.response?.data?.message || 'Erreur lors de la mise à jour de l\'adresse');
        } finally {
            setIsUpdatingAddress(false);
        }
    };

    // Supprimer une adresse
    const handleDeleteAddress = async (addressId: string) => {
        if (!window.confirm('Êtes-vous sûr de vouloir supprimer cette adresse ?')) {
            return;
        }

        try {
            const response = await axiosInstance.delete(`${LOGISTICS_SERVICE_URL}/addresses/${addressId}`);

            // Vérifier que la suppression a réussi
            if (response.status === 200 || response.status === 204) {
                // Rafraîchir la liste des adresses
                refetchAddresses();
                alert('Adresse supprimée avec succès');
            } else {
                throw new Error('Réponse inattendue du serveur');
            }
        } catch (error: any) {
            console.error('Erreur lors de la suppression de l\'adresse:', error);
            // Si c'est une erreur 401, ne pas afficher d'alerte car la redirection va se faire
            if (error.is401Error) {
                return;
            }
            alert(error.response?.data?.message || error.message || 'Erreur lors de la suppression de l\'adresse');
        }
    };

    const isLoading = profileQuery.isLoading || addressesQuery.isLoading;

    return (
        <MainLayout translations={t}>
            <div className="flex flex-col space-y-6">
                <h1 className="text-2xl font-bold">Mon Profil</h1>

                {isLoading ? (
                    <div className="flex justify-center items-center h-64">
                        <span className="loading loading-spinner loading-lg"></span>
                    </div>
                ) : (
                    <>
                        {/* Section Informations de base */}
                        <fieldset className="fieldset">
                            <legend className="fieldset-legend">Informations de base</legend>
                            <form onSubmit={handleUpdateProfile} className="space-y-4">
                                {currentUser && (
                                    <div className="form-control w-full">
                                        <label className="label">
                                            <span className="label-text">Email</span>
                                        </label>
                                        <input
                                            type="email"
                                            className="input input-bordered w-full"
                                            value={currentUser.email || ''}
                                            disabled
                                        />
                                        <label className="label">
                                            <span className="label-text-alt">L'email ne peut pas être modifié</span>
                                        </label>
                                    </div>
                                )}

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="form-control w-full">
                                        <label className="label">
                                            <span className="label-text">Nom d'utilisateur *</span>
                                        </label>
                                        <input
                                            type="text"
                                            className="input input-bordered w-full"
                                            value={profileData.username}
                                            onChange={(e) => {
                                                setProfileData({ ...profileData, username: e.target.value });
                                                setUsernameCheckStatus('idle');
                                            }}
                                            onBlur={() => checkUsername(profileData.username)}
                                            required
                                            readOnly={false}
                                            aria-describedby="username-check-message"
                                        />
                                        <p id="username-check-message" className="label-text-alt mt-1 text-base-content/70">
                                            {usernameCheckStatus === 'checking' && 'Vérification...'}
                                            {usernameCheckStatus === 'available' && (
                                                <span className="text-success">Nom d&apos;utilisateur disponible</span>
                                            )}
                                            {usernameCheckStatus === 'taken' && (
                                                <span className="text-error">Ce nom d&apos;utilisateur est déjà pris</span>
                                            )}
                                        </p>
                                    </div>

                                    <div className="form-control w-full">
                                        <label className="label">
                                            <span className="label-text">Téléphone</span>
                                        </label>
                                        <input
                                            type="tel"
                                            className="input input-bordered w-full"
                                            value={profileData.phone}
                                            onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                                            placeholder="+237 6XX XXX XXX"
                                            readOnly={false}
                                        />
                                    </div>
                                </div>

                                <div className="flex justify-end gap-2 pt-4">
                                    <button
                                        type="submit"
                                        className="btn btn-primary"
                                        disabled={isUpdatingProfile || usernameCheckStatus === 'taken'}
                                    >
                                        {isUpdatingProfile ? (
                                            <>
                                                <span className="loading loading-spinner"></span>
                                                Mise à jour...
                                            </>
                                        ) : (
                                            <>
                                                <Save size={18} />
                                                Enregistrer les modifications
                                            </>
                                        )}
                                    </button>
                                </div>
                                <div className="border-t border-base-300 mt-4" aria-hidden="true" />
                            </form>
                        </fieldset>

                        {/* Section Adresses */}
                        <fieldset className="fieldset">
                            <div className="flex items-center justify-between mb-4">
                                <legend className="fieldset-legend">Mes adresses</legend>
                                <button
                                    className="btn btn-primary btn-sm"
                                    onClick={() => setIsCreateAddressModalOpen(true)}
                                >
                                    <Plus size={18} />
                                    Ajouter une adresse
                                </button>
                            </div>

                            {addresses.length === 0 ? (
                                <div className="alert alert-info">
                                    <span>Aucune adresse enregistrée</span>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {addresses.map((address) => (
                                        <div key={address.id} className="card bg-base-200">
                                            <div className="card-body p-4">
                                                <div className="flex items-start justify-between">
                                                    <div className="flex-1">
                                                        <div className="flex items-center gap-2 mb-2">
                                                            <h3 className="font-semibold">{address.label}</h3>
                                                            {address.isDefault && (
                                                                <span className="badge badge-primary badge-sm">Par défaut</span>
                                                            )}
                                                        </div>
                                                        <p className="text-sm text-base-content/70">{address.displayAddress}</p>
                                                        {(address.city !== 'Unknown' || address.country !== 'Unknown') && (
                                                            <p className="text-xs text-base-content/50 mt-1">
                                                                {address.city !== 'Unknown' ? address.city : ''}
                                                                {address.district ? (address.city !== 'Unknown' ? ', ' : '') + address.district : ''}
                                                                {address.city !== 'Unknown' || address.district ? ' - ' : ''}
                                                                {address.country !== 'Unknown' ? address.country : ''}
                                                            </p>
                                                        )}
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <button
                                                            className="btn btn-sm btn-ghost"
                                                            onClick={() => openEditAddressModal(address)}
                                                            title="Modifier"
                                                        >
                                                            <Pencil size={16} />
                                                        </button>
                                                        <button
                                                            className="btn btn-sm btn-ghost text-error"
                                                            onClick={() => handleDeleteAddress(address.id)}
                                                            title="Supprimer"
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </fieldset>
                    </>
                )}

                {/* Modal de création d'adresse */}
                <dialog id="create_address_modal" className={`modal ${isCreateAddressModalOpen ? 'modal-open' : ''}`} style={{ zIndex: 50 }}>
                    <div className="modal-box flex flex-col max-h-[90vh] p-0 max-w-4xl w-full">
                        <div className="flex-none flex items-center justify-between gap-2 px-6 pt-6 pb-4 border-b border-base-300">
                            <h3 className="font-bold text-lg">Ajouter une adresse</h3>
                            <form method="dialog">
                                <button
                                    type="button"
                                    className="btn btn-sm btn-circle btn-ghost"
                                    onClick={() => {
                                        setIsCreateAddressModalOpen(false);
                                        setNewAddress(null);
                                        setAddressLabel('');
                                        setAddressIsDefault(false);
                                    }}
                                >
                                    <X size={18} />
                                </button>
                            </form>
                        </div>
                        <form onSubmit={handleCreateAddress} className="contents">
                            <div className="flex-1 min-h-0 overflow-y-auto scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200 px-6 py-4 space-y-4">
                            <AddressSelectorField
                                value={newAddress}
                                onChange={setNewAddress}
                                label="Adresse"
                                required
                                googleBaseUrl={GOOGLE_PROXY_BASE_URL}
                                showLabel={true}
                            />

                            {newAddress && (
                                <>
                                    <div className="form-control w-full">
                                        <label className="label">
                                            <span className="label-text">Libellé</span>
                                        </label>
                                        <input
                                            type="text"
                                            className="input input-bordered w-full"
                                            value={addressLabel}
                                            onChange={(e) => setAddressLabel(e.target.value)}
                                            placeholder="Ex: Maison, Bureau, Adresse par défaut"
                                        />
                                        <label className="label">
                                            <span className="label-text-alt">Libellé pour identifier cette adresse</span>
                                        </label>
                                    </div>

                                    <div className="form-control">
                                        <label className="label cursor-pointer justify-start gap-4">
                                            <input
                                                type="checkbox"
                                                className="checkbox checkbox-primary"
                                                checked={addressIsDefault}
                                                onChange={(e) => setAddressIsDefault(e.target.checked)}
                                            />
                                            <span className="label-text">Définir comme adresse par défaut</span>
                                        </label>
                                    </div>
                                </>
                            )}
                            </div>

                            <div className="flex-none border-t border-base-300 px-6 py-4">
                                <div className="modal-action">
                                    <button
                                        type="button"
                                        className="btn btn-ghost"
                                        onClick={() => {
                                            setIsCreateAddressModalOpen(false);
                                            setNewAddress(null);
                                            setAddressLabel('');
                                            setAddressIsDefault(false);
                                        }}
                                    >
                                        Annuler
                                    </button>
                                    <button
                                        type="submit"
                                        className="btn btn-primary"
                                        disabled={!newAddress || isCreatingAddress}
                                    >
                                        {isCreatingAddress ? (
                                            <>
                                                <span className="loading loading-spinner"></span>
                                                Création...
                                            </>
                                        ) : (
                                            <>
                                                <Plus size={18} />
                                                Créer l'adresse
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </form>
                    </div>
                    <form method="dialog" className="modal-backdrop">
                        <button
                            onClick={() => {
                                setIsCreateAddressModalOpen(false);
                                setNewAddress(null);
                                setAddressLabel('');
                                setAddressIsDefault(false);
                            }}
                        >
                            close
                        </button>
                    </form>
                </dialog>

                {/* Modal d'édition d'adresse */}
                <dialog id="edit_address_modal" className={`modal ${isEditAddressModalOpen ? 'modal-open' : ''}`} style={{ zIndex: 50 }}>
                    <div className="modal-box flex flex-col max-h-[90vh] p-0 max-w-4xl w-full">
                        <div className="flex-none flex items-center justify-between gap-2 px-6 pt-6 pb-4 border-b border-base-300">
                            <h3 className="font-bold text-lg">Modifier l'adresse</h3>
                            <form method="dialog">
                                <button
                                    type="button"
                                    className="btn btn-sm btn-circle btn-ghost"
                                    onClick={() => {
                                        setIsEditAddressModalOpen(false);
                                        setSelectedAddress(null);
                                        setEditAddress(null);
                                        setAddressLabel('');
                                        setAddressIsDefault(false);
                                    }}
                                >
                                    <X size={18} />
                                </button>
                            </form>
                        </div>
                        {selectedAddress && editAddress && (
                            <form onSubmit={handleUpdateAddress} className="contents">
                                <div className="flex-1 min-h-0 overflow-y-auto scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200 px-6 py-4 space-y-4">
                                <AddressSelectorField
                                    value={editAddress}
                                    onChange={setEditAddress}
                                    label="Adresse"
                                    required
                                    googleBaseUrl={GOOGLE_PROXY_BASE_URL}
                                    showLabel={true}
                                />

                                <div className="form-control w-full">
                                    <label className="label">
                                        <span className="label-text">Libellé</span>
                                    </label>
                                    <input
                                        type="text"
                                        className="input input-bordered w-full"
                                        value={addressLabel}
                                        onChange={(e) => setAddressLabel(e.target.value)}
                                        placeholder="Ex: Maison, Bureau, Adresse par défaut"
                                    />
                                </div>

                                <div className="form-control">
                                    <label className="label cursor-pointer justify-start gap-4">
                                        <input
                                            type="checkbox"
                                            className="checkbox checkbox-primary"
                                            checked={addressIsDefault}
                                            onChange={(e) => setAddressIsDefault(e.target.checked)}
                                        />
                                        <span className="label-text">Définir comme adresse par défaut</span>
                                    </label>
                                </div>
                                </div>

                                <div className="flex-none border-t border-base-300 px-6 py-4">
                                    <div className="modal-action">
                                        <button
                                            type="button"
                                            className="btn btn-ghost"
                                            onClick={() => {
                                                setIsEditAddressModalOpen(false);
                                                setSelectedAddress(null);
                                                setEditAddress(null);
                                                setAddressLabel('');
                                                setAddressIsDefault(false);
                                            }}
                                        >
                                            Annuler
                                        </button>
                                        <button
                                            type="submit"
                                            className="btn btn-primary"
                                            disabled={isUpdatingAddress}
                                        >
                                            {isUpdatingAddress ? (
                                                <>
                                                    <span className="loading loading-spinner"></span>
                                                    Mise à jour...
                                                </>
                                            ) : (
                                                <>
                                                    <Save size={18} />
                                                    Enregistrer
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </form>
                        )}
                    </div>
                    <form method="dialog" className="modal-backdrop">
                        <button
                            onClick={() => {
                                setIsEditAddressModalOpen(false);
                                setSelectedAddress(null);
                                setEditAddress(null);
                                setAddressLabel('');
                                setAddressIsDefault(false);
                            }}
                        >
                            close
                        </button>
                    </form>
                </dialog>
            </div>
        </MainLayout>
    );
};

export default ProfilePage;

