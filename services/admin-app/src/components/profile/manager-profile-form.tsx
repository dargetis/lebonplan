"use client";

import React, { useEffect, useState } from 'react';
import { useCustom, useCustomMutation } from '@refinedev/core';
import { AddressSelectorField } from '@/components/ui/address-selector-field';
import { type AddressSelectionData } from '@lebonplan/shared-address-selector';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { type User } from '@/models';
import { GOOGLE_PROXY_BASE_URL, LOGISTICS_SERVICE_URL, USER_KEY, USERS_SERVICE_URL } from '@/config/services';
import { axiosInstance } from '@/utils/axios-instance';
import Cookies from 'js-cookie';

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

type UsernameCheckStatus = 'idle' | 'checking' | 'available' | 'taken';

export function ManagerProfileForm() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [profileData, setProfileData] = useState({ username: '', phone: '', profilePicture: '' });
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [usernameCheckStatus, setUsernameCheckStatus] = useState<UsernameCheckStatus>('idle');
  const [isProfileDataInitialized, setIsProfileDataInitialized] = useState(false);

  const { result: profileResult, query: profileQuery } = useCustom<User>({
    url: `${USERS_SERVICE_URL}/users/profile/me`,
    method: 'get',
  });
  const { result: addressesResult, query: addressesQuery } = useCustom<Address[]>({
    url: `${LOGISTICS_SERVICE_URL}/addresses`,
    method: 'get',
  });

  const refetchAddresses = () => addressesQuery.refetch();
  const addresses = Array.isArray(addressesResult?.data) ? addressesResult.data : [];

  useEffect(() => {
    setIsProfileDataInitialized(false);
    profileQuery.refetch();
  }, []);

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
    if (!userFromCookies) return;

    try {
      const user = JSON.parse(userFromCookies) as User;
      setCurrentUser(user);
      setProfileData({
        username: user.username ?? '',
        phone: user.phone ?? '',
        profilePicture: user.profilePicture ?? '',
      });
      setIsProfileDataInitialized(true);
    } catch (error) {
      console.error('Error parsing user from cookies:', error);
    }
  }, [profileResult, isProfileDataInitialized]);

  const [isCreateAddressModalOpen, setIsCreateAddressModalOpen] = useState(false);
  const [isEditAddressModalOpen, setIsEditAddressModalOpen] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);
  const [newAddress, setNewAddress] = useState<AddressSelectionData | null>(null);
  const [editAddress, setEditAddress] = useState<AddressSelectionData | null>(null);
  const [addressLabel, setAddressLabel] = useState('');
  const [addressIsDefault, setAddressIsDefault] = useState(false);
  const [isCreatingAddress, setIsCreatingAddress] = useState(false);
  const [isUpdatingAddress, setIsUpdatingAddress] = useState(false);

  const { mutate: deleteAddressMutation } = useCustomMutation();

  const checkUsername = async (username: string) => {
    const trimmed = username?.trim();
    if (!trimmed) {
      setUsernameCheckStatus('idle');
      return;
    }
    if (
      currentUser &&
      (currentUser as { username?: string }).username?.trim().toLowerCase() === trimmed.toLowerCase()
    ) {
      setUsernameCheckStatus('available');
      return;
    }
    setUsernameCheckStatus('checking');
    try {
      const { data } = await axiosInstance.get<{ available: boolean }>(
        `${USERS_SERVICE_URL}/users/check-username`,
        { params: { username: trimmed } },
      );
      setUsernameCheckStatus(data.available ? 'available' : 'taken');
    } catch {
      setUsernameCheckStatus('idle');
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (usernameCheckStatus === 'taken') {
      alert("Ce nom d'utilisateur est déjà pris. Choisissez-en un autre.");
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
      console.error("Erreur lors de la création de l'adresse:", error);
      alert(error.response?.data?.message || error.message || "Erreur lors de la création de l'adresse");
    } finally {
      setIsCreatingAddress(false);
    }
  };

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

  const handleUpdateAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAddress || !editAddress) return;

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
      console.error("Erreur lors de la mise à jour de l'adresse:", error);
      alert(error.response?.data?.message || "Erreur lors de la mise à jour de l'adresse");
    } finally {
      setIsUpdatingAddress(false);
    }
  };

  const handleDeleteAddress = async (addressId: string) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cette adresse ?')) {
      return;
    }

    deleteAddressMutation(
      {
        url: `${LOGISTICS_SERVICE_URL}/addresses/${addressId}`,
        method: 'delete',
        values: {},
      },
      {
        onSuccess: async () => {
          await refetchAddresses();
          alert('Adresse supprimée avec succès');
        },
        onError: (error: any) => {
          console.error("Erreur lors de la suppression de l'adresse:", error);
          alert(error?.response?.data?.message || "Erreur lors de la suppression de l'adresse");
        },
      },
    );
  };

  const isLoading = profileQuery.isLoading || addressesQuery.isLoading;

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }

  return (
    <div className="flex flex-col space-y-6">
      <fieldset className="fieldset">
        <legend className="fieldset-legend">Informations de base</legend>
        <form onSubmit={handleUpdateProfile} className="space-y-4">
          {currentUser && (
            <div className="form-control w-full">
              <label className="label">
                <span className="label-text">Email</span>
              </label>
              <input type="email" className="input input-bordered w-full" value={currentUser.email || ''} disabled />
            </div>
          )}

          <div className="form-control w-full">
            <label className="label">
              <span className="label-text">Nom d'utilisateur</span>
            </label>
            <input
              type="text"
              className="input input-bordered w-full"
              value={profileData.username}
              onChange={(e) => {
                const value = e.target.value;
                setProfileData((prev) => ({ ...prev, username: value }));
                void checkUsername(value);
              }}
            />
            {usernameCheckStatus === 'checking' && (
              <label className="label">
                <span className="label-text-alt">Vérification…</span>
              </label>
            )}
            {usernameCheckStatus === 'taken' && (
              <label className="label">
                <span className="label-text-alt text-error">Nom d'utilisateur déjà pris</span>
              </label>
            )}
            {usernameCheckStatus === 'available' && profileData.username.trim() && (
              <label className="label">
                <span className="label-text-alt text-success">Nom d'utilisateur disponible</span>
              </label>
            )}
          </div>

          <div className="form-control w-full">
            <label className="label">
              <span className="label-text">Téléphone</span>
            </label>
            <input
              type="text"
              className="input input-bordered w-full"
              value={profileData.phone}
              onChange={(e) => setProfileData((prev) => ({ ...prev, phone: e.target.value }))}
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={isUpdatingProfile}>
            {isUpdatingProfile ? <span className="loading loading-spinner loading-sm" /> : 'Enregistrer'}
          </button>
        </form>
      </fieldset>

      <fieldset className="fieldset">
        <legend className="fieldset-legend">Mes adresses</legend>
        <div className="flex justify-end">
          <button type="button" className="btn btn-primary btn-sm gap-2" onClick={() => setIsCreateAddressModalOpen(true)}>
            <Plus size={16} />
            Ajouter une adresse
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {addresses.map((address) => (
            <div key={address.id} className="card border border-base-300 bg-base-100 shadow-sm">
              <div className="card-body gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-base-content">{address.label || 'Adresse'}</h3>
                    {address.isDefault && <span className="badge badge-primary badge-sm mt-2">Par défaut</span>}
                  </div>
                  <div className="flex gap-2">
                    <button type="button" className="btn btn-ghost btn-sm btn-square" onClick={() => openEditAddressModal(address)}>
                      <Pencil size={16} />
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm btn-square text-error" onClick={() => handleDeleteAddress(address.id)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-base-content/80">{address.displayAddress}</p>
                <p className="text-xs text-base-content/60">{address.city}</p>
              </div>
            </div>
          ))}
        </div>
      </fieldset>

      {isCreateAddressModalOpen && (
        <dialog open className="modal">
          <div className="modal-box max-w-2xl">
            <h3 className="font-semibold text-lg mb-4">Ajouter une adresse</h3>
            <form onSubmit={handleCreateAddress} className="space-y-4">
              <AddressSelectorField
                value={newAddress}
                onChange={setNewAddress}
                label="Adresse"
                required
                googleBaseUrl={GOOGLE_PROXY_BASE_URL}
              />
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Libellé</span>
                </label>
                <input className="input input-bordered w-full" value={addressLabel} onChange={(e) => setAddressLabel(e.target.value)} />
              </div>
              <label className="label cursor-pointer justify-start gap-3">
                <input type="checkbox" className="checkbox checkbox-primary" checked={addressIsDefault} onChange={(e) => setAddressIsDefault(e.target.checked)} />
                <span className="label-text">Adresse par défaut</span>
              </label>
              <div className="modal-action">
                <button type="button" className="btn btn-ghost" onClick={() => setIsCreateAddressModalOpen(false)}>
                  Annuler
                </button>
                <button type="submit" className="btn btn-primary" disabled={isCreatingAddress}>
                  {isCreatingAddress ? <span className="loading loading-spinner loading-sm" /> : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        </dialog>
      )}

      {isEditAddressModalOpen && editAddress && (
        <dialog open className="modal">
          <div className="modal-box max-w-2xl">
            <h3 className="font-semibold text-lg mb-4">Modifier une adresse</h3>
            <form onSubmit={handleUpdateAddress} className="space-y-4">
              <AddressSelectorField
                value={editAddress}
                onChange={setEditAddress}
                label="Adresse"
                required
                googleBaseUrl={GOOGLE_PROXY_BASE_URL}
              />
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Libellé</span>
                </label>
                <input className="input input-bordered w-full" value={addressLabel} onChange={(e) => setAddressLabel(e.target.value)} />
              </div>
              <label className="label cursor-pointer justify-start gap-3">
                <input type="checkbox" className="checkbox checkbox-primary" checked={addressIsDefault} onChange={(e) => setAddressIsDefault(e.target.checked)} />
                <span className="label-text">Adresse par défaut</span>
              </label>
              <div className="modal-action">
                <button type="button" className="btn btn-ghost" onClick={() => setIsEditAddressModalOpen(false)}>
                  Annuler
                </button>
                <button type="submit" className="btn btn-primary" disabled={isUpdatingAddress}>
                  {isUpdatingAddress ? <span className="loading loading-spinner loading-sm" /> : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </dialog>
      )}
    </div>
  );
}
