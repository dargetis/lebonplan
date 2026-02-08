// src/app/[locale]/users/page.tsx
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import { useList, useUpdate } from '@refinedev/core';
import { translations } from '@/utils/i18n';
import { MainLayout } from '@/components/layout/main-layout';
import { Table, TableColumn } from '@/components/ui/table';
import { SearchBar } from '@/components/ui/search-bar';
import { TabFilter } from '@/components/ui/tab-filter';
import { StatusBadge } from '@/components/ui/status-badge';
import { Pagination } from '@/components/ui/pagination';
import { Check } from 'lucide-react';
import { axiosInstance } from '@/utils/axios-instance';

type UserStatus = 'active' | 'blocked' | 'restricted';

interface User {
    id: number;
    email: string;
    username: string;
    phone?: string;
    profilePicture?: string;
    createdAt: string;
    roles: Array<{ id: number; roleName: string }>;
    status?: string;
}

const USERS_SERVICE_URL = process.env.NEXT_PUBLIC_USERS_SERVICE_URL || "http://localhost:3001";

const UsersPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [searchText, setSearchText] = useState('');
    const [activeFilter, setActiveFilter] = useState('all');
    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [statusConfirm, setStatusConfirm] = useState<{ userId: number; username: string; newStatus: UserStatus } | null>(null);

    const { mutate: updateUserStatus, mutation } = useUpdate();
    const isUpdatingStatus = mutation.isPending;
    // Récupérer les rôles disponibles via useList (comme dans la page roles)
    const { result: rolesResult } = useList<{ id: number; roleName: string; description?: string }>({
        resource: "roles",
        pagination: {
            mode: "off", // Pas de pagination pour les rôles
        },
    });

    const availableRoles = rolesResult?.data || [];

    // Fonction pour transformer un nom de rôle (word1_word2 -> Word1 Word2)
    const formatRoleName = (roleName: string): string => {
        return roleName
            .split('_')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
            .join(' ');
    };

    // Fonction pour générer une couleur basée sur le nom du rôle (hash)
    const getRoleColor = (roleName: string): string => {
        // Générer un hash simple à partir du nom du rôle
        let hash = 0;
        for (let i = 0; i < roleName.length; i++) {
            hash = roleName.charCodeAt(i) + ((hash << 5) - hash);
        }
        // Utiliser des couleurs daisyUI prédéfinies
        const colors = ['primary', 'secondary', 'accent', 'info', 'success', 'warning', 'error'];
        const colorIndex = Math.abs(hash) % colors.length;
        return colors[colorIndex];
    };

    // Filtres basés sur les rôles disponibles dynamiquement
    const roleFilterOptions: Array<{ key: string; label: string }> = useMemo(() => {
        const options: Array<{ key: string; label: string }> = [{ key: 'all', label: t.users.all }];
        // Ajouter un filtre pour chaque rôle disponible
        availableRoles.forEach(role => {
            const formattedName = formatRoleName(role.roleName);
            options.push({
                key: role.roleName,
                label: formattedName.length > 12
                    ? `${formattedName.substring(0, 10)}...`
                    : formattedName,
            });
        });
        return options;
    }, [availableRoles, t.users.all]);

    // Filtres : rôle + recherche texte (keyword -> q côté API)
    const listFilters = useMemo(() => {
        const f: Array<{ field: string; operator: 'eq' | 'contains'; value: string }> = [];
        if (activeFilter !== 'all') {
            f.push({ field: 'roles', operator: 'eq', value: activeFilter });
        }
        if (searchText.trim()) {
            f.push({ field: 'keyword', operator: 'contains', value: searchText.trim() });
        }
        return f;
    }, [activeFilter, searchText]);

    // Requête à l'API pour récupérer les utilisateurs (ressource users-search = GET /users/search)
    const {
        result: data,

        query: {
            isLoading,
            refetch
        }
    } = useList<User>({
        resource: "users-search",
        pagination: {
            currentPage: page,
            pageSize,
            mode: "server",
        },
        filters: listFilters,
    });

    // Rafraîchir les données lors du changement de filtre ou de recherche
    useEffect(() => {
        refetch();
    }, [activeFilter, searchText, refetch]);

    // Fonction pour ajouter un rôle à un utilisateur
    const handleAddRole = async (userId: number, roleName: string) => {
        try {
            await axiosInstance.post(
                `${USERS_SERVICE_URL}/users/${userId}/add-role`,
                { role: roleName }
            );
            refetch();
        } catch (error: any) {
            // Les erreurs 401 seront gérées par l'intercepteur
            if (!error.is401Error) {
                console.error('Failed to add role:', error);
                alert('Erreur lors de l\'ajout du rôle');
            }
        }
    };

    // Fonction pour retirer un rôle d'un utilisateur
    const handleRemoveRole = async (userId: number, roleName: string) => {
        try {
            await axiosInstance.post(
                `${USERS_SERVICE_URL}/users/${userId}/remove-role`,
                { role: roleName }
            );
            refetch();
        } catch (error: any) {
            // Les erreurs 401 seront gérées par l'intercepteur
            if (!error.is401Error) {
                console.error('Failed to remove role:', error);
                alert('Erreur lors du retrait du rôle');
            }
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
                const MAX_VISIBLE_ROLES = 2;
                const visibleRoles = userRoles.slice(0, MAX_VISIBLE_ROLES);
                const hiddenRolesCount = userRoles.length - MAX_VISIBLE_ROLES;

                return (
                    <div className="dropdown dropdown-end">
                        <label tabIndex={0} className="m-1 btn btn-sm btn-outline">
                            <div className="flex items-center gap-1 flex-wrap">
                                {visibleRoles.map((role, index) => {
                                    const roleName = role.roleName;
                                    const formattedName = formatRoleName(roleName);
                                    const displayName = formattedName.length > 10
                                        ? `${formattedName.substring(0, 8)}...`
                                        : formattedName;
                                    const color = getRoleColor(roleName);
                                    return (
                                        <span
                                            key={role.id || index}
                                            className={`badge badge-sm badge-${color}`}
                                            title={formattedName}
                                        >
                                            {displayName}
                                        </span>
                                    );
                                })}
                                {hiddenRolesCount > 0 && (
                                    <span
                                        className="badge badge-sm badge-ghost"
                                        title={`${userRoles.slice(MAX_VISIBLE_ROLES).map(r => formatRoleName(r.roleName)).join(', ')}`}
                                    >
                                        +{hiddenRolesCount}
                                    </span>
                                )}
                                {userRoles.length === 0 && (
                                    <span className="text-xs opacity-60">Aucun rôle</span>
                                )}
                            </div>
                        </label>
                        <ul tabIndex={0} className="dropdown-content z-[1] menu p-2 shadow bg-base-100 rounded-box w-64 max-h-80 overflow-y-auto scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200">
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
                                                            <div className="font-semibold text-sm">{formatRoleName(role.roleName)}</div>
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

        // Colonne pour la gestion du statut (avec confirmation avant changement)
        {
            key: 'status',
            title: t.users.status,
            render: (record) => {
                const currentStatus = (record.status || 'active') as UserStatus;
                const statusMap: Record<string, { type: 'success' | 'error' | 'warning', label: string }> = {
                    active: { type: 'success', label: t.users.active },
                    blocked: { type: 'error', label: t.users.blocked },
                    restricted: { type: 'warning', label: t.users.restricted },
                };
                const status = statusMap[currentStatus] || statusMap.active;

                const openConfirm = (newStatus: UserStatus) => {
                    if (newStatus === currentStatus) return;
                    setStatusConfirm({ userId: record.id, username: record.username || record.email, newStatus });
                    const modal = document.getElementById('user_status_modal') as HTMLDialogElement;
                    if (modal) modal.showModal();
                };

                return (
                    <div className="dropdown dropdown-top">
                        <label tabIndex={0} className="w-full">
                            <StatusBadge type={status.type} label={status.label} />
                        </label>
                        <ul tabIndex={0} className="dropdown-content z-[1] menu p-2 shadow bg-base-100 rounded-box w-40">
                            <li><a className={currentStatus === 'active' ? 'active' : ''} onClick={(e) => { e.preventDefault(); openConfirm('active'); }}>{t.users.active}</a></li>
                            <li><a className={currentStatus === 'blocked' ? 'active' : ''} onClick={(e) => { e.preventDefault(); openConfirm('blocked'); }}>{t.users.blocked}</a></li>
                            <li><a className={currentStatus === 'restricted' ? 'active' : ''} onClick={(e) => { e.preventDefault(); openConfirm('restricted'); }}>{t.users.restricted}</a></li>
                        </ul>
                    </div>
                );
            },
        },
    ];

    const handleConfirmStatusChange = () => {
        if (!statusConfirm) return;
        updateUserStatus(
            { resource: 'users', id: statusConfirm.userId, values: { status: statusConfirm.newStatus } },
            {
                onSuccess: () => {
                    refetch();
                    setStatusConfirm(null);
                    const modal = document.getElementById('user_status_modal') as HTMLDialogElement;
                    if (modal) modal.close();
                },
                onError: (err: any) => {
                    alert(err?.response?.data?.message || 'Erreur lors du changement de statut');
                },
            },
        );
    };

    const closeStatusModal = () => {
        setStatusConfirm(null);
        const modal = document.getElementById('user_status_modal') as HTMLDialogElement;
        if (modal) modal.close();
    };

    // Fonction de recherche - la recherche est gérée automatiquement via les filtres
    const handleSearch = () => {
        refetch();
    };

    return (
        <MainLayout translations={t}>
            <h1 className="mb-6 text-2xl font-bold">{t.users.title}</h1>

            {/* Filtres et recherche */}
            <div className="grid grid-cols-1 gap-4 mb-6 md:grid-cols-2">
                <TabFilter
                    options={roleFilterOptions.map((option: { key: string; label: string }) => ({
                        ...option,
                        title: option.key !== 'all'
                            ? availableRoles.find(r => r.roleName === option.key)?.description || option.label
                            : t.users.all
                    }))}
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
                        data={data?.data ?? []}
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

            {/* Modal de confirmation changement de statut */}
            <dialog id="user_status_modal" className="modal" style={{ zIndex: 50 }}>
                <div className="modal-box">
                    <h3 className="font-bold text-lg">Changer le statut</h3>
                    {statusConfirm && (
                        <p className="py-2">
                            Confirmer le passage de <strong>{statusConfirm.username}</strong> au statut &quot;
                            {(['active', 'blocked', 'restricted'].includes(statusConfirm.newStatus) ? { active: t.users.active, blocked: t.users.blocked, restricted: t.users.restricted }[statusConfirm.newStatus] : statusConfirm.newStatus)}
                            &quot; ?
                            {(statusConfirm.newStatus === 'blocked' || statusConfirm.newStatus === 'restricted') && (
                                <span className="block mt-2 text-warning">
                                    L&apos;utilisateur ne pourra plus se connecter.
                                </span>
                            )}
                        </p>
                    )}
                    <div className="modal-action">
                        <button type="button" className="btn btn-ghost" onClick={closeStatusModal}>
                            Annuler
                        </button>
                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={handleConfirmStatusChange}
                            disabled={isUpdatingStatus}
                        >
                            {isUpdatingStatus ? 'En cours…' : 'Confirmer'}
                        </button>
                    </div>
                </div>
                <form method="dialog" className="modal-backdrop">
                    <button type="button" onClick={closeStatusModal}>fermer</button>
                </form>
            </dialog>
        </MainLayout>
    );
};

export default UsersPage;