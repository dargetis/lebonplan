// Version à copier
// src/app/[locale]/announcements/page.tsx
"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { CrudFilters, useList, useCustom, useDelete, useCustomMutation } from '@refinedev/core';
import { translations } from '@/utils/i18n';
import { MainLayout } from '@/components/layout/main-layout';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { SearchBar } from '@/components/ui/search-bar';
import { AnnouncementFilters, AnnouncementFilters as FiltersType } from '@/components/ui/announcement-filters';
import { Pagination } from '@/components/ui/pagination';
import { Pencil, Trash2, Eye, MoreVertical, Ban, AlertTriangle, Plus, FolderPlus, X } from 'lucide-react';
import Image from 'next/image';
import { Announcement, User } from '@/models';
import { ANNOUNCEMENTS_SERVICE_URL, LOGISTICS_SERVICE_URL, GOOGLE_PROXY_BASE_URL } from '@/config/services';
import { ResourceSearchSelect } from '@/components/ui/resource-search-select';
import { AddressSelectorField } from '@/components/ui/address-selector-field';
import { AddressSelectionData } from '@lebonplan/shared-address-selector';
import { RichTextEditor } from '@/components/ui/rich-text-editor';
import { QuantityWithUnitInput, type QuantityWithUnitConfig } from '@/components/ui/quantity-with-unit-input';
import { axiosInstance } from '@/utils/axios-instance';
import { getCurrencyDisplayLabel } from '@/utils/currency-display';

// Composant pour le formulaire de création/édition d'annonce
interface CreateAnnouncementFormProps {
    onSuccess: () => void;
    onCancel: () => void;
    announcement?: any; // Si présent, c'est une édition
}

const MASS_KG_CONFIG: QuantityWithUnitConfig = {
    returnUnit: 'kg',
    units: [
        { id: 't', shortLabel: 't', longLabel: 'tonne(s)', factorToBase: 1000 },
        { id: 'kg', shortLabel: 'kg', longLabel: 'kilogramme(s)', factorToBase: 1 },
        { id: 'g', shortLabel: 'g', longLabel: 'gramme(s)', factorToBase: 0.001 },
    ],
};
const LENGTH_CM_CONFIG: QuantityWithUnitConfig = {
    returnUnit: 'cm',
    units: [
        { id: 'm', shortLabel: 'm', longLabel: 'mètre(s)', factorToBase: 100 },
        { id: 'dm', shortLabel: 'dm', longLabel: 'décimètre(s)', factorToBase: 10 },
        { id: 'cm', shortLabel: 'cm', longLabel: 'centimètre(s)', factorToBase: 1 },
        { id: 'mm', shortLabel: 'mm', longLabel: 'millimètre(s)', factorToBase: 0.1 },
    ],
};

type AnnouncementPageItem = Announcement & {
    isFavorite?: boolean;
    hasActivePromotion?: boolean;
    category?: {
        id?: string;
        name?: string;
    };
    priceDisplay?: {
        displayPrice?: number;
        finalPrice?: number;
        sellerReceives?: number;
        commission?: number;
        commissionPercentage?: number;
        originalPrice?: number;
        discountedInputPrice?: number;
        discount?: number;
        priceDisplayMode?: string;
    };
};

