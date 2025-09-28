// Version à copier
// src/app/[locale]/transporters/page.tsx
"use client";

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useList } from '@refinedev/core';
import { translations } from '@/utils/i18n';
import { MainLayout } from '@/components/layout/main-layout';
import { TabFilter } from '@/components/ui/tab-filter';
import { SearchBar } from '@/components/ui/search-bar';
import { Table, TableColumn } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { Edit, Trash2, Plus } from 'lucide-react';

interface Transporter {
    id: number;
    name: string;
    address: string;
    representativeName: string;
    contactNumber: string;
    type: string;
}

const TransportersPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [searchText, setSearchText] = useState('');
    const [activeFilter, setActiveFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [selectedTransporter, setSelectedTransporter] = useState<Transporter | null>(null);

    // Filtres basés sur le type de transporteur
    const typeFilterOptions = [
        { key: 'all', label: t.transporters.all },
        { key: 'moto', label: t.transporters.motorcycles },
        { key: 'taxi', label: t.transporters.taxis },
        { key: 'agency', label: t.transporters.agencies },
    ];

    // Requête à l'API pour récupérer les transporteurs
    const {
        result: data,

        query: {
            isLoading,
            refetch
        }
    } = useList<Transporter>({
        resource: "transporters",
        pagination: {
            currentPage: page,
            pageSize,
        },
        filters: activeFilter !== 'all' ? [
            {
                field: 'type',
                operator: 'eq',
                value: activeFilter,
            }
        ] : [],
    });

    // Rafraîchir les données lors du changement de filtre
    useEffect(() => {
        refetch();
    }, [activeFilter, refetch]);

    // Définition des colonnes du tableau
    const columns: TableColumn<Transporter>[] = [
        {
            key: 'name',
            title: t.transporters.name,
            render: (record) => record.name,
        },
        {
            key: 'address',
            title: t.transporters.address,
            render: (record) => record.address,
        },
        {
            key: 'representativeName',
            title: t.transporters.representative,
            render: (record) => record.representativeName,
        },
        {
            key: 'contactNumber',
            title: t.transporters.contact,
            render: (record) => record.contactNumber,
        },
        {
            key: 'type',
            title: t.transporters.type,
            render: (record) => {
                const typeLabels = {
                    'moto': t.transporters.motorcycles,
                    'taxi': t.transporters.taxis,
                    'agency': t.transporters.agencies,
                };

                return (
                    <div className="dropdown dropdown-top">
                        <label tabIndex={0} className="m-1 btn btn-sm">
                            {typeLabels[record.type as keyof typeof typeLabels] || record.type}
                        </label>
                        <ul tabIndex={0} className="dropdown-content z-[1] menu p-2 shadow bg-base-100 rounded-box w-52">
                            {Object.entries(typeLabels).map(([key, label]) => (
                                <li key={key}>
                                    <a className={record.type === key ? 'active' : ''}>
                                        {record.type === key && <span className="mr-2 badge badge-sm badge-success"></span>}
                                        {label}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>
                );
            },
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

    // Fonctions de gestion des transporteurs
    const handleAdd = () => {
        setSelectedTransporter(null);
        setIsAddModalOpen(true);

        // Ouvrir la modale DaisyUI
        const modal = document.getElementById('transporter_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleEdit = (transporter: Transporter) => {
        setSelectedTransporter(transporter);

        // Ouvrir la modale DaisyUI
        const modal = document.getElementById('transporter_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleDelete = (id: number) => {
        // Confirmer avant de supprimer
        if (window.confirm("Êtes-vous sûr de vouloir supprimer ce transporteur ?")) {
            console.log("Deleting transporter:", id);
            // Appel API pour supprimer le transporteur
        }
    };

    const handleSubmitTransporter = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const transporterData = {
            name: formData.get('name') as string,
            address: formData.get('address') as string,
            representativeName: formData.get('representativeName') as string,
            contactNumber: formData.get('contactNumber') as string,
            type: formData.get('type') as string,
        };

        if (selectedTransporter) {
            // Mise à jour d'un transporteur existant
            console.log("Updating transporter:", selectedTransporter.id, transporterData);
        } else {
            // Création d'un nouveau transporteur
            console.log("Creating new transporter:", transporterData);
        }

        // Fermer la modale
        const modal = document.getElementById('transporter_modal') as HTMLDialogElement;
        if (modal) modal.close();
    };

    return (
        <MainLayout translations={t}>
            <div className="flex flex-col space-y-6">
                <div className="flex items-center justify-between">
                    <h1 className="text-2xl font-bold">{t.transporters.title}</h1>
                    <button
                        className="btn btn-primary btn-sm"
                        onClick={handleAdd}
                    >
                        <Plus size={18} />
                        {t.common.add}
                    </button>
                </div>

                {/* Filtres et recherche */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <TabFilter
                        options={typeFilterOptions}
                        value={activeFilter}
                        onChange={setActiveFilter}
                    />
                    <SearchBar
                        value={searchText}
                        onChange={setSearchText}
                        onSearch={handleSearch}
                        placeholder={t.common.search}
                        className="md:justify-self-end"
                    />
                </div>

                {/* Tableau des transporteurs */}
                <div className="shadow-xl card bg-base-100">
                    <div className="p-0 card-body">
                        <Table<Transporter>
                            columns={columns}
                            data={data?.data || []}
                            loading={isLoading}
                            rowKey="id"
                            emptyText="Aucun transporteur trouvé"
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

            {/* Modale pour ajouter/éditer un transporteur (DaisyUI) */}
            <dialog id="transporter_modal" className="modal">
                <div className="modal-box">
                    <h3 className="text-lg font-bold">
                        {selectedTransporter ? 'Modifier le transporteur' : 'Ajouter un transporteur'}
                    </h3>
                    <form onSubmit={handleSubmitTransporter} className="mt-4">
                        <div className="form-control">
                            <label className="label">
                                <span className="label-text">{t.transporters.name}</span>
                            </label>
                            <input
                                type="text"
                                name="name"
                                defaultValue={selectedTransporter?.name || ''}
                                className="input input-bordered"
                                required
                            />
                        </div>

                        <div className="form-control">
                            <label className="label">
                                <span className="label-text">{t.transporters.address}</span>
                            </label>
                            <input
                                type="text"
                                name="address"
                                defaultValue={selectedTransporter?.address || ''}
                                className="input input-bordered"
                                required
                            />
                        </div>

                        <div className="form-control">
                            <label className="label">
                                <span className="label-text">{t.transporters.representative}</span>
                            </label>
                            <input
                                type="text"
                                name="representativeName"
                                defaultValue={selectedTransporter?.representativeName || ''}
                                className="input input-bordered"
                                required
                            />
                        </div>

                        <div className="form-control">
                            <label className="label">
                                <span className="label-text">{t.transporters.contact}</span>
                            </label>
                            <input
                                type="text"
                                name="contactNumber"
                                defaultValue={selectedTransporter?.contactNumber || ''}
                                className="input input-bordered"
                                required
                            />
                        </div>

                        <div className="form-control">
                            <label className="label">
                                <span className="label-text">{t.transporters.type}</span>
                            </label>
                            <select
                                name="type"
                                defaultValue={selectedTransporter?.type || 'agency'}
                                className="select select-bordered"
                                required
                            >
                                <option value="agency">{t.transporters.agencies}</option>
                                <option value="moto">{t.transporters.motorcycles}</option>
                                <option value="taxi">{t.transporters.taxis}</option>
                            </select>
                        </div>

                        <div className="modal-action">
                            <button type="submit" className="btn btn-primary">
                                {selectedTransporter ? t.common.save : t.common.add}
                            </button>
                            <button
                                type="button"
                                className="btn btn-ghost"
                                onClick={() => {
                                    const modal = document.getElementById('transporter_modal') as HTMLDialogElement;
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

export default TransportersPage;