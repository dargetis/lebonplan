// src/app/[locale]/users/page.tsx
"use client";

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useList, useCustom } from '@refinedev/core';
import { translations } from '@/utils/i18n';
import { MainLayout } from '@/components/layout/main-layout';
import { Table, TableColumn } from '@/components/ui/table';
import { SearchBar } from '@/components/ui/search-bar';
import { TabFilter } from '@/components/ui/tab-filter';
import { StatusBadge } from '@/components/ui/status-badge';
import { Pagination } from '@/components/ui/pagination';
import { Check } from 'lucide-react';
import axios from 'axios';
import Cookies from 'js-cookie';

interface User {
    id: number;
    email: string;
    username: string;
    phone?: string;
    profilePicture?: string;
    createdAt: string;
    roles: Array<{ id: number; roleName: string }>;
    status: string;
}

const USERS_SERVICE_URL = process.env.NEXT_PUBLIC_USERS_SERVICE_URL || "http://localhost:3001";
const TOKEN_KEY = "auth-token";

const UsersPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [searchText, setSearchText] = useState('');
    const [activeFilter, setActiveFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [availableRoles, setAvailableRoles] = useState<Array<{ id: number; roleName: string; description?: string }>>([]);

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
            mode: "server",
        },
        filters: activeFilter !== 'all' ? [
            {
                field: 'roles',
                operator: 'eq',
                value: activeFilter,
            }
        ] : [],
    });

    // Charger la liste des rôles disponibles
    useEffect(() => {
        const fetchRoles = async () => {
            try {
                const token = Cookies.get(TOKEN_KEY);
                const response = await axios.get(`${USERS_SERVICE_URL}/roles`, {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });
                setAvailableRoles(response.data);
            } catch (error) {
                console.error('Failed to fetch roles:', error);
            }
        };
        fetchRoles();
    }, []);

    // Rafraîchir les données lors du changement de filtre
    useEffect(() => {
        refetch();
    }, [activeFilter, refetch]);

    // Fonction pour ajouter un rôle à un utilisateur
    const handleAddRole = async (userId: number, roleName: string) => {
        try {
            const token = Cookies.get(TOKEN_KEY);
            await axios.post(
                `${USERS_SERVICE_URL}/users/${userId}/add-role`,
                { role: roleName },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );
            refetch();
        } catch (error) {
            console.error('Failed to add role:', error);
            alert('Erreur lors de l\'ajout du rôle');
        }
    };

    // Fonction pour retirer un rôle d'un utilisateur
    const handleRemoveRole = async (userId: number, roleName: string) => {
        try {
            const token = Cookies.get(TOKEN_KEY);
            await axios.post(
                `${USERS_SERVICE_URL}/users/${userId}/remove-role`,
                { role: roleName },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );
            refetch();
        } catch (error) {
            console.error('Failed to remove role:', error);
            alert('Erreur lors du retrait du rôle');
        }
    };

    // Fonction pour toggle un rôle (ajouter ou retirer)
    const toggleUserRole = async (userId: number, roleName: string, currentRoles: Array<{ id: number; roleName: string }>) => {
        const hasRole = currentRoles.some(r => r.roleName === roleName);
        if (hasRole) {
            await handleRemoveRole(userId, roleName);
        } else {
            await handleAddRole(userId, roleName);
        }
    };

    // Définition des colonnes du tableau
    const columns: TableColumn<User>[] = [
        {
            key: 'email',
            title: t.users.email || 'Email',
            render: (record) => record.email,
        },
        {
            key: 'username',
            title: t.users.username || 'Username',
            render: (record) => record.username || '-',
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
                // Détermine les rôles de l'utilisateur
                const userRoles = record.roles || [];
                const roleNames = userRoles.map(r => r.roleName).join(', ') || 'Aucun rôle';

                return (
                    <div className="dropdown dropdown-end">
                        <label tabIndex={0} className="m-1 btn btn-sm btn-outline">
                            {roleNames}
                            <span className="ml-2 badge badge-sm">{userRoles.length}</span>
                        </label>
                        <ul tabIndex={0} className="dropdown-content z-[1] menu p-2 shadow bg-base-100 rounded-box w-64 max-h-80 overflow-y-auto">
                            {availableRoles.length === 0 ? (
                                <li className="menu-title">
                                    <span>Chargement des rôles...</span>
                                </li>
                            ) : (
                                availableRoles.map(role => {
                                    const hasRole = userRoles.some(r => r.roleName === role.roleName);
                                    return (
                                        <li key={role.id}>
                                            <a
                                                className={hasRole ? 'active' : ''}
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    toggleUserRole(record.id, role.roleName, userRoles);
                                                }}
                                            >
                                                <div className="flex items-center justify-between w-full">
                                                    <div className="flex items-center gap-2">
                                                        {hasRole && <Check size={16} className="text-success" />}
                                                        <div>
                                                            <div className="font-semibold">{role.roleName}</div>
                                                            {role.description && (
                                                                <div className="text-xs opacity-60">{role.description}</div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </a>
                                        </li>
                                    );
                                })
                            )}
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