const CreateAnnouncementForm: React.FC<CreateAnnouncementFormProps> = ({ onSuccess, onCancel, announcement }) => {
    const { locale = 'fr' } = useParams();
    const isEditMode = !!announcement;

    const [sellerUserId, setSellerUserId] = useState<string>(announcement?.seller?.id?.toString() || '');
    const [selectedSeller, setSelectedSeller] = useState<User | null>(null);
    const [selectedAddressId, setSelectedAddressId] = useState<string>(announcement?.depositAddressId || '');

    const [formData, setFormData] = useState({
        title: announcement?.title || '',
        description: announcement?.description || '',
        fullDescription: announcement?.fullDescription || '',
        price: announcement?.price?.toString() || '',
        discount: announcement?.discount?.toString() || '',
        condition: announcement?.condition || 'Neuf',
        city: announcement?.city || '',
        district: announcement?.district || '',
        categoryId: announcement?.categoryId || (announcement?.category?.id || ''),
        stockQuantity: announcement?.stockQuantity?.toString() || '1',
        brand: announcement?.brand || '',
        currency: announcement?.currency || 'XAF',
        priceDisplayMode: announcement?.priceDisplayMode || 'without_commission',
        depositAddressId: announcement?.depositAddressId || '',
        freeDelivery: announcement?.freeDelivery ?? false,
        acceptHandDelivery: announcement?.acceptHandDelivery ?? false,
        tags: announcement?.tags?.join(', ') || '',
        weightKg: announcement?.weightGrams != null ? String(announcement.weightGrams / 1000) : '',
        lengthCm: announcement?.lengthCm != null ? String(announcement.lengthCm) : '',
        thicknessCm: announcement?.thicknessCm != null ? String(announcement.thicknessCm) : '',
    });
    const [images, setImages] = useState<File[]>([]);
    const [existingImages, setExistingImages] = useState<string[]>(announcement?.images || []);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [pricingPreview, setPricingPreview] = useState<null | {
        displayPrice: number;
        finalPrice: number;
        sellerReceives: number;
        commission: number;
        commissionPercentage: number;
        originalPrice?: number;
        discountedInputPrice?: number;
        discount?: number;
        priceDisplayMode: string;
    }>(null);
    const [isPricingPreviewLoading, setIsPricingPreviewLoading] = useState(false);
    const pricingPreviewDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Modal création d'adresse pour le vendeur (admin peut créer une adresse pour l'utilisateur sélectionné)
    const [isCreateAddressModalOpen, setIsCreateAddressModalOpen] = useState(false);
    const [newAddress, setNewAddress] = useState<AddressSelectionData | null>(null);
    const [addressLabel, setAddressLabel] = useState('');
    const [addressIsDefault, setAddressIsDefault] = useState(false);
    const [isCreatingAddress, setIsCreatingAddress] = useState(false);
    const { mutate: customMutation } = useCustomMutation();

    const runCustomMutation = <T,>(params: {
        url: string;
        method: 'get' | 'post' | 'patch';
        values?: object | FormData;
        headers?: Record<string, string>;
    }) => new Promise<T>((resolve, reject) => {
        if (params.method === 'get') {
            axiosInstance
                .get(params.url, { headers: params.headers })
                .then((response) => resolve(response?.data ?? response))
                .catch((error) => reject(error));
            return;
        }

        customMutation(
            {
                url: params.url,
                method: params.method,
                values: params.values ?? {},
                meta: params.headers ? { headers: params.headers } : undefined,
            },
            {
                onSuccess: (response: any) => resolve(response?.data ?? response),
                onError: (error: any) => reject(error),
            },
        );
    });

    // Récupérer les catégories
    const { result: categoriesResult, query: categoriesQuery } = useCustom<Array<{ id: string; name: string; children?: any[] }>>({
        url: `${ANNOUNCEMENTS_SERVICE_URL}/categories`,
        method: 'get',
    });

    const refetchCategories = categoriesQuery.refetch;

    // Récupérer les adresses de l'utilisateur sélectionné
    const { result: addressesResult, query: addressesQuery } = useCustom<Array<{ id: string; label: string; displayAddress: string; city: string }>>({
        url: sellerUserId ? `${LOGISTICS_SERVICE_URL}/addresses?userId=${sellerUserId}` : '',
        method: 'get',
        queryOptions: {
            enabled: !!sellerUserId,
        },
    });

    const userAddresses = Array.isArray(addressesResult?.data) ? addressesResult.data : [];
    const refetchAddresses = addressesQuery?.refetch ?? (() => Promise.resolve());

    // Mettre à jour depositAddressId quand selectedAddressId change
    useEffect(() => {
        if (selectedAddressId) {
            setFormData(prev => ({ ...prev, depositAddressId: selectedAddressId }));
        }
    }, [selectedAddressId]);

    // En édition, initialiser le vendeur sélectionné pour l'affichage
    useEffect(() => {
        if (isEditMode && announcement?.seller && !selectedSeller) {
            setSelectedSeller(announcement.seller as User);
        }
    }, [isEditMode, announcement?.seller]);

    // Créer une adresse pour le vendeur sélectionné (admin)
    const handleCreateAddressForSeller = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newAddress || !sellerUserId) {
            alert('Veuillez sélectionner une adresse et un vendeur');
            return;
        }
        setIsCreatingAddress(true);
        try {
            const response = await runCustomMutation<any>({
                url: `${LOGISTICS_SERVICE_URL}/addresses?userId=${encodeURIComponent(sellerUserId)}`,
                method: 'post',
                values: {
                    placeId: newAddress.googlePlaceId,
                    latitude: newAddress.latitude,
                    longitude: newAddress.longitude,
                    accuracy: newAddress.accuracy ?? 50,
                    displayAddress: newAddress.displayAddress,
                    isCustomDisplayAddress: newAddress.isCustomDisplayAddress ?? false,
                    label: addressLabel || undefined,
                    isDefault: addressIsDefault,
                },
            });
            if (response?.id) {
                await refetchAddresses();
                setSelectedAddressId(response.id);
                setFormData(prev => ({ ...prev, depositAddressId: response.id }));
            }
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

    const categoriesTree = Array.isArray(categoriesResult?.data) ? categoriesResult.data : [];

    // Fonction pour aplatir l'arbre de catégories
    const flattenCategories = (cats: any[]): any[] => {
        const flattened: any[] = [];
        cats.forEach(cat => {
            flattened.push(cat);
            if (cat.children && cat.children.length > 0) {
                flattened.push(...flattenCategories(cat.children));
            }
        });
        return flattened;
    };

    const allCategories = flattenCategories(categoriesTree);
    const findCategoryById = useCallback((id: string) => {
        return allCategories.find((cat) => String(cat.id) === String(id)) ?? null;
    }, [allCategories]);
    const searchCategories = useCallback(async (inputValue: string) => {
        const query = inputValue.trim().toLowerCase();
        const filtered = !query
            ? allCategories.slice(0, 20)
            : allCategories.filter((cat) => String(cat.name ?? '').toLowerCase().includes(query)).slice(0, 20);
        return filtered;
    }, [allCategories]);
    const schedulePricingPreview = useCallback((nextFormData: typeof formData) => {
        const previewPrice = Number(nextFormData.price || 0);
        const previewDiscount = Number(nextFormData.discount || 0);
        const canPreviewPricing =
            !!nextFormData.categoryId
            && Number.isFinite(previewPrice)
            && Number.isFinite(previewDiscount)
            && previewPrice >= 0
            && previewDiscount >= 0;

        if (pricingPreviewDebounceRef.current) {
            clearTimeout(pricingPreviewDebounceRef.current);
        }

        if (!canPreviewPricing) {
            setIsPricingPreviewLoading(false);
            setPricingPreview(null);
            return;
        }

        pricingPreviewDebounceRef.current = setTimeout(() => {
            setIsPricingPreviewLoading(true);

            axiosInstance
                .post(`${ANNOUNCEMENTS_SERVICE_URL}/announcements/pricing/preview`, {
                    price: previewPrice,
                    discount: previewDiscount,
                    priceDisplayMode: nextFormData.priceDisplayMode,
                    categoryId: nextFormData.categoryId,
                })
                .then((response) => {
                    const previewPayload =
                        response?.data?.data ??
                        response?.data ??
                        response ??
                        null;

                    setPricingPreview(previewPayload);
                })
                .catch(() => {
                    setPricingPreview(null);
                })
                .finally(() => {
                    setIsPricingPreviewLoading(false);
                });
        }, 350);
    }, [runCustomMutation]);
    const updatePricingField = useCallback((patch: Partial<typeof formData>) => {
        setFormData((prev) => {
            const next = { ...prev, ...patch };
            schedulePricingPreview(next);
            return next;
        });
    }, [schedulePricingPreview]);

    useEffect(() => {
        return () => {
            if (pricingPreviewDebounceRef.current) {
                clearTimeout(pricingPreviewDebounceRef.current);
            }
        };
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (sellerUserId && !selectedAddressId) {
            alert('Veuillez sélectionner une adresse de dépôt ou en créer une pour le vendeur.');
            return;
        }
        setIsSubmitting(true);

        try {
            const formDataToSend = new FormData();
            formDataToSend.append('title', formData.title);
            formDataToSend.append('description', formData.description);
            if (formData.fullDescription) formDataToSend.append('fullDescription', formData.fullDescription);
            formDataToSend.append('price', formData.price);
            if (formData.discount) formDataToSend.append('discount', formData.discount);
            formDataToSend.append('condition', formData.condition);
            formDataToSend.append('city', formData.city);
            formDataToSend.append('district', formData.district);
            formDataToSend.append('categoryId', formData.categoryId);
            formDataToSend.append('stockQuantity', formData.stockQuantity);
            if (formData.brand) formDataToSend.append('brand', formData.brand);
            formDataToSend.append('currency', formData.currency);
            formDataToSend.append('priceDisplayMode', formData.priceDisplayMode);
            formDataToSend.append('depositAddressId', selectedAddressId);
            formDataToSend.append('freeDelivery', String(formData.freeDelivery));
            formDataToSend.append('acceptHandDelivery', String(formData.acceptHandDelivery));
            if (formData.weightKg) {
                formDataToSend.append('weightGrams', String(Math.round(Number(formData.weightKg) * 1000)));
            }
            if (formData.lengthCm) formDataToSend.append('lengthCm', formData.lengthCm);
            if (formData.thicknessCm) formDataToSend.append('thicknessCm', formData.thicknessCm);
            if (!isEditMode && sellerUserId && selectedSeller) {
                formDataToSend.append('sellerId', String(selectedSeller.id));
                formDataToSend.append('sellerUsername', selectedSeller.username ?? selectedSeller.email ?? '');
                formDataToSend.append('sellerEmail', selectedSeller.email ?? '');
                formDataToSend.append('sellerRate', String(selectedSeller.rate ?? 0));
                formDataToSend.append('sellerRateCount', String(selectedSeller.rateCount ?? 0));
                if (selectedSeller.profilePicture != null) formDataToSend.append('sellerProfilePicture', selectedSeller.profilePicture);
            }
            if (formData.tags) {
                const tagsArray = formData.tags.split(',').map((t: string) => t.trim()).filter((t: string) => t);
                tagsArray.forEach((tag: string) => formDataToSend.append('tags[]', tag));
            }

            if (isEditMode && announcement?.id) {
                // Mode édition : utiliser PATCH
                // Le backend PATCH /:id n'accepte PAS les fichiers (pas de @UseInterceptors)
                // Il faut utiliser l'endpoint séparé addImages pour uploader de nouveaux fichiers
                // Puis mettre à jour la liste complète via le champ images du DTO

                // 1. Si de nouvelles images ont été ajoutées, les uploader d'abord via addImages
                let newImageUrls: string[] = [];
                if (images.length > 0) {
                    const imagesFormData = new FormData();
                    images.forEach((image) => {
                        imagesFormData.append('images', image);
                    });
                    const addImagesResponse = await runCustomMutation<any>({
                        url: `${ANNOUNCEMENTS_SERVICE_URL}/announcements/images/${announcement.id}`,
                        method: 'patch',
                        values: imagesFormData,
                        headers: {
                            'Content-Type': 'multipart/form-data',
                        },
                    });
                    // Récupérer les nouvelles URLs d'images depuis la réponse
                    if (addImagesResponse?.data?.images) {
                        const allImages = addImagesResponse.data.images;
                        // Les nouvelles images sont celles qui ne sont pas dans existingImages
                        newImageUrls = allImages.filter((url: string) => !existingImages.includes(url));
                    }
                }

                // 2. Construire la liste finale des images (existantes restantes + nouvelles uploadées)
                const finalImagesList = [...existingImages, ...newImageUrls];

                // 3. Mettre à jour les données de l'annonce avec la liste complète des images
                // Convertir FormData en JSON pour le PATCH (le backend attend JSON, pas multipart)
                const updateData: any = {};
                formDataToSend.forEach((value, key) => {
                    if (key !== 'images') { // Exclure les images du FormData (on les gère séparément)
                        if (key.endsWith('[]')) {
                            // Gérer les tableaux
                            const arrayKey = key.replace('[]', '');
                            if (!updateData[arrayKey]) updateData[arrayKey] = [];
                            updateData[arrayKey].push(value);
                        } else {
                            updateData[key] = value;
                        }
                    }
                });

                // Convertir les valeurs booléennes et numériques
                if (updateData.freeDelivery !== undefined) updateData.freeDelivery = updateData.freeDelivery === 'true';
                if (updateData.acceptHandDelivery !== undefined) updateData.acceptHandDelivery = updateData.acceptHandDelivery === 'true';
                if (updateData.price) updateData.price = parseFloat(updateData.price);
                if (updateData.discount) updateData.discount = parseFloat(updateData.discount);
                if (updateData.stockQuantity) updateData.stockQuantity = parseInt(updateData.stockQuantity, 10);
                if (updateData.weightGrams !== undefined && updateData.weightGrams !== '') {
                    updateData.weightGrams = Number.parseInt(updateData.weightGrams as string, 10);
                }
                if (updateData.lengthCm !== undefined && updateData.lengthCm !== '') {
                    updateData.lengthCm = Number.parseInt(updateData.lengthCm as string, 10);
                }
                if (updateData.thicknessCm !== undefined && updateData.thicknessCm !== '') {
                    updateData.thicknessCm = Number.parseInt(updateData.thicknessCm as string, 10);
                }

                // Ajouter la liste complète des images (existantes restantes + nouvelles)
                updateData.images = finalImagesList;

                // En édition : envoyer le vendeur sélectionné si l'admin a changé le vendeur (champs éclatés seller*)
                if (sellerUserId && selectedSeller) {
                    updateData.sellerId = selectedSeller.id;
                    updateData.sellerUsername = selectedSeller.username ?? selectedSeller.email ?? '';
                    updateData.sellerEmail = selectedSeller.email ?? '';
                    updateData.sellerRate = selectedSeller.rate ?? 0;
                    updateData.sellerRateCount = selectedSeller.rateCount ?? 0;
                    if (selectedSeller.profilePicture != null) updateData.sellerProfilePicture = selectedSeller.profilePicture;
                }

                await runCustomMutation({
                    url: `${ANNOUNCEMENTS_SERVICE_URL}/announcements/${announcement.id}`,
                    method: 'patch',
                    values: updateData,
                });
            } else {
                // Mode création : utiliser POST
                // Ajouter les images au FormData pour la création
                images.forEach((image) => {
                    formDataToSend.append('images', image);
                });

                await runCustomMutation({
                    url: `${ANNOUNCEMENTS_SERVICE_URL}/announcements`,
                    method: 'post',
                    values: formDataToSend,
                    headers: {
                        'Content-Type': 'multipart/form-data',
                    },
                });
            }

            onSuccess();
        } catch (error: any) {
            console.error(`Erreur lors de la ${isEditMode ? 'modification' : 'création'}:`, error);
            alert(`Erreur lors de la ${isEditMode ? 'modification' : 'création'} de l'annonce`);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <>
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
            <div className="flex-1 min-h-0 overflow-y-auto scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200 px-6 py-4 space-y-6">
            {/* Section Informations principales */}
            <fieldset className="fieldset">
                <legend className="fieldset-legend">Informations principales</legend>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="form-control w-full">
                        <label className="label">
                            <span className="label-text">Titre *</span>
                        </label>
                        <input
                            type="text"
                            className="input input-bordered w-full"
                            value={formData.title}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            required
                            placeholder="Ex: iPhone 14 Pro"
                        />
                    </div>

                    <div className="form-control w-full">
                        <label className="label">
                            <span className="label-text">Catégorie *</span>
                        </label>
                        <div className="flex gap-2">
                            <ResourceSearchSelect<any>
                                value={formData.categoryId || undefined}
                                onChange={(categoryId) => updatePricingField({ categoryId: categoryId || '' })}
                                useCustomResourceSearch={searchCategories}
                                useCustomResourceGetOne={async (id) => findCategoryById(id)}
                                getOptionLabel={(category) => category.name}
                                getOptionValue={(category) => String(category.id)}
                                placeholder="Rechercher une catégorie..."
                                minSearchChars={0}
                                className="flex-1"
                                instanceId="announcement-category-select"
                            />
                            <Link
                                href={`/${locale}/announcement-categories`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-outline btn-primary"
                                title="Gérer les catégories"
                            >
                                <FolderPlus size={18} />
                            </Link>
                        </div>
                    </div>

                    <div className="form-control w-full md:col-span-2">
                        <label className="label">
                            <span className="label-text">Description *</span>
                        </label>
                        <textarea
                            className="textarea textarea-bordered w-full"
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            required
                            rows={3}
                            placeholder="Description courte de l'annonce"
                        />
                    </div>

                    <div className="form-control w-full md:col-span-2">
                        <RichTextEditor
                            label="Description complète"
                            value={formData.fullDescription}
                            onChange={(html) => setFormData(prev => ({ ...prev, fullDescription: html }))}
                            placeholder="Description détaillée avec tous les détails du produit (texte enrichi, listes, liens…)"
                            minHeight="200px"
                        />
                    </div>
                </div>
            </fieldset>

            {/* Section Prix et stock */}
            <fieldset className="fieldset">
                <legend className="fieldset-legend">Prix et stock</legend>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="form-control w-full">
                        <label className="label">
                            <span className="label-text">Prix *</span>
                        </label>
                        <input
                            type="number"
                            step="0.01"
                            className="input input-bordered w-full"
                            value={formData.price}
                            onChange={(e) => updatePricingField({ price: e.target.value })}
                            required
                            placeholder="0.00"
                        />
                    </div>

                    <div className="form-control w-full">
                        <label className="label">
                            <span className="label-text">Remise (FCFA)</span>
                        </label>
                        <input
                            type="number"
                            step="0.01"
                            min="0"
                            className="input input-bordered w-full"
                            value={formData.discount}
                            onChange={(e) => updatePricingField({ discount: e.target.value })}
                            placeholder="Montant de la remise"
                        />
                    </div>

                    <div className="form-control w-full">
                        <label className="label">
                            <span className="label-text">Stock</span>
                        </label>
                        <input
                            type="number"
                            min="1"
                            className="input input-bordered w-full"
                            value={formData.stockQuantity}
                            onChange={(e) => setFormData({ ...formData, stockQuantity: e.target.value })}
                            placeholder="1"
                        />
                    </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4">
                    <div className="form-control w-full">
                        <label className="label">
                            <span className="label-text">Affichage du prix</span>
                        </label>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <label className={`flex items-start gap-3 cursor-pointer rounded-lg border p-3 text-base-content transition-colors ${formData.priceDisplayMode === 'without_commission' ? 'border-green-500 bg-green-50 text-green-900 dark:border-green-600 dark:bg-green-950/40 dark:text-green-100' : 'border-base-300 bg-base-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'}`}>
                                <input
                                    type="radio"
                                    name="priceDisplayMode"
                                    className="radio radio-primary mt-0.5 shrink-0"
                                    checked={formData.priceDisplayMode === 'without_commission'}
                                    onChange={() => updatePricingField({ priceDisplayMode: 'without_commission' })}
                                />
                                <div className="flex min-w-0 flex-col">
                                    <span className="font-medium">Prix affiché = prix vendeur</span>
                                    <span className="opacity-70 mt-1 text-xs">L’annonce affiche le montant saisi par le vendeur.</span>
                                </div>
                            </label>
                            <label className={`flex items-start gap-3 cursor-pointer rounded-lg border p-3 text-base-content transition-colors ${formData.priceDisplayMode === 'with_commission' ? 'border-blue-500 bg-blue-50 text-blue-900 dark:border-blue-600 dark:bg-blue-950/40 dark:text-blue-100' : 'border-base-300 bg-base-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'}`}>
                                <input
                                    type="radio"
                                    name="priceDisplayMode"
                                    className="radio radio-primary mt-0.5 shrink-0"
                                    checked={formData.priceDisplayMode === 'with_commission'}
                                    onChange={() => updatePricingField({ priceDisplayMode: 'with_commission' })}
                                />
                                <div className="flex min-w-0 flex-col">
                                    <span className="font-medium">Prix affiché = prix final acheteur</span>
                                    <span className="opacity-70 mt-1 text-xs">L’annonce affiche directement le montant payé par l’acheteur.</span>
                                </div>
                            </label>
                        </div>
                    </div>

                    <div className="rounded-xl border border-base-300 bg-base-100 p-4 dark:border-slate-700 dark:bg-slate-900">
                        <div className="mb-3 flex items-start justify-between gap-3">
                            <div>
                                <div className="font-medium text-sm">Aperçu du résultat</div>
                                <div className="opacity-60 text-xs">Vérifie le montant affiché sur l’annonce et le net vendeur.</div>
                            </div>
                            <div className="opacity-60 text-xs">
                                {isPricingPreviewLoading ? 'Actualisation...' : 'Aperçu à jour'}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 text-sm">
                            <div className="rounded-lg border border-base-200 bg-base-100 p-3 dark:border-slate-800 dark:bg-slate-950/70">
                                <div className="mb-1 text-[11px] uppercase tracking-wide opacity-60">Prix saisi</div>
                                <div className="font-medium">{(pricingPreview?.originalPrice ?? Number(formData.price || 0)).toLocaleString()} FCFA</div>
                            </div>
                            <div className="rounded-lg border border-base-200 bg-base-100 p-3 dark:border-slate-800 dark:bg-slate-950/70">
                                <div className="mb-1 text-[11px] uppercase tracking-wide opacity-60">Après remise</div>
                                <div className="font-medium">{(pricingPreview?.discountedInputPrice ?? Math.max(Number(formData.price || 0) - Number(formData.discount || 0), 0)).toLocaleString()} FCFA</div>
                            </div>
                            <div className="rounded-lg border border-base-200 bg-base-100 p-3 dark:border-slate-800 dark:bg-slate-950/70">
                                <div className="mb-1 text-[11px] uppercase tracking-wide opacity-60">Commission plateforme</div>
                                <div className="font-medium">{(pricingPreview?.commission ?? 0).toLocaleString()} FCFA</div>
                            </div>
                            <div className="rounded-lg border border-base-200 bg-base-100 p-3 dark:border-slate-800 dark:bg-slate-950/70">
                                <div className="mb-1 text-[11px] uppercase tracking-wide opacity-60">Taux appliqué</div>
                                <div className="font-medium">{(pricingPreview?.commissionPercentage ?? 0).toLocaleString()}%</div>
                            </div>
                        </div>

                        <div className={`mt-4 rounded-xl border p-4 ${formData.priceDisplayMode === 'without_commission' ? 'border-green-200 bg-green-50/80 dark:border-green-900 dark:bg-green-950/20' : 'border-blue-200 bg-blue-50/80 dark:border-blue-900 dark:bg-blue-950/20'}`}>
                            <div className="mb-3">
                                <div className="font-medium text-sm">
                                    {formData.priceDisplayMode === 'without_commission'
                                        ? 'Mode prix vendeur'
                                        : 'Mode prix final acheteur'}
                                </div>
                                <div className="opacity-70 text-xs">
                                    {formData.priceDisplayMode === 'without_commission'
                                        ? 'Le prix affiché reprend le prix vendeur. La commission est calculée à part.'
                                        : 'Le prix affiché inclut déjà la commission. Le net vendeur est calculé automatiquement.'}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                <div className="rounded-lg bg-white/80 p-4 dark:bg-slate-950/70">
                                    <div className="mb-1 text-[11px] uppercase tracking-wide opacity-60">Prix affiché</div>
                                    <div className="font-semibold text-lg">{(pricingPreview?.displayPrice ?? Number(formData.price || 0)).toLocaleString()} FCFA</div>
                                </div>
                                <div className="rounded-lg bg-white/80 p-4 dark:bg-slate-950/70">
                                    <div className="mb-1 text-[11px] uppercase tracking-wide opacity-60">Net vendeur</div>
                                    <div className="font-semibold text-lg">{(pricingPreview?.sellerReceives ?? Number(formData.price || 0)).toLocaleString()} FCFA</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </fieldset>

            {/* Section Localisation */}
            <fieldset className="fieldset">
                <legend className="fieldset-legend">Localisation</legend>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="form-control w-full">
                        <label className="label">
                            <span className="label-text">Ville *</span>
                        </label>
                        <input
                            type="text"
                            className="input input-bordered w-full"
                            value={formData.city}
                            onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                            required
                            placeholder="Ex: Douala"
                        />
                    </div>

                    <div className="form-control w-full">
                        <label className="label">
                            <span className="label-text">Quartier *</span>
                        </label>
                        <input
                            type="text"
                            className="input input-bordered w-full"
                            value={formData.district}
                            onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                            required
                            placeholder="Ex: Akwa"
                        />
                    </div>

                    <div className="form-control w-full md:col-span-2">
                        <label className="label">
                            <span className="label-text">Vendeur (utilisateur) *</span>
                        </label>
                        <ResourceSearchSelect<User>
                            resource="users"
                            value={sellerUserId || undefined}
                            onChange={(userId, user) => {
                                setSellerUserId(userId || '');
                                setSelectedSeller(user ?? null);
                                setSelectedAddressId(''); // Réinitialiser l'adresse quand on change d'utilisateur
                            }}
                            placeholder="Rechercher un utilisateur..."
                            getOptionLabel={(user) => `${user.email || user.username} (ID: ${user.id})`}
                            getOptionValue={(user) => user.id?.toString() || ''}
                        />
                        <label className="label">
                            <span className="label-text-alt">Sélectionnez l'utilisateur vendeur pour afficher ses adresses</span>
                        </label>
                    </div>

                    {sellerUserId && (
                        <div className="form-control w-full md:col-span-2">
                            <label className="label">
                                <span className="label-text">Adresse de dépôt *</span>
                            </label>
                            {userAddresses.length > 0 ? (
                                <div className="flex flex-col gap-2">
                                    <select
                                        className="select select-bordered w-full bg-base-100 text-base-content dark:bg-slate-900 dark:text-slate-100 dark:border-slate-700"
                                        value={selectedAddressId}
                                        onChange={(e) => {
                                            const addressId = e.target.value;
                                            setSelectedAddressId(addressId);
                                            setFormData(prev => ({ ...prev, depositAddressId: addressId }));
                                        }}
                                        required
                                    >
                                        <option value="">Sélectionner une adresse</option>
                                        {userAddresses.map((address) => (
                                            <option key={address.id} value={address.id}>
                                                {address.label} - {address.displayAddress} ({address.city})
                                            </option>
                                        ))}
                                    </select>
                                    <button
                                        type="button"
                                        className="btn btn-outline btn-sm gap-1"
                                        onClick={() => setIsCreateAddressModalOpen(true)}
                                    >
                                        <Plus size={16} />
                                        Créer une adresse pour ce vendeur
                                    </button>
                                </div>
                            ) : (
                                <div className="flex flex-col gap-2">
                                    <div className="alert alert-warning">
                                        <span className="text-sm">Aucune adresse trouvée pour cet utilisateur. Créez-en une pour continuer.</span>
                                    </div>
                                    <button
                                        type="button"
                                        className="btn btn-primary btn-sm gap-1"
                                        onClick={() => setIsCreateAddressModalOpen(true)}
                                    >
                                        <Plus size={16} />
                                        Créer une adresse pour ce vendeur
                                    </button>
                                </div>
                            )}
                            <label className="label">
                                <span className="label-text-alt">Sélectionnez l'adresse de dépôt du vendeur ou créez-en une</span>
                            </label>
                        </div>
                    )}
                </div>
            </fieldset>

            {/* Section Caractéristiques */}
            <fieldset className="fieldset">
                <legend className="fieldset-legend">Caractéristiques</legend>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="form-control w-full">
                        <label className="label">
                            <span className="label-text">État *</span>
                        </label>
                        <select
                            className="select select-bordered w-full bg-base-100 text-base-content dark:bg-slate-900 dark:text-slate-100 dark:border-slate-700"
                            value={formData.condition}
                            onChange={(e) => setFormData({ ...formData, condition: e.target.value })}
                            required
                        >
                            <option value="Neuf">Neuf</option>
                            <option value="Occasion">Occasion</option>
                            <option value="Vintage">Vintage</option>
                        </select>
                    </div>

                    <div className="form-control w-full">
                        <label className="label">
                            <span className="label-text">Marque</span>
                        </label>
                        <input
                            type="text"
                            className="input input-bordered w-full"
                            value={formData.brand}
                            onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                            placeholder="Ex: Apple, Samsung"
                        />
                    </div>

                    <div className="form-control w-full md:col-span-2">
                        <label className="label">
                            <span className="label-text">Tags</span>
                        </label>
                        <input
                            type="text"
                            className="input input-bordered w-full"
                            value={formData.tags}
                            onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                            placeholder="Séparés par des virgules (ex: neuf, smartphone, apple)"
                        />
                        <label className="label">
                            <span className="label-text-alt">Mots-clés pour faciliter la recherche</span>
                        </label>
                    </div>

                    <div className="w-full">
                        <QuantityWithUnitInput
                            config={MASS_KG_CONFIG}
                            label="Poids"
                                    value={formData.weightKg === '' ? null : Number(formData.weightKg)}
                                    onChange={(v) => setFormData((prev) => ({ ...prev, weightKg: v == null ? '' : String(v) }))}
                            min={0}
                            step={0.01}
                            placeholder="Ex: 0.5"
                            renderBelowLabel={({ longLabel }) => <>Poids en {longLabel}</>}
                        />
                    </div>
                    <div className="w-full">
                        <QuantityWithUnitInput
                            config={LENGTH_CM_CONFIG}
                            label="Longueur"
                                    value={formData.lengthCm === '' ? null : Number(formData.lengthCm)}
                                    onChange={(v) => setFormData((prev) => ({ ...prev, lengthCm: v == null ? '' : String(v) }))}
                            min={0}
                            step={0.01}
                            placeholder="Ex: 15"
                            renderBelowLabel={({ longLabel }) => <>Longueur en {longLabel}</>}
                        />
                    </div>
                    <div className="w-full">
                        <QuantityWithUnitInput
                            config={LENGTH_CM_CONFIG}
                            label="Épaisseur"
                                    value={formData.thicknessCm === '' ? null : Number(formData.thicknessCm)}
                                    onChange={(v) => setFormData((prev) => ({ ...prev, thicknessCm: v == null ? '' : String(v) }))}
                            min={0}
                            step={0.01}
                            placeholder="Ex: 0.7"
                            renderBelowLabel={({ longLabel }) => <>Épaisseur en {longLabel}</>}
                        />
                    </div>
                </div>
            </fieldset>

            {/* Section Images */}
            <fieldset className="fieldset">
                <legend className="fieldset-legend">Images</legend>
                <div className="form-control w-full">
                    <label className="label">
                        <span className="label-text">Images (maximum 5)</span>
                    </label>
                    <input
                        type="file"
                        className="file-input file-input-bordered w-full"
                        multiple
                        accept="image/*"
                        onChange={(e) => {
                            const files = Array.from(e.target.files || []);
                            if (files.length > 5) {
                                alert('Maximum 5 images autorisées');
                                return;
                            }
                            setImages(files);
                        }}
                    />
                    {images.length > 0 && (
                        <label className="label">
                            <span className="label-text-alt text-success">
                                {images.length} image(s) sélectionnée(s)
                            </span>
                        </label>
                    )}
                </div>
            </fieldset>

            {/* Section Options de livraison */}
            <fieldset className="fieldset">
                <legend className="fieldset-legend">Options de livraison</legend>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="form-control w-full">
                        <label className="label cursor-pointer justify-start gap-4">
                            <input
                                type="checkbox"
                                className="toggle toggle-primary"
                                checked={formData.freeDelivery}
                                onChange={(e) => setFormData({ ...formData, freeDelivery: e.target.checked })}
                            />
                            <span className="label-text">Livraison gratuite</span>
                        </label>
                    </div>

                    <div className="form-control w-full">
                        <label className="label cursor-pointer justify-start gap-4">
                            <input
                                type="checkbox"
                                className="toggle toggle-primary"
                                checked={formData.acceptHandDelivery}
                                onChange={(e) => setFormData({ ...formData, acceptHandDelivery: e.target.checked })}
                            />
                            <span className="label-text">Remise en main propre</span>
                        </label>
                    </div>
                </div>
            </fieldset>

            {/* Section Images existantes (mode édition) */}
            {isEditMode && existingImages.length > 0 && (
                <fieldset className="fieldset">
                    <legend className="fieldset-legend">Images existantes</legend>
                    <div className="grid grid-cols-3 gap-2">
                        {existingImages.map((imageUrl, index) => (
                            <div key={index} className="relative">
                                <Image
                                    src={imageUrl}
                                    alt={`Image ${index + 1}`}
                                    width={150}
                                    height={150}
                                    className="w-full h-32 object-cover rounded"
                                />
                                <button
                                    type="button"
                                    className="btn btn-xs btn-circle btn-error absolute top-1 right-1"
                                    onClick={() => {
                                        setExistingImages(existingImages.filter((_, i) => i !== index));
                                    }}
                                >
                                    <X size={12} />
                                </button>
                            </div>
                        ))}
                    </div>
                    <label className="label">
                        <span className="label-text-alt">Cliquez sur la croix pour supprimer une image</span>
                    </label>
                </fieldset>
            )}
            </div>

            {/* Footer fixe (comme modale catégorie) */}
            <div className="flex-none border-t border-base-300 px-6 py-4">
                <div className="modal-action">
                    <button type="button" className="btn btn-ghost" onClick={onCancel}>
                        Annuler
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                        {isSubmitting ? (
                            <>
                                <span className="loading loading-spinner"></span>
                                {isEditMode ? 'Modification...' : 'Création...'}
                            </>
                        ) : (
                            <>
                                {isEditMode ? <Pencil size={18} /> : <Plus size={18} />}
                                {isEditMode ? 'Modifier l\'annonce' : 'Créer l\'annonce'}
                            </>
                        )}
                    </button>
                </div>
            </div>
        </form>

            {/* Modal création d'adresse pour le vendeur */}
            <dialog id="create_address_announcement_modal" className={`modal ${isCreateAddressModalOpen ? 'modal-open' : ''}`} style={{ zIndex: 60 }}>
                <div className="modal-box flex flex-col max-h-[90vh] p-0 max-w-4xl w-full">
                    <div className="flex-none flex items-center justify-between gap-2 px-6 pt-6 pb-4 border-b border-base-300">
                        <h3 className="font-bold text-lg">Créer une adresse pour le vendeur</h3>
                        <button
                            type="button"
                            className="btn btn-sm btn-circle btn-ghost"
                            onClick={() => {
                                setIsCreateAddressModalOpen(false);
                                setNewAddress(null);
                                setAddressLabel('');
                                setAddressIsDefault(false);
                            }}
                            aria-label="Fermer"
                        >
                            <X size={18} />
                        </button>
                    </div>
                    <form onSubmit={handleCreateAddressForSeller} className="contents">
                        <div className="flex-1 min-h-0 overflow-y-auto px-6 py-4 space-y-4">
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
                                            placeholder="Ex: Maison, Bureau, Dépôt"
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
                <div
                    role="presentation"
                    className="modal-backdrop"
                    onClick={() => {
                        setIsCreateAddressModalOpen(false);
                        setNewAddress(null);
                        setAddressLabel('');
                        setAddressIsDefault(false);
                    }}
                />
            </dialog>
    </>
    );
};

const AnnouncementsPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [searchText, setSearchText] = useState('');
    const [page, setPage] = useState(1);
    const [pageSize] = useState(12);
    const [filters, setFilters] = useState<Partial<FiltersType>>({});
    const [selectedAnnouncement, setSelectedAnnouncement] = useState<AnnouncementPageItem | null>(null);
    const [isViewModalOpen, setIsViewModalOpen] = useState(false);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [announcementToEdit, setAnnouncementToEdit] = useState<AnnouncementPageItem | null>(null);
    const [announcementToDelete, setAnnouncementToDelete] = useState<AnnouncementPageItem | null>(null);

    // Note: Les tabs filters de statut ne sont pas pertinents car le modèle Announcement
    // n'a pas de champs isArchived, isSuspended, isBanned dans le backend
    // Ces filtres ont été supprimés car non supportés par l'API

    // Construire les filtres pour useList
    // Note: L'API des annonces n'accepte pas les paramètres 'status', 'order', 'sort'
    // Les filtres supportés sont: keyword, categoryId, minPrice, maxPrice
    const crudFilters: CrudFilters = useMemo(() => {
        const filterList: CrudFilters = [];

        // Filtre de recherche (keyword) - sera géré par l'API via le paramètre keyword
        if (searchText) {
            filterList.push({
                field: 'keyword',
                operator: 'contains',
                value: searchText,
            });
        }

        // Filtre de catégorie (liste supportée par le backend)
        if (filters.categoryIds && filters.categoryIds.length > 0) {
            filterList.push({
                field: 'categoryId',
                operator: 'in',
                value: filters.categoryIds,
            });
        }

        // Filtre de prix
        if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
            filterList.push({
                field: 'price',
                operator: 'between',
                value: [filters.minPrice ?? 0, filters.maxPrice ?? 10_000_000],
            });
        }

        // Filtre par état (condition)
        if (filters.condition && filters.condition.length > 0) {
            filterList.push({
                field: 'condition',
                operator: 'in',
                value: filters.condition,
            });
        }

        return filterList;
    }, [searchText, filters]);

    // Sorters envoyés au backend (orderBy, sortOrder)
    const sorters = useMemo(
        () => [
            {
                field: filters.sortBy === 'price' ? 'price' : 'createdAt',
                order: (filters.sortOrder || 'desc') as 'asc' | 'desc',
            },
        ],
        [filters.sortBy, filters.sortOrder]
    );

    // Récupération des annonces via useList
    const {
        result,
        query: {
            isLoading,
            refetch,
        },
    } = useList<AnnouncementPageItem>({
        resource: "announcements",
        pagination: {
            currentPage: page,
            pageSize,
        },
        filters: crudFilters,
        sorters,
    });

    // Extraire data et total depuis result
    const data = {
        data: result?.data || [],
        total: result?.total || 0,
    };

    // Fonction de recherche
    const handleSearch = () => {
        setPage(1); // Reset à la première page lors de la recherche
        // refetch sera appelé automatiquement via les dépendances de useList
    };

    // Gérer les changements de filtres
    const handleFiltersChange = (newFilters: Partial<FiltersType>) => {
        setFilters(prev => ({ ...prev, ...newFilters }));
        setPage(1); // Reset à la première page lors du changement de filtre
    };

    // Après un reset des filtres, refetch explicite pour que useList recharge avec les nouveaux filtres (state déjà mis à jour)
    const handleFiltersReset = () => {
        setTimeout(() => refetch(), 0);
    };

    const { mutate: customMutation } = useCustomMutation();
    const { mutate: deleteAnnouncement } = useDelete();

    const runCustomMutation = <T,>(params: {
        url: string;
        method: 'get' | 'post' | 'patch';
        values?: object | FormData;
        headers?: Record<string, string>;
    }) => new Promise<T>((resolve, reject) => {
        if (params.method === 'get') {
            axiosInstance
                .get(params.url, { headers: params.headers })
                .then((response) => resolve(response?.data ?? response))
                .catch((error) => reject(error));
            return;
        }

        customMutation(
            {
                url: params.url,
                method: params.method,
                values: params.values ?? {},
                meta: params.headers ? { headers: params.headers } : undefined,
            },
            {
                onSuccess: (response: any) => resolve(response?.data ?? response),
                onError: (error: any) => reject(error),
            },
        );
    });

    // Ouvrir la modale de visualisation d'une annonce
    const openViewModal = (announcement: any) => {
        setSelectedAnnouncement(announcement);
        setIsViewModalOpen(true);
        const modal = document.getElementById('view_announcement_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    // Fermer la modale de visualisation
    const closeViewModal = () => {
        setIsViewModalOpen(false);
        setSelectedAnnouncement(null);
        const modal = document.getElementById('view_announcement_modal') as HTMLDialogElement;
        if (modal) modal.close();
    };

    // Ouvrir la modale d'édition d'une annonce
    const openEditModal = async (id: string) => {
        try {
            const response = await runCustomMutation<any>({
                url: `${ANNOUNCEMENTS_SERVICE_URL}/announcements/${id}`,
                method: 'get',
            });
            setAnnouncementToEdit(response?.data || response);
            setIsEditModalOpen(true);
            const modal = document.getElementById('edit_announcement_modal') as HTMLDialogElement;
            if (modal) modal.showModal();
        } catch (error: any) {
            console.error('Erreur lors de la récupération de l\'annonce:', error);
            alert('Erreur lors de la récupération de l\'annonce');
        }
    };

    // Fermer la modale d'édition
    const closeEditModal = () => {
        setIsEditModalOpen(false);
        setAnnouncementToEdit(null);
        const modal = document.getElementById('edit_announcement_modal') as HTMLDialogElement;
        if (modal) modal.close();
    };

    // Ouvrir la modale de création
    const openCreateModal = () => {
        setIsCreateModalOpen(true);
        const modal = document.getElementById('create_announcement_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    // Fermer la modale de création
    const closeCreateModal = () => {
        setIsCreateModalOpen(false);
        const modal = document.getElementById('create_announcement_modal') as HTMLDialogElement;
        if (modal) modal.close();
    };

    // Récupérer les catégories pour la modale de création
    const { result: categoriesResult, query: categoriesQuery } = useCustom<Array<{ id: string; name: string; children?: any[] }>>({
        url: `${ANNOUNCEMENTS_SERVICE_URL}/categories`,
        method: 'get',
    });

    const refetchCategories = categoriesQuery.refetch;

    const categoriesTree = Array.isArray(categoriesResult?.data) ? categoriesResult.data : [];

    // Fonction pour aplatir l'arbre de catégories
    const flattenCategories = (cats: any[]): any[] => {
        const flattened: any[] = [];
        cats.forEach(cat => {
            flattened.push(cat);
            if (cat.children && cat.children.length > 0) {
                flattened.push(...flattenCategories(cat.children));
            }
        });
        return flattened;
    };

    const allCategories = flattenCategories(categoriesTree);

    // Supprimer une annonce
    const handleDelete = (id: string) => {
        const announcement = data.data.find((item) => item.id === id) ?? null;
        setAnnouncementToDelete(announcement);
    };

    const confirmDeleteAnnouncement = () => {
        if (!announcementToDelete) {
            return;
        }

        deleteAnnouncement(
            {
                resource: "announcements",
                id: announcementToDelete.id,
            },
            {
                onSuccess: () => {
                    setAnnouncementToDelete(null);
                    refetch();
                },
                onError: (error) => {
                    console.error('Erreur lors de la suppression:', error);
                    alert('Erreur lors de la suppression de l\'annonce');
                },
            }
        );
    };

    // Suspendre une annonce (via update - à implémenter si le backend le supporte)
    const handleSuspend = (id: string) => {
        // Note: Le backend ne semble pas avoir de champ isSuspended
        // Cette fonction est préparée pour une future implémentation
        console.log("Suspend announcement:", id);
        alert('La suspension d\'annonce n\'est pas encore implémentée côté backend');
    };

    // Bannir une annonce (via update - à implémenter si le backend le supporte)
    const handleBan = (id: string) => {
        // Note: Le backend ne semble pas avoir de champ isBanned
        // Cette fonction est préparée pour une future implémentation
        console.log("Ban announcement:", id);
        alert('Le bannissement d\'annonce n\'est pas encore implémenté côté backend');
    };

    return (
        <MainLayout translations={t}>
            <div className="flex flex-col space-y-6">
                <div className="flex items-center justify-between">
                    <h1 className="text-2xl font-bold">{t.announcements.title}</h1>
                    <div className="flex gap-2">
                        <Link
                            href={`/${locale}/announcement-categories`}
                            className="btn btn-outline btn-primary"
                        >
                            <FolderPlus size={18} />
                            {t.sidebar?.announcementCategories ?? 'Catégories'}
                        </Link>
                        <button
                            className="btn btn-primary"
                            onClick={openCreateModal}
                        >
                            <Plus size={18} />
                            Créer une annonce
                        </button>
                    </div>
                </div>

                {/* Barre de recherche */}
                <div className="flex justify-end">
                    <SearchBar
                        value={searchText}
                        onChange={setSearchText}
                        onSearch={handleSearch}
                        placeholder={t.common.search}
                        className="w-full md:w-96"
                    />
                </div>

                {/* Filtres avancés */}
                <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
                    <AnnouncementFilters
                        onFiltersChange={handleFiltersChange}
                        initialFilters={filters}
                        onReset={handleFiltersReset}
                    />

                    {/* Grille d'annonces */}
                    <div className="md:col-span-3">
                        {isLoading ? (
                            <div className="flex items-center justify-center h-64">
                                <span className="loading loading-spinner loading-lg text-primary"></span>
                            </div>
                        ) : data?.data.length === 0 ? (
                            <div className="flex items-center justify-center h-64">
                                <p className="text-lg text-gray-500">Aucune annonce trouvée</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                                {data?.data.map((announcement: any) => {
                                    // Utiliser priceDisplay si disponible (depuis l'exemple fourni)
                                    const displayPrice = announcement.priceDisplay?.displayPrice || announcement.price || 0;
                                    const category = announcement.category;
                                    const seller = announcement.seller;

                                    return (
                                        <div key={announcement.id} className="shadow-xl card bg-base-100">
                                            <figure className="relative h-48">
                                                {announcement.images && announcement.images.length > 0 && announcement.images[0] ? (
                                                    <Image
                                                        src={announcement.images[0]}
                                                        alt={announcement.title}
                                                        fill
                                                        className="object-cover"
                                                        sizes="100vw"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full bg-base-200 flex items-center justify-center">
                                                        <span className="text-base-content/50 text-sm">Aucune image</span>
                                                    </div>
                                                )}
                                                {/* Menu dropdown 3 points en haut à droite */}
                                                <div className="absolute top-2 right-2 dropdown dropdown-end">
                                                    <label tabIndex={0} className="btn btn-circle btn-sm btn-ghost bg-base-100/80 hover:bg-base-100">
                                                        <MoreVertical size={16} />
                                                    </label>
                                                    <ul tabIndex={0} className="dropdown-content z-[1] menu p-2 shadow bg-base-100 rounded-box w-52">
                                                        <li>
                                                            <a onClick={() => openEditModal(announcement.id)}>
                                                                <Pencil size={16} />
                                                                Modifier
                                                            </a>
                                                        </li>
                                                        <li>
                                                            <a onClick={() => handleSuspend(announcement.id)} className="text-warning">
                                                                <AlertTriangle size={16} />
                                                                Suspendre
                                                            </a>
                                                        </li>
                                                        <li>
                                                            <a onClick={() => handleBan(announcement.id)} className="text-error">
                                                                <Ban size={16} />
                                                                Bannir
                                                            </a>
                                                        </li>
                                                        <li>
                                                            <a onClick={() => handleDelete(announcement.id)} className="text-error">
                                                                <Trash2 size={16} />
                                                                Supprimer
                                                            </a>
                                                        </li>
                                                    </ul>
                                                </div>
                                                <div className="absolute bottom-2 right-2">
                                                    <span className="badge badge-primary badge-lg">
                                                        {displayPrice.toLocaleString()} {getCurrencyDisplayLabel(announcement.currency)}
                                                    </span>
                                                </div>
                                            </figure>
                                            <div className="card-body">
                                                <h2 className="card-title line-clamp-1 text-sm">{announcement.title}</h2>
                                                <p className="text-xs text-base-content/70 line-clamp-2">{announcement.description}</p>
                                                {category && (
                                                    <div className="badge badge-ghost badge-sm mt-1">
                                                        {category.name}
                                                    </div>
                                                )}
                                                <div className="flex items-center mt-2 text-xs text-base-content/60">
                                                    <span>{announcement.city}{announcement.district ? `, ${announcement.district}` : ''}</span>
                                                    <span className="mx-2">•</span>
                                                    <span>{new Date(announcement.createdAt).toLocaleDateString()}</span>
                                                </div>
                                                {seller && (
                                                    <div className="flex items-center gap-2 mt-1 text-xs text-base-content/60">
                                                        <span>Par {seller.username || seller.email}</span>
                                                        {seller.rateCount > 0 && (
                                                            <span className="badge badge-xs">
                                                                ⭐ {seller.rate.toFixed(1)} ({seller.rateCount})
                                                            </span>
                                                        )}
                                                    </div>
                                                )}
                                                <div className="flex items-center gap-2 mt-2 text-xs">
                                                    <span className="badge badge-ghost badge-xs">
                                                        {announcement.condition}
                                                    </span>
                                                    {announcement.stockQuantity > 0 && (
                                                        <span className="badge badge-success badge-xs">
                                                            Stock: {announcement.stockQuantity}
                                                        </span>
                                                    )}
                                                    {announcement.viewCount > 0 && (
                                                        <span className="text-base-content/50">
                                                            👁️ {announcement.viewCount}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="justify-end mt-4 card-actions">
                                                    <button
                                                        className="btn btn-circle btn-sm btn-ghost"
                                                        onClick={() => openViewModal(announcement)}
                                                    >
                                                        <Eye size={16} />
                                                    </button>
                                                    <button
                                                        className="btn btn-circle btn-sm btn-ghost"
                                                        onClick={() => openEditModal(announcement.id)}
                                                    >
                                                        <Pencil size={16} />
                                                    </button>
                                                    <button
                                                        className="btn btn-circle btn-sm btn-ghost text-error"
                                                        onClick={() => handleDelete(announcement.id)}
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {/* Pagination : ne pas utiliser data.total && ... car quand total=0 React affiche "0" */}
                        {(data?.total ?? 0) > pageSize ? (
                            <div className="flex justify-center mt-6">
                                <Pagination
                                    current={page}
                                    total={data?.total ?? 0}
                                    pageSize={pageSize}
                                    onChange={setPage}
                                />
                            </div>
                        ) : null}
                    </div>
                </div>
            </div>

            {/* Modal pour voir les détails d'une annonce avec carousel d'images */}
            <dialog id="view_announcement_modal" className="modal" style={{ zIndex: 50 }}>
                <div className="modal-box flex flex-col max-h-[90vh] p-0 max-w-4xl">
                    <div className="flex-none flex items-center justify-between gap-2 px-6 pt-6 pb-4 border-b border-base-300">
                        <h3 className="text-lg font-bold truncate pr-10">{selectedAnnouncement?.title ?? 'Détail annonce'}</h3>
                        <form method="dialog">
                            <button type="button" className="btn btn-sm btn-circle btn-ghost" onClick={closeViewModal}>
                                <X size={18} />
                            </button>
                        </form>
                    </div>
                    {selectedAnnouncement && (
                        <>
                            <div className="flex-1 min-h-0 overflow-y-auto scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200 px-6 py-4">
                            {/* Carousel d'images avec DaisyUI */}
                            {selectedAnnouncement.images && selectedAnnouncement.images.length > 0 ? (
                                <>
                                    <div className="carousel carousel-center w-full mb-4 bg-base-200 rounded-lg">
                                        {selectedAnnouncement.images.map((image: string, index: number) => (
                                            <div key={index} id={`slide-${index}`} className="carousel-item relative w-full">
                                                <Image
                                                    src={image}
                                                    alt={`${selectedAnnouncement.title} - Image ${index + 1}`}
                                                    width={800}
                                                    height={400}
                                                    className="w-full object-cover"
                                                    style={{ maxHeight: '400px' }}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                    {/* Navigation du carousel */}
                                    {selectedAnnouncement.images.length > 1 && (
                                        <div className="flex justify-center w-full py-2 gap-2">
                                            {selectedAnnouncement.images.map((_: string, index: number) => (
                                                <a
                                                    key={index}
                                                    href={`#slide-${index}`}
                                                    className="btn btn-xs"
                                                >
                                                    {index + 1}
                                                </a>
                                            ))}
                                        </div>
                                    )}
                                </>
                            ) : (
                                <div className="w-full h-64 bg-base-200 rounded-lg flex items-center justify-center mb-4">
                                    <span className="text-base-content/50">Aucune image</span>
                                </div>
                            )}

                            {/* Détails de l'annonce */}
                            <div className="mt-4 space-y-4">
                                <div className="rounded-xl border border-base-300 bg-base-100 p-4">
                                    <div className="flex items-start justify-between gap-4">
                                        <div>
                                            <p className="text-sm font-semibold">Prix affiché</p>
                                            <p className="text-2xl font-bold text-primary">
                                                {((selectedAnnouncement as any).priceDisplay?.displayPrice || selectedAnnouncement.price || 0).toLocaleString()} {getCurrencyDisplayLabel(selectedAnnouncement.currency)}
                                            </p>
                                            <p className="mt-1 text-xs text-base-content/60">
                                                Mode : {(selectedAnnouncement as any).priceDisplay?.priceDisplayMode === 'with_commission'
                                                    ? 'prix final acheteur'
                                                    : 'prix vendeur'}
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="badge badge-ghost">{(selectedAnnouncement as any).category?.name || 'Sans catégorie'}</span>
                                            <span className="badge badge-outline">{selectedAnnouncement.condition}</span>
                                            <span className="badge badge-success">Stock: {selectedAnnouncement.stockQuantity || 0}</span>
                                        </div>
                                    </div>

                                    <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
                                        <div className="rounded-lg border border-base-200 bg-base-100 p-3">
                                            <div className="mb-1 text-[11px] uppercase tracking-wide opacity-60">Prix saisi</div>
                                            <div className="font-medium">
                                                {(((selectedAnnouncement as any).priceDisplay?.originalPrice ?? selectedAnnouncement.price) || 0).toLocaleString()} {getCurrencyDisplayLabel(selectedAnnouncement.currency)}
                                            </div>
                                        </div>
                                        <div className="rounded-lg border border-base-200 bg-base-100 p-3">
                                            <div className="mb-1 text-[11px] uppercase tracking-wide opacity-60">Après remise</div>
                                            <div className="font-medium">
                                                {(((selectedAnnouncement as any).priceDisplay?.discountedInputPrice ?? selectedAnnouncement.price) || 0).toLocaleString()} {getCurrencyDisplayLabel(selectedAnnouncement.currency)}
                                            </div>
                                        </div>
                                        <div className="rounded-lg border border-base-200 bg-base-100 p-3">
                                            <div className="mb-1 text-[11px] uppercase tracking-wide opacity-60">Commission plateforme</div>
                                            <div className="font-medium">
                                                {(((selectedAnnouncement as any).priceDisplay?.commission ?? 0) || 0).toLocaleString()} {getCurrencyDisplayLabel(selectedAnnouncement.currency)}
                                            </div>
                                        </div>
                                        <div className="rounded-lg border border-base-200 bg-base-100 p-3">
                                            <div className="mb-1 text-[11px] uppercase tracking-wide opacity-60">Net vendeur</div>
                                            <div className="font-medium">
                                                {(((selectedAnnouncement as any).priceDisplay?.sellerReceives ?? selectedAnnouncement.price) || 0).toLocaleString()} {getCurrencyDisplayLabel(selectedAnnouncement.currency)}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    <div className="rounded-xl border border-base-300 bg-base-100 p-4">
                                        <p className="mb-3 text-sm font-semibold">Informations commerciales</p>
                                        <div className="grid grid-cols-2 gap-3 text-sm">
                                            <div>
                                                <p className="text-base-content/60">Vendeur</p>
                                                <p>{selectedAnnouncement.seller?.username || selectedAnnouncement.seller?.email || '-'}</p>
                                            </div>
                                            <div>
                                                <p className="text-base-content/60">Catégorie</p>
                                                <p>{(selectedAnnouncement as any).category?.name || '-'}</p>
                                            </div>
                                            <div>
                                                <p className="text-base-content/60">Marque</p>
                                                <p>{selectedAnnouncement.brand || '-'}</p>
                                            </div>
                                            <div>
                                                <p className="text-base-content/60">Remise</p>
                                                <p>{(selectedAnnouncement.discount || 0).toLocaleString()} {getCurrencyDisplayLabel(selectedAnnouncement.currency)}</p>
                                            </div>
                                            <div>
                                                <p className="text-base-content/60">Créée le</p>
                                                <p>{new Date(selectedAnnouncement.createdAt).toLocaleString()}</p>
                                            </div>
                                            <div>
                                                <p className="text-base-content/60">Mise à jour</p>
                                                <p>{new Date(selectedAnnouncement.updatedAt).toLocaleString()}</p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="rounded-xl border border-base-300 bg-base-100 p-4">
                                        <p className="mb-3 text-sm font-semibold">Logistique</p>
                                        <div className="grid grid-cols-2 gap-3 text-sm">
                                            <div>
                                                <p className="text-base-content/60">Localisation</p>
                                                <p>{selectedAnnouncement.city}{selectedAnnouncement.district ? `, ${selectedAnnouncement.district}` : ''}</p>
                                            </div>
                                            <div>
                                                <p className="text-base-content/60">Adresse de dépôt</p>
                                                <p>{selectedAnnouncement.depositAddressId ? 'Renseignée' : '-'}</p>
                                            </div>
                                            <div>
                                                <p className="text-base-content/60">Poids</p>
                                                <p>{selectedAnnouncement.weightGrams != null ? `${selectedAnnouncement.weightGrams} g` : '-'}</p>
                                            </div>
                                            <div>
                                                <p className="text-base-content/60">Longueur</p>
                                                <p>{selectedAnnouncement.lengthCm != null ? `${selectedAnnouncement.lengthCm} cm` : '-'}</p>
                                            </div>
                                            <div>
                                                <p className="text-base-content/60">Épaisseur</p>
                                                <p>{selectedAnnouncement.thicknessCm != null ? `${selectedAnnouncement.thicknessCm} cm` : '-'}</p>
                                            </div>
                                            <div>
                                                <p className="text-base-content/60">Livraison</p>
                                                <div className="flex flex-wrap gap-2">
                                                    {selectedAnnouncement.freeDelivery && <span className="badge badge-success badge-sm">Livraison gratuite</span>}
                                                    {selectedAnnouncement.acceptHandDelivery && <span className="badge badge-info badge-sm">Remise en main propre</span>}
                                                    {!selectedAnnouncement.freeDelivery && !selectedAnnouncement.acceptHandDelivery && <span>-</span>}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="rounded-xl border border-base-300 bg-base-100 p-4">
                                    <p className="mb-3 text-sm font-semibold">Activité et visibilité</p>
                                    <div className="grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
                                        <div>
                                            <p className="text-base-content/60">Vues</p>
                                            <p>{(selectedAnnouncement.viewCount || 0).toLocaleString()}</p>
                                        </div>
                                        <div>
                                            <p className="text-base-content/60">Interactions</p>
                                            <p>{(selectedAnnouncement.interactionCount || 0).toLocaleString()}</p>
                                        </div>
                                        <div>
                                            <p className="text-base-content/60">Ajouts panier</p>
                                            <p>{(selectedAnnouncement.cartCount || 0).toLocaleString()}</p>
                                        </div>
                                        <div>
                                            <p className="text-base-content/60">Favori</p>
                                            <p>{selectedAnnouncement.isFavorite ? 'Oui' : 'Non'}</p>
                                        </div>
                                        <div>
                                            <p className="text-base-content/60">Promo active</p>
                                            <p>{selectedAnnouncement.hasActivePromotion ? 'Oui' : 'Non'}</p>
                                        </div>
                                        <div>
                                            <p className="text-base-content/60">Tags</p>
                                            <div className="flex flex-wrap gap-1">
                                                {Array.isArray(selectedAnnouncement.tags) && selectedAnnouncement.tags.length > 0 ? selectedAnnouncement.tags.map((tag: string) => (
                                                    <span key={tag} className="badge badge-ghost badge-sm">{tag}</span>
                                                )) : <span>-</span>}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {selectedAnnouncement.description && (
                                <div className="mt-4">
                                    <p className="text-sm font-semibold mb-2">Description</p>
                                    <p className="text-sm">{selectedAnnouncement.description}</p>
                                </div>
                            )}

                            {selectedAnnouncement.fullDescription && (
                                <div className="mt-4">
                                    <p className="text-sm font-semibold mb-2">Description complète</p>
                                    <div
                                        className="text-sm [&_p]:my-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:link [&_strong]:font-bold"
                                        dangerouslySetInnerHTML={{ __html: selectedAnnouncement.fullDescription }}
                                    />
                                </div>
                            )}
                            </div>
                        </>
                    )}
                    <div className="flex-none border-t border-base-300 px-6 py-4">
                        <form method="dialog">
                            <button type="button" className="btn" onClick={closeViewModal}>Fermer</button>
                        </form>
                    </div>
                </div>
            </dialog>

            {/* Modal pour créer une annonce */}
            <dialog id="create_announcement_modal" className="modal" style={{ zIndex: 50 }}>
                <div className="modal-box flex flex-col max-h-[90vh] p-0 max-w-3xl">
                    <div className="flex-none flex items-center justify-between gap-2 px-6 pt-6 pb-4 border-b border-base-300">
                        <h3 className="text-lg font-bold">Créer une annonce</h3>
                        <form method="dialog">
                            <button type="button" className="btn btn-sm btn-circle btn-ghost" onClick={closeCreateModal}>
                                <X size={18} />
                            </button>
                        </form>
                    </div>
                    <div className="flex-1 min-h-0 flex flex-col">
                    <CreateAnnouncementForm
                        onSuccess={() => {
                            closeCreateModal();
                            refetch();
                        }}
                        onCancel={closeCreateModal}
                    />
                    </div>
                </div>
            </dialog>

            {/* Modal pour modifier une annonce */}
            <dialog id="edit_announcement_modal" className="modal" style={{ zIndex: 50 }}>
                <div className="modal-box flex flex-col max-h-[90vh] p-0 max-w-3xl">
                    <div className="flex-none flex items-center justify-between gap-2 px-6 pt-6 pb-4 border-b border-base-300">
                        <h3 className="text-lg font-bold">Modifier l'annonce</h3>
                        <form method="dialog">
                            <button type="button" className="btn btn-sm btn-circle btn-ghost" onClick={closeEditModal}>
                                <X size={18} />
                            </button>
                        </form>
                    </div>
                    <div className="flex-1 min-h-0 flex flex-col">
                    {announcementToEdit && (
                        <CreateAnnouncementForm
                            announcement={announcementToEdit}
                            onSuccess={() => {
                                closeEditModal();
                                refetch();
                            }}
                            onCancel={closeEditModal}
                        />
                    )}
                    </div>
                </div>
            </dialog>

            <ConfirmDialog
                open={!!announcementToDelete}
                title="Confirmer la suppression"
                message={
                    <>
                        Cette annonce sera supprimée.
                        Cette action est destructive.
                    </>
                }
                confirmLabel="Supprimer l’annonce"
                onCancel={() => setAnnouncementToDelete(null)}
                onConfirm={confirmDeleteAnnouncement}
            />

        </MainLayout>
    );
};

export default AnnouncementsPage;
