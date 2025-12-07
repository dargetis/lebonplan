// Version à copier
// src/app/[locale]/announcements/page.tsx
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import { CrudFilters, useList, useCustom, useDelete, useUpdate, useCreate, useCustomMutation } from '@refinedev/core';
import { translations } from '@/utils/i18n';
import { MainLayout } from '@/components/layout/main-layout';
import { SearchBar } from '@/components/ui/search-bar';
import { AnnouncementFilters, AnnouncementFilters as FiltersType } from '@/components/ui/announcement-filters';
import { Pagination } from '@/components/ui/pagination';
import { Pencil, Trash2, Eye, MoreVertical, Ban, AlertTriangle, Plus, FolderPlus, X } from 'lucide-react';
import Image from 'next/image';
import { Announcement } from '@/models';
import { ANNOUNCEMENTS_SERVICE_URL } from '@/config/services';
import { axiosInstance } from '@/utils/axios-instance';

// Composant pour le formulaire de création/édition d'annonce
interface CreateAnnouncementFormProps {
    onSuccess: () => void;
    onCancel: () => void;
    onOpenCreateCategory?: () => void;
    announcement?: any; // Si présent, c'est une édition
}

const CreateAnnouncementForm: React.FC<CreateAnnouncementFormProps> = ({ onSuccess, onCancel, onOpenCreateCategory, announcement }) => {
    const { locale = 'fr' } = useParams();
    const isEditMode = !!announcement;
    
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
        freeDelivery: announcement?.freeDelivery || false,
        acceptHandDelivery: announcement?.acceptHandDelivery || false,
        tags: announcement?.tags?.join(', ') || '',
    });
    const [images, setImages] = useState<File[]>([]);
    const [existingImages, setExistingImages] = useState<string[]>(announcement?.images || []);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Récupérer les catégories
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

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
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
            formDataToSend.append('depositAddressId', formData.depositAddressId);
            formDataToSend.append('freeDelivery', String(formData.freeDelivery));
            formDataToSend.append('acceptHandDelivery', String(formData.acceptHandDelivery));
            if (formData.tags) {
                const tagsArray = formData.tags.split(',').map(t => t.trim()).filter(t => t);
                tagsArray.forEach(tag => formDataToSend.append('tags[]', tag));
            }

            // Ajouter les nouvelles images
            images.forEach((image) => {
                formDataToSend.append('images', image);
            });

            if (isEditMode && announcement?.id) {
                // Mode édition : utiliser PATCH
                await axiosInstance.patch(`${ANNOUNCEMENTS_SERVICE_URL}/announcements/${announcement.id}`, formDataToSend, {
                    headers: {
                        'Content-Type': 'multipart/form-data',
                    },
                });
            } else {
                // Mode création : utiliser POST
                await axiosInstance.post(`${ANNOUNCEMENTS_SERVICE_URL}/announcements`, formDataToSend, {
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
        <form onSubmit={handleSubmit} className="space-y-6">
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
                            <select
                                className="select select-bordered flex-1"
                                value={formData.categoryId}
                                onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                                required
                            >
                                <option value="">Sélectionner une catégorie</option>
                                {allCategories.map((cat) => (
                                    <option key={cat.id} value={cat.id}>
                                        {cat.name}
                                    </option>
                                ))}
                            </select>
                            <button
                                type="button"
                                className="btn btn-outline btn-primary"
                                onClick={() => onOpenCreateCategory?.()}
                                title="Créer une nouvelle catégorie"
                            >
                                <FolderPlus size={18} />
                            </button>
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
                        <label className="label">
                            <span className="label-text">Description complète</span>
                        </label>
                        <textarea
                            className="textarea textarea-bordered w-full"
                            value={formData.fullDescription}
                            onChange={(e) => setFormData({ ...formData, fullDescription: e.target.value })}
                            rows={4}
                            placeholder="Description détaillée avec tous les détails du produit"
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
                            onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                            required
                            placeholder="0.00"
                        />
                    </div>

                    <div className="form-control w-full">
                        <label className="label">
                            <span className="label-text">Remise (%)</span>
                        </label>
                        <input
                            type="number"
                            step="0.01"
                            min="0"
                            max="100"
                            className="input input-bordered w-full"
                            value={formData.discount}
                            onChange={(e) => setFormData({ ...formData, discount: e.target.value })}
                            placeholder="0"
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
                            <span className="label-text">ID Adresse de dépôt *</span>
                        </label>
                        <input
                            type="text"
                            className="input input-bordered w-full"
                            value={formData.depositAddressId}
                            onChange={(e) => setFormData({ ...formData, depositAddressId: e.target.value })}
                            required
                            placeholder="Ex: addr-uuid-123"
                        />
                        <label className="label">
                            <span className="label-text-alt">Identifiant de l'adresse de dépôt du vendeur</span>
                        </label>
                    </div>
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
                            className="select select-bordered w-full"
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

            {/* Actions */}
            <div className="flex justify-end gap-2 pt-4 border-t">
                <button type="button" className="btn btn-ghost" onClick={onCancel}>
                    Annuler
                </button>
                <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                    {isSubmitting ? (
                        <>
                            <span className="loading loading-spinner"></span>
                            Création...
                        </>
                    ) : (
                        <>
                            <Plus size={18} />
                            Créer l'annonce
                        </>
                    )}
                </button>
            </div>
        </form>
    );
};

const AnnouncementsPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [searchText, setSearchText] = useState('');
    const [page, setPage] = useState(1);
    const [pageSize] = useState(12);
    const [filters, setFilters] = useState<Partial<FiltersType>>({});
    const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null);
    const [isViewModalOpen, setIsViewModalOpen] = useState(false);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isCreateCategoryModalOpen, setIsCreateCategoryModalOpen] = useState(false);
    const [categoryFormData, setCategoryFormData] = useState({
        name: '',
        description: '',
        parentId: '',
    });
    const [categoryImage, setCategoryImage] = useState<File | null>(null);
    const [isCreatingCategory, setIsCreatingCategory] = useState(false);
    const [selectedCategoryIdAfterCreation, setSelectedCategoryIdAfterCreation] = useState<string | null>(null);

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

        // Filtre de catégorie
        if (filters.categoryIds && filters.categoryIds.length > 0) {
            filterList.push({
                field: 'categoryId',
                operator: 'eq',
                value: filters.categoryIds[0],
            });
        }

        // Filtre de prix
        if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
            filterList.push({
                field: 'price',
                operator: 'between',
                value: [filters.minPrice || 0, filters.maxPrice || 1000000],
            });
        }

        // Note: Le filtre de statut (activeFilter) n'est pas supporté par l'API
        // Il faudrait le gérer côté frontend après récupération des données
        // Pour l'instant, on l'ignore

        return filterList;
    }, [searchText, filters]);

    // Note: L'API des annonces ne supporte pas les sorters
    // Le tri est toujours par createdAt desc côté backend

    // Récupération des annonces via useList
    const {
        result,
        query: {
            isLoading,
            refetch,
        },
    } = useList<Announcement>({
        resource: "announcements",
        pagination: {
            currentPage: page,
            pageSize,
        },
        filters: crudFilters,
        // Pas de sorters car l'API ne les supporte pas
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

    // Hooks pour les mutations
    const { mutate: deleteAnnouncement } = useDelete();
    const { mutate: updateAnnouncement } = useUpdate();
    const { mutate: createAnnouncement } = useCreate();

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
    const openEditModal = (id: string) => {
        console.log("Edit announcement:", id);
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

    // Ouvrir la modale de création de catégorie
    const openCreateCategoryModal = () => {
        setIsCreateCategoryModalOpen(true);
        const modal = document.getElementById('create_category_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    // Fermer la modale de création de catégorie
    const closeCreateCategoryModal = () => {
        setIsCreateCategoryModalOpen(false);
        setCategoryFormData({ name: '', description: '', parentId: '' });
        setCategoryImage(null);
        setSelectedCategoryIdAfterCreation(null);
        const modal = document.getElementById('create_category_modal') as HTMLDialogElement;
        if (modal) modal.close();
    };

    // Créer une catégorie
    const handleCreateCategory = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsCreatingCategory(true);

        try {
            const formDataToSend = new FormData();
            formDataToSend.append('name', categoryFormData.name);
            if (categoryFormData.description) {
                formDataToSend.append('description', categoryFormData.description);
            }
            if (categoryFormData.parentId) {
                formDataToSend.append('parentId', categoryFormData.parentId);
            }
            if (categoryImage) {
                formDataToSend.append('image', categoryImage);
            }

            const response = await axiosInstance.post(
                `${ANNOUNCEMENTS_SERVICE_URL}/categories`,
                formDataToSend,
                {
                    headers: {
                        'Content-Type': 'multipart/form-data',
                    },
                }
            );

            // Rafraîchir la liste des catégories
            await refetchCategories();

            // Stocker l'ID de la catégorie créée pour la sélectionner dans le formulaire
            if (response.data?.data?.id) {
                setSelectedCategoryIdAfterCreation(response.data.data.id);
            }

            // Réinitialiser le formulaire
            setCategoryFormData({ name: '', description: '', parentId: '' });
            setCategoryImage(null);
            closeCreateCategoryModal();
        } catch (error: any) {
            console.error('Erreur lors de la création de la catégorie:', error);
            alert(error.response?.data?.message || 'Erreur lors de la création de la catégorie');
        } finally {
            setIsCreatingCategory(false);
        }
    };

    // Supprimer une annonce
    const handleDelete = (id: string) => {
        if (window.confirm('Êtes-vous sûr de vouloir supprimer cette annonce ?')) {
            deleteAnnouncement(
                {
                    resource: "announcements",
                    id,
                },
                {
                    onSuccess: () => {
                        refetch();
                    },
                    onError: (error) => {
                        console.error('Erreur lors de la suppression:', error);
                        alert('Erreur lors de la suppression de l\'annonce');
                    },
                }
            );
        }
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
                        <button
                            className="btn btn-outline btn-primary"
                            onClick={openCreateCategoryModal}
                        >
                            <FolderPlus size={18} />
                            Créer une catégorie
                        </button>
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
                                                        {displayPrice.toLocaleString()} {announcement.currency || 'FCFA'}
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

                        {/* Pagination */}
                        {data && data.total && data.total > pageSize && (
                            <div className="flex justify-center mt-6">
                                <Pagination
                                    current={page}
                                    total={data.total}
                                    pageSize={pageSize}
                                    onChange={setPage}
                                />
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Modal pour voir les détails d'une annonce avec carousel d'images */}
            <dialog id="view_announcement_modal" className="modal">
                <div className="modal-box max-w-4xl">
                    <form method="dialog">
                        <button
                            className="btn btn-sm btn-circle btn-ghost absolute right-2 top-2"
                            onClick={closeViewModal}
                        >
                            <X size={18} />
                        </button>
                    </form>
                    {selectedAnnouncement && (
                        <>
                            <h3 className="text-lg font-bold mb-4">{selectedAnnouncement.title}</h3>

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
                            <div className="grid grid-cols-2 gap-4 mt-4">
                                <div>
                                    <p className="text-sm font-semibold">Prix</p>
                                    <p className="text-lg font-bold text-primary">
                                        {((selectedAnnouncement as any).priceDisplay?.displayPrice || selectedAnnouncement.price || 0).toLocaleString()} {selectedAnnouncement.currency || 'FCFA'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">Catégorie</p>
                                    <p>{(selectedAnnouncement as any).category?.name || '-'}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">Ville</p>
                                    <p>{selectedAnnouncement.city}{selectedAnnouncement.district ? `, ${selectedAnnouncement.district}` : ''}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">État</p>
                                    <p>{selectedAnnouncement.condition}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">Stock</p>
                                    <p>{selectedAnnouncement.stockQuantity || 0}</p>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold">Vendeur</p>
                                    <p>{selectedAnnouncement.seller?.username || selectedAnnouncement.seller?.email || '-'}</p>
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
                                    <p className="text-sm">{selectedAnnouncement.fullDescription}</p>
                                </div>
                            )}
                        </>
                    )}
                    <div className="modal-action">
                        <form method="dialog">
                            <button className="btn" onClick={closeViewModal}>Fermer</button>
                        </form>
                    </div>
                </div>
            </dialog>

            {/* Modal pour créer une annonce */}
            <dialog id="create_announcement_modal" className="modal">
                <div className="modal-box max-w-3xl max-h-[90vh] overflow-y-auto">
                    <form method="dialog">
                        <button
                            className="btn btn-sm btn-circle btn-ghost absolute right-2 top-2"
                            onClick={closeCreateModal}
                        >
                            <X size={18} />
                        </button>
                    </form>
                    <h3 className="text-lg font-bold mb-4">Créer une annonce</h3>
                    <CreateAnnouncementForm
                        onSuccess={() => {
                            closeCreateModal();
                            refetch();
                        }}
                        onCancel={closeCreateModal}
                        onOpenCreateCategory={openCreateCategoryModal}
                    />
                </div>
            </dialog>

            {/* Modal de création de catégorie */}
            <dialog id="create_category_modal" className="modal">
                <div className="modal-box">
                    <form method="dialog">
                        <button
                            className="btn btn-sm btn-circle btn-ghost absolute right-2 top-2"
                            onClick={closeCreateCategoryModal}
                        >
                            <X size={18} />
                        </button>
                    </form>
                    <h3 className="font-bold text-lg mb-4">Créer une nouvelle catégorie</h3>
                    <form onSubmit={handleCreateCategory} className="space-y-4">
                        <div className="form-control w-full">
                            <label className="label">
                                <span className="label-text">Nom de la catégorie *</span>
                            </label>
                            <input
                                type="text"
                                className="input input-bordered w-full"
                                value={categoryFormData.name}
                                onChange={(e) => setCategoryFormData({ ...categoryFormData, name: e.target.value })}
                                required
                                placeholder="Ex: Électronique"
                            />
                        </div>

                        <div className="form-control w-full">
                            <label className="label">
                                <span className="label-text">Description</span>
                            </label>
                            <textarea
                                className="textarea textarea-bordered w-full"
                                value={categoryFormData.description}
                                onChange={(e) => setCategoryFormData({ ...categoryFormData, description: e.target.value })}
                                rows={3}
                                placeholder="Description de la catégorie (optionnel)"
                            />
                        </div>

                        <div className="form-control w-full">
                            <label className="label">
                                <span className="label-text">Catégorie parente</span>
                            </label>
                            <select
                                className="select select-bordered w-full"
                                value={categoryFormData.parentId}
                                onChange={(e) => setCategoryFormData({ ...categoryFormData, parentId: e.target.value })}
                            >
                                <option value="">Aucune (catégorie principale)</option>
                                {allCategories.map((cat) => (
                                    <option key={cat.id} value={cat.id}>
                                        {cat.name}
                                    </option>
                                ))}
                            </select>
                            <label className="label">
                                <span className="label-text-alt">Laisser vide pour créer une catégorie principale</span>
                            </label>
                        </div>

                        <div className="form-control w-full">
                            <label className="label">
                                <span className="label-text">Image de la catégorie</span>
                            </label>
                            <input
                                type="file"
                                className="file-input file-input-bordered w-full"
                                accept="image/*"
                                onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) setCategoryImage(file);
                                }}
                            />
                            <label className="label">
                                <span className="label-text-alt">Image représentative (optionnel)</span>
                            </label>
                        </div>

                        <div className="modal-action">
                            <button
                                type="button"
                                className="btn btn-ghost"
                                onClick={closeCreateCategoryModal}
                            >
                                Annuler
                            </button>
                            <button type="submit" className="btn btn-primary" disabled={isCreatingCategory}>
                                {isCreatingCategory ? (
                                    <>
                                        <span className="loading loading-spinner"></span>
                                        Création...
                                    </>
                                ) : (
                                    <>
                                        <FolderPlus size={18} />
                                        Créer la catégorie
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>
                <form method="dialog" className="modal-backdrop">
                    <button onClick={closeCreateCategoryModal}>close</button>
                </form>
            </dialog>
        </MainLayout>
    );
};

export default AnnouncementsPage;