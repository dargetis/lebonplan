// Version à copier
// src/app/[locale]/depots/page.tsx
"use client";

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useList } from '@refinedev/core';
import { translations } from '@/utils/i18n';
import { MainLayout } from '@/components/layout/main-layout';
import { SearchBar } from '@/components/ui/search-bar';
import { Table, TableColumn } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { Plus, Edit, Trash2, MapPin } from 'lucide-react';
import { currentLocale } from '@/utils/i18n/config.type';

interface Depot {
    id: number;
    address: string;
    coordinates: string;
    representativeName: string;
    contactNumber: string;
}

const DepotsPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [searchText, setSearchText] = useState('');
    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [selectedDepot, setSelectedDepot] = useState<Depot | null>(null);

    // Requête à l'API pour récupérer les dépôts
    const {
        result: data,

        query: {
            isLoading,
            refetch
        }
    } = useList<Depot>({
        resource: "depots",
        pagination: {
            currentPage: page,
            pageSize,
        },
    });

    // Définition des colonnes du tableau
    const columns: TableColumn<Depot>[] = [
        {
            key: 'address',
            title: t.depots.address,
            render: (record) => record.address,
        },
        {
            key: 'coordinates',
            title: t.depots.coordinates,
            render: (record) => (
                <a
                    href={`https://www.google.com/maps/search/?api=1&query=${record.coordinates.replace('/', ',')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link link-primary flex items-center"
                >
                    <MapPin size={16} className="mr-1" />
                    {record.coordinates}
                </a>
            ),
        },
        {
            key: 'representativeName',
            title: t.depots.representative,
            render: (record) => record.representativeName,
        },
        {
            key: 'contactNumber',
            title: t.depots.contact,
            render: (record) => record.contactNumber,
        },
        {
            key: 'actions',
            title: '',
            render: (record) => (
                <div className="flex justify-end space-x-2">
                    <button
                        className="btn btn-square btn-sm btn-ghost"
                        onClick={() => handleEdit(record)}
                    >
                        <Edit size={18} />
                    </button>
                    <button
                        className="btn btn-square btn-sm btn-ghost text-error"
                        onClick={() => handleDelete(record.id)}
                    >
                        <Trash2 size={18} />
                    </button>
                </div>
            ),
        },
    ];

    // Fonction de recherche
    const handleSearch = () => {
        console.log("Searching for:", searchText);
    };

    // Fonctions de gestion des dépôts
    const handleAdd = () => {
        setSelectedDepot(null);

        // Ouvrir la modale d'ajout
        const modal = document.getElementById('depot_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleEdit = (depot: Depot) => {
        setSelectedDepot(depot);

        // Ouvrir la modale d'édition
        const modal = document.getElementById('depot_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleDelete = (id: number) => {
        // Confirmer avant de supprimer
        if (window.confirm("Êtes-vous sûr de vouloir supprimer ce dépôt ?")) {
            console.log("Deleting depot:", id);
            // Appel API pour supprimer le dépôt
        }
    };

    const handleSubmitDepot = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const depotData = {
            address: formData.get('address') as string,
            coordinates: formData.get('coordinates') as string,
            representativeName: formData.get('representativeName') as string,
            contactNumber: formData.get('contactNumber') as string,
        };

        if (selectedDepot) {
            // Mise à jour d'un dépôt existant
            console.log("Updating depot:", selectedDepot.id, depotData);
        } else {
            // Création d'un nouveau dépôt
            console.log("Creating new depot:", depotData);
        }

        // Fermer la modale
        const modal = document.getElementById('depot_modal') as HTMLDialogElement;
        if (modal) modal.close();

        // Rafraîchir les données
        refetch();
    };

    return (
        <MainLayout translations={t}>
            <div className="flex flex-col space-y-6">
                <div className="flex justify-between items-center">
                    <h1 className="text-2xl font-bold">{t.depots.title}</h1>
                    <button
                        className="btn btn-primary btn-sm"
                        onClick={handleAdd}
                    >
                        <Plus size={18} />
                        {t.common.add}
                    </button>
                </div>

                {/* Recherche */}
                <div className="flex justify-end">
                    <SearchBar
                        value={searchText}
                        onChange={setSearchText}
                        onSearch={handleSearch}
                        placeholder={t.common.search}
                        className="w-full md:w-1/3"
                    />
                </div>

                {/* Tableau des dépôts */}
                <div className="card bg-base-100 shadow-xl">
                    <div className="card-body p-0">
                        <Table<Depot>
                            columns={columns}
                            data={data?.data || []}
                            loading={isLoading}
                            rowKey="id"
                            emptyText="Aucun dépôt trouvé"
                        />

                        {/* Pagination */}
                        <div className="p-4">
                            <Pagination
                                current={page}
                                total={data?.total || 0}
                                pageSize={pageSize}
                                onChange={setPage}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Modale d'ajout/édition */}
            <dialog id="depot_modal" className="modal">
                <div className="modal-box">
                    <h3 className="font-bold text-lg">
                        {selectedDepot ? 'Modifier le dépôt' : 'Ajouter un dépôt'}
                    </h3>
                    <form onSubmit={handleSubmitDepot} className="py-4">
                        <div className="form-control">
                            <label className="label">
                                <span className="label-text">{t.depots.address}</span>
                            </label>
                            <input
                                type="text"
                                name="address"
                                className="input input-bordered"
                                defaultValue={selectedDepot?.address || ''}
                                required
                            />
                        </div>

                        <div className="form-control mt-4">
                            <label className="label">
                                <span className="label-text">{t.depots.coordinates} (lat/long)</span>
                            </label>
                            <input
                                type="text"
                                name="coordinates"
                                className="input input-bordered"
                                defaultValue={selectedDepot?.coordinates || ''}
                                placeholder="4.0922/9.7258"
                                required
                            />
                            <label className="label">
                                <span className="label-text-alt">Format: latitude/longitude (ex: 4.0922/9.7258)</span>
                            </label>
                        </div>

                        <div className="form-control mt-4">
                            <label className="label">
                                <span className="label-text">{t.depots.representative}</span>
                            </label>
                            <input
                                type="text"
                                name="representativeName"
                                className="input input-bordered"
                                defaultValue={selectedDepot?.representativeName || ''}
                                required
                            />
                        </div>

                        <div className="form-control mt-4">
                            <label className="label">
                                <span className="label-text">{t.depots.contact}</span>
                            </label>
                            <input
                                type="text"
                                name="contactNumber"
                                className="input input-bordered"
                                defaultValue={selectedDepot?.contactNumber || ''}
                                placeholder="+237 6XXXXXXXX"
                                required
                            />
                        </div>

                        <div className="modal-action">
                            <button type="submit" className="btn btn-primary">
                                {selectedDepot ? t.common.save : t.common.add}
                            </button>
                            <button
                                type="button"
                                className="btn btn-ghost"
                                onClick={() => {
                                    const modal = document.getElementById('depot_modal') as HTMLDialogElement;
                                    if (modal) modal.close();
                                }}
                            >
                                {t.common.cancel}
                            </button>
                        </div>
                    </form>
                </div>
            </dialog>
        </MainLayout>
    );
};

export default DepotsPage;