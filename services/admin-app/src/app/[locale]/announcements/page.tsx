// Version à copier
// src/app/[locale]/announcements/page.tsx
"use client";

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { CrudFilters, useList } from '@refinedev/core';
import { translations } from '@/utils/i18n';
import { MainLayout } from '@/components/layout/main-layout';
import { TabFilter } from '@/components/ui/tab-filter';
import { SearchBar } from '@/components/ui/search-bar';
import { Pencil, Trash2, Eye } from 'lucide-react';
import Image from 'next/image';

interface Announcement {
    id: string;
    title: string;
    description: string;
    price: number;
    condition: string;
    location: string;
    city: string;
    district: string;
    brand: string;
    stockQuantity: number;
    userId: string;
    categoryId: string;
    viewCount: number;
    interactionCount: number;
    images: string[];
    createdAt: string;
    updatedAt: string;
}

const AnnouncementsPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [searchText, setSearchText] = useState('');
    const [activeFilter, setActiveFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [pageSize] = useState(12); // Nombre d'annonces par page
    const [selectedPriceRange, setSelectedPriceRange] = useState<[number, number]>([0, 1000000]);

    // Filtres de type d'utilisateur
    const userFilterOptions = [
        { key: 'all', label: t.announcements.all },
        { key: 'active', label: t.announcements.active },
        { key: 'archived', label: t.announcements.archived },
        { key: 'suspended', label: t.announcements.suspended },
        { key: 'banned', label: t.announcements.banned },
    ];

    const filters: CrudFilters = [
        {
            field: 'price',
            operator: 'between',
            value: selectedPriceRange,
        }
    ];

    if (activeFilter !== 'all') filters.push({
        field: 'status',
        operator: 'eq',
        value: activeFilter,
    })

    // Récupération des annonces
    const {
        result: data,

        query: {
            isLoading,
            refetch
        }
    } = useList<Announcement>({
        resource: "announcements",
        pagination: {
            currentPage: page,
            pageSize,
        },
        filters,
    });

    // Rafraîchir les données lors du changement de filtre
    useEffect(() => {
        refetch();
    }, [activeFilter, selectedPriceRange, refetch]);

    // Fonction de recherche
    const handleSearch = () => {
        // Dans une implémentation réelle, il faudrait ajouter la recherche aux filtres de la requête
        console.log("Searching for:", searchText);
    };

    // Gérer le changement de la plage de prix
    const handlePriceRangeChange = (event: React.ChangeEvent<HTMLInputElement>, index: number) => {
        const value = parseInt(event.target.value);
        const newRange = [...selectedPriceRange] as [number, number];
        newRange[index] = value;
        console.log("handlePriceRangeChange", newRange, selectedPriceRange);
        setSelectedPriceRange(newRange);
    };

    // Filtrer les annonces par prix
    /* const filteredAnnouncements = data?.data.filter(announcement =>
        announcement.price >= selectedPriceRange[0] &&
        announcement.price <= selectedPriceRange[1]
    ) || []; */

    // Ouvrir la modale de visualisation d'une annonce
    const openViewModal = (id: string) => {
        // Implémentation de la visualisation d'une annonce
        console.log("View announcement:", id);
    };

    // Ouvrir la modale d'édition d'une annonce
    const openEditModal = (id: string) => {
        // Implémentation de l'édition d'une annonce
        console.log("Edit announcement:", id);
    };

    // Supprimer une annonce
    const handleDelete = (id: string) => {
        // Implémentation de la suppression d'une annonce
        console.log("Delete announcement:", id);
    };

    return (
        <MainLayout translations={t}>
            <div className="flex flex-col space-y-6">
                <h1 className="text-2xl font-bold">{t.announcements.title}</h1>

                {/* Barre de recherche et filtres */}
                <div className="grid items-center grid-cols-1 gap-4 md:grid-cols-3">
                    <div className="md:col-span-2">
                        <TabFilter
                            options={userFilterOptions}
                            value={activeFilter}
                            onChange={setActiveFilter}
                        />
                    </div>
                    <div className="md:col-span-1">
                        <SearchBar
                            value={searchText}
                            onChange={setSearchText}
                            onSearch={handleSearch}
                            placeholder={t.common.search}
                        />
                    </div>
                </div>

                {/* Filtres avancés */}
                <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
                    <div className="p-4 shadow-xl card bg-base-100 h-fit">
                        <h3 className="mb-4 font-semibold">{t.announcements.filters}</h3>

                        <div className="divider">{t.announcements.sortByDate}</div>
                        <div className="form-control">
                            <label className="flex gap-2 cursor-pointer">
                                <input type="radio" name="sortDate" className="radio" defaultChecked />
                                <span>{t.announcements.mostRecent}</span>
                            </label>
                        </div>
                        <div className="form-control">
                            <label className="flex gap-2 cursor-pointer">
                                <input type="radio" name="sortDate" className="radio" />
                                <span>{t.announcements.oldest}</span>
                            </label>
                        </div>

                        <div className="divider">{t.announcements.sortByPrice}</div>
                        <div className="form-control">
                            <label className="flex gap-2 cursor-pointer">
                                <input type="radio" name="sortPrice" className="radio" defaultChecked />
                                <span>{t.announcements.mostExpensive}</span>
                            </label>
                        </div>
                        <div className="form-control">
                            <label className="flex gap-2 cursor-pointer">
                                <input type="radio" name="sortPrice" className="radio" />
                                <span>{t.announcements.cheapest}</span>
                            </label>
                        </div>

                        <div className="divider">{t.announcements.categories}</div>
                        <div className="form-control">
                            <label className="flex gap-2 cursor-pointer">
                                <input type="checkbox" className="checkbox" defaultChecked />
                                <span>Électronique</span>
                            </label>
                        </div>
                        <div className="form-control">
                            <label className="flex gap-2 cursor-pointer">
                                <input type="checkbox" className="checkbox" defaultChecked />
                                <span>Téléphones & Accessoires</span>
                            </label>
                        </div>
                        <div className="form-control">
                            <label className="flex gap-2 cursor-pointer">
                                <input type="checkbox" className="checkbox" defaultChecked />
                                <span>Automobile</span>
                            </label>
                        </div>
                        <div className="form-control">
                            <label className="flex gap-2 cursor-pointer">
                                <input type="checkbox" className="checkbox" defaultChecked />
                                <span>Vêtements</span>
                            </label>
                        </div>
                        <div className="form-control">
                            <label className="flex gap-2 cursor-pointer">
                                <input type="checkbox" className="checkbox" defaultChecked />
                                <span>Chaussures</span>
                            </label>
                        </div>
                        <div className="form-control">
                            <label className="flex gap-2 cursor-pointer">
                                <input type="checkbox" className="checkbox" defaultChecked />
                                <span>Cosmétiques</span>
                            </label>
                        </div>
                        <button className="btn btn-sm btn-link">{t.announcements.showAll}</button>

                        <div className="divider">{t.announcements.itemCondition}</div>
                        <div className="form-control">
                            <label className="flex gap-2 cursor-pointer">
                                <input type="checkbox" className="checkbox" defaultChecked />
                                <span>{t.announcements.all}</span>
                            </label>
                        </div>
                        <div className="form-control">
                            <label className="flex gap-2 cursor-pointer">
                                <input type="checkbox" className="checkbox" />
                                <span>{t.announcements.new}</span>
                            </label>
                        </div>
                        <div className="form-control">
                            <label className="flex gap-2 cursor-pointer">
                                <input type="checkbox" className="checkbox" />
                                <span>{t.announcements.used}</span>
                            </label>
                        </div>
                        <div className="form-control">
                            <label className="flex gap-2 cursor-pointer">
                                <input type="checkbox" className="checkbox" />
                                <span>{t.announcements.vintage}</span>
                            </label>
                        </div>

                        <div className="divider">{t.announcements.filterByPrice}</div>
                        <div className="form-control">
                            <label className="text-xs label">
                                <span className="label-text">Min: {selectedPriceRange[0].toLocaleString()} FCFA</span>
                                <span className="label-text">Max: {selectedPriceRange[1].toLocaleString()} FCFA</span>
                            </label>
                            <input
                                type="range"
                                min="0"
                                max="1000000"
                                value={selectedPriceRange[0]}
                                onChange={(e) => handlePriceRangeChange(e, 0)}
                                className="range range-xs range-primary"
                            />
                            <input
                                type="range"
                                min="0"
                                max="1000000"
                                value={selectedPriceRange[1]}
                                onChange={(e) => handlePriceRangeChange(e, 1)}
                                className="range range-xs range-primary"
                            />
                        </div>

                        <div className="mt-4">
                            <button className="btn btn-outline btn-sm">{t.announcements.clearFilters}</button>
                        </div>
                    </div>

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
                                {data?.data.map((announcement) => (
                                    <div key={announcement.id} className="shadow-xl card bg-base-100">
                                        <figure className="relative h-48">
                                            <Image
                                                src={announcement.images[0] || "/placeholder-image.jpg"}
                                                alt={announcement.title}
                                                fill
                                                className="object-cover"
                                                sizes="100vw"
                                                priority // optional, only if the image is above the fold
                                            />
                                            <div className="absolute bottom-2 right-2">
                                                <span className="badge badge-primary badge-lg">
                                                    {announcement.price.toLocaleString()} FCFA
                                                </span>
                                            </div>
                                        </figure>
                                        <div className="card-body">
                                            <h2 className="card-title line-clamp-1">{announcement.title}</h2>
                                            <p className="text-sm text-gray-600 line-clamp-2">{announcement.description}</p>
                                            <div className="flex items-center mt-2 text-sm text-gray-500">
                                                <span>{announcement.location}</span>
                                                <span className="mx-2">•</span>
                                                <span>{new Date(announcement.createdAt).toLocaleDateString()}</span>
                                            </div>
                                            <div className="justify-end mt-4 card-actions">
                                                <button
                                                    className="btn btn-circle btn-sm btn-ghost"
                                                    onClick={() => openViewModal(announcement.id)}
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
                                ))}
                            </div>
                        )}

                        {/* Pagination */}
                        {data && data.total && data.total > pageSize && (
                            <div className="flex justify-center mt-6">
                                <div className="join">
                                    {Array.from({ length: Math.ceil((data.total || 0) / pageSize) }).map((_, i) => (
                                        <button
                                            key={i}
                                            className={`join-item btn ${page === i + 1 ? 'btn-active' : ''}`}
                                            onClick={() => setPage(i + 1)}
                                        >
                                            {i + 1}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Modal pour voir/éditer une annonce - utiliser DaisyUI modal */}
            <dialog id="announcement_modal" className="modal">
                <div className="modal-box">
                    <h3 className="text-lg font-bold">Détails de l&apos;annonce</h3>
                    <p className="py-4">Contenu de la modale...</p>
                    <div className="modal-action">
                        <form method="dialog">
                            <button className="btn">Fermer</button>
                        </form>
                    </div>
                </div>
            </dialog>
        </MainLayout>
    );
};

export default AnnouncementsPage;