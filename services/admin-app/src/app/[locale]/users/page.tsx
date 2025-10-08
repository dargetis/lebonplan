// src/app/[locale]/users/page.tsx
"use client";

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useList } from '@refinedev/core';
import { translations } from '@/utils/i18n';
import { MainLayout } from '@/components/layout/main-layout';
import { Table, TableColumn } from '@/components/ui/table';
import { SearchBar } from '@/components/ui/search-bar';
import { TabFilter } from '@/components/ui/tab-filter';
import { StatusBadge } from '@/components/ui/status-badge';
import { Pagination } from '@/components/ui/pagination';
import { IconCheck } from '@tabler/icons-react';

interface User {
    id: number;
    email: string;
    firstName: string;
    lastName: string;
    createdAt: string;
    roles: string[];
    status: string;
}

const UsersPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [searchText, setSearchText] = useState('');
    const [activeFilter, setActiveFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);

    // Filtres basés sur les rôles d'utilisateur
    const roleFilterOptions = [
        { key: 'all', label: t.users.all },
        { key: 'vendor', label: t.users.vendors },
        { key: 'buyer', label: t.users.buyers },
        { key: 'admin', label: t.users.admins },
    ];

    // Requête à l'API pour récupérer les utilisateurs
    const {
        result: data,

        query: {
            isLoading,
            refetch
        }
    } = useList<User>({
        resource: "users",
        pagination: {
            currentPage: page,
            pageSize,
        },
        filters: activeFilter !== 'all' ? [
            {
                field: 'roles',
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
    const columns: TableColumn<User>[] = [
        {
            key: 'lastName',
            title: t.users.name,
            render: (record) => record.lastName,
        },
        {
            key: 'firstName',
            title: t.users.firstName,
            render: (record) => record.firstName,
        },
        {
            key: 'createdAt',
            title: t.users.memberSince,
            render: (record) => new Date(record.createdAt).toLocaleDateString(),
        },
        // Colonne pour la gestion des rôles
        {
            key: 'roles',
            title: t.users.role,
            render: (record) => {
                const roleOptions = [
                    { value: 'user', label: 'Utilisateur' },
                    { value: 'vendor', label: 'Vendeur' },
                    { value: 'buyer', label: 'Acheteur' },
                    { value: 'admin', label: 'Administrateur' },
                ];

                // Détermine les rôles de l'utilisateur
                const userRoles = record.roles || [];

                return (
                    <div className="dropdown dropdown-top">
                        <label tabIndex={0} className="m-1 btn btn-sm">
                            {userRoles.includes('admin') ? 'Administrateur' :
                                userRoles.includes('vendor') ? 'Utilisateur, Vendeur' :
                                    userRoles.includes('buyer') ? 'Utilisateur, Acheteur' : 'Utilisateur'}
                        </label>
                        <ul tabIndex={0} className="dropdown-content z-[1] menu p-2 shadow bg-base-100 rounded-box w-52">
                            {roleOptions.map(role => (
                                <li key={role.value}>
                                    <a
                                        className={userRoles.includes(role.value) ? 'active' : ''}
                                        onClick={(e) => {
                                            e.preventDefault();
                                            // Fonction pour mettre à jour les rôles (à implémenter)
                                            // updateUserRole(record.id, role.value);
                                        }}
                                    >
                                        {userRoles.includes(role.value) && <IconCheck size={16} />}
                                        {role.label}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>
                );
            },
        },

        // Colonne pour la gestion du statut
        {
            key: 'status',
            title: t.users.status,
            render: (record) => {
                const statusMap: Record<string, { type: 'success' | 'error' | 'warning', label: string }> = {
                    active: { type: 'success', label: t.users.active },
                    blocked: { type: 'error', label: t.users.blocked },
                    restricted: { type: 'warning', label: t.users.restricted },
                };
                const status = statusMap[record.status] || statusMap.active;

                return (
                    <div className="dropdown dropdown-top">
                        <label tabIndex={0} className="w-full">
                            <StatusBadge type={status.type} label={status.label} />
                        </label>
                        <ul tabIndex={0} className="dropdown-content z-[1] menu p-2 shadow bg-base-100 rounded-box w-40">
                            <li><a className={record.status === 'active' ? 'active' : ''}>{t.users.active}</a></li>
                            <li><a className={record.status === 'blocked' ? 'active' : ''}>{t.users.blocked}</a></li>
                            <li><a className={record.status === 'restricted' ? 'active' : ''}>{t.users.restricted}</a></li>
                        </ul>
                    </div>
                );
            },
        },
    ];

    // Fonction de recherche
    const handleSearch = () => {
        // Dans une implémentation réelle, il faudrait ajouter la recherche aux filtres de la requête
        console.log("Searching for:", searchText);
    };

    return (
        <MainLayout translations={t}>
            <h1 className="mb-6 text-2xl font-bold">{t.users.title}</h1>

            {/* Filtres et recherche */}
            <div className="grid grid-cols-1 gap-4 mb-6 md:grid-cols-2">
                <TabFilter
                    options={roleFilterOptions}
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

            {/* Tableau des utilisateurs */}
            <div className="shadow-xl card bg-base-100">
                <div className="p-0 card-body">
                    <Table<User>
                        columns={columns}
                        data={data?.data || []}
                        loading={isLoading}
                        rowKey="id"
                        emptyText="Aucun utilisateur trouvé"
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
        </MainLayout>
    );
};

export default UsersPage;