"use client";

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import { useList, useCreate, useUpdate, useDelete } from '@refinedev/core';
import { translations } from '@/utils/i18n';
import { MainLayout } from '@/components/layout/main-layout';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Table, TableColumn } from '@/components/ui/table';
import { Pagination } from '@/components/ui/pagination';
import { Edit, Trash2, Plus, Users } from 'lucide-react';

interface Role {
    id: number;
    roleName: string;
    description?: string;
    _count?: {
        users: number;
    };
}

const RolesPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [selectedRole, setSelectedRole] = useState<Role | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [roleToDelete, setRoleToDelete] = useState<Role | null>(null);

    // Hooks Refine
    const { result, query } = useList<Role>({
        resource: "roles",
        pagination: {
            currentPage: page,
            pageSize,
            mode: "server",
        },
    });

    const roles = result.data ?? [];
    const total = result.total;
    const isLoading = query.isLoading;
    const refetch = query.refetch;

    const { mutate: createRole } = useCreate();
    const { mutate: updateRole } = useUpdate();
    const { mutate: deleteRole } = useDelete();

    // Colonnes du tableau
    const columns: TableColumn<Role>[] = [
        {
            key: 'roleName',
            title: t.roles?.name || 'Nom du rôle',
            render: (record) => (
                <div className="font-semibold">{record.roleName}</div>
            ),
        },
        {
            key: 'description',
            title: t.roles?.description || 'Description',
            render: (record) => (
                <div className="text-sm text-gray-600">
                    {record.description || '-'}
                </div>
            ),
        },
        {
            key: 'usersCount',
            title: t.roles?.usersCount || 'Utilisateurs',
            render: (record) => (
                <div className="flex items-center gap-2">
                    <Users size={16} className="text-gray-400" />
                    <span className="badge badge-neutral">
                        {record._count?.users || 0}
                    </span>
                </div>
            ),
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
                        onClick={() => handleDelete(record)}
                        disabled={record._count?.users ? record._count.users > 0 : false}
                        title={record._count?.users && record._count.users > 0 ? "Impossible de supprimer un rôle assigné à des utilisateurs" : ""}
                    >
                        <Trash2 size={18} />
                    </button>
                </div>
            ),
        },
    ];

    // Handlers
    const handleAdd = () => {
        setSelectedRole(null);
        setIsModalOpen(true);
        const modal = document.getElementById('role_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleEdit = (role: Role) => {
        setSelectedRole(role);
        setIsModalOpen(true);
        const modal = document.getElementById('role_modal') as HTMLDialogElement;
        if (modal) modal.showModal();
    };

    const handleDelete = (role: Role) => {
        if (role._count?.users && role._count.users > 0) {
            alert(`Impossible de supprimer le rôle "${role.roleName}" car ${role._count.users} utilisateur(s) l'ont.`);
            return;
        }

        setRoleToDelete(role);
    };

    const confirmDeleteRole = () => {
        if (!roleToDelete) {
            return;
        }

        deleteRole(
            {
                resource: "roles",
                id: roleToDelete.id,
            },
            {
                onSuccess: () => {
                    setRoleToDelete(null);
                    refetch();
                },
                onError: (error) => {
                    console.error('Erreur lors de la suppression:', error);
                    alert('Erreur lors de la suppression du rôle');
                },
            }
        );
    };

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        const roleData = {
            roleName: formData.get('roleName') as string,
            description: formData.get('description') as string,
        };

        if (selectedRole) {
            // Mise à jour
            updateRole(
                {
                    resource: "roles",
                    id: selectedRole.id,
                    values: roleData,
                },
                {
                    onSuccess: () => {
                        const modal = document.getElementById('role_modal') as HTMLDialogElement;
                        if (modal) modal.close();
                        refetch();
                    },
                    onError: (error) => {
                        console.error('Erreur lors de la mise à jour:', error);
                        alert('Erreur lors de la mise à jour du rôle');
                    },
                }
            );
        } else {
            // Création
            createRole(
                {
                    resource: "roles",
                    values: roleData,
                },
                {
                    onSuccess: () => {
                        const modal = document.getElementById('role_modal') as HTMLDialogElement;
                        if (modal) modal.close();
                        refetch();
                    },
                    onError: (error) => {
                        console.error('Erreur lors de la création:', error);
                        alert('Erreur lors de la création du rôle');
                    },
                }
            );
        }
    };

    return (
        <MainLayout translations={t}>
            <div className="flex flex-col space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold">{t.roles?.title || 'Gestion des Rôles'}</h1>
                        <p className="text-sm text-gray-600 mt-1">
                            {t.roles?.subtitle || 'Créez et gérez les rôles utilisateurs'}
                        </p>
                    </div>
                    <button
                        className="btn btn-primary btn-sm"
                        onClick={handleAdd}
                    >
                        <Plus size={18} />
                        {t.common?.add || 'Ajouter'}
                    </button>
                </div>

                {/* Tableau des rôles */}
                <div className="shadow-xl card bg-base-100">
                    <div className="p-0 card-body">
                        <Table<Role>
                            columns={columns}
                            data={roles}
                            loading={isLoading}
                            rowKey="id"
                            emptyText="Aucun rôle trouvé"
                        />

                        {/* Pagination */}
                        <div className="p-4">
                            <Pagination
                                current={page}
                                total={total || 0}
                                pageSize={pageSize}
                                onChange={setPage}
                            />
                        </div>
                    </div>
                </div>
            </div>

            <ConfirmDialog
                open={!!roleToDelete}
                title="Confirmer la suppression"
                message={
                    <>
                        Le rôle <span className="font-semibold">{roleToDelete?.roleName}</span> sera supprimé.
                        Cette action est destructive.
                    </>
                }
                confirmLabel="Supprimer le rôle"
                onCancel={() => setRoleToDelete(null)}
                onConfirm={confirmDeleteRole}
            />

            {/* Modal CRUD Role */}
            <dialog id="role_modal" className="modal" style={{ zIndex: 50 }}>
                <div className="modal-box flex flex-col max-h-[90vh] p-0">
                    <div className="flex-none flex items-center justify-between gap-2 px-6 pt-6 pb-4 border-b border-base-300">
                        <h3 className="text-lg font-bold">
                            {selectedRole ? 'Modifier le rôle' : 'Ajouter un rôle'}
                        </h3>
                    </div>
                    <form onSubmit={handleSubmit} className="contents">
                        <div className="flex-1 min-h-0 overflow-y-auto scrollbar scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-base-200 px-6 py-4">
                        <div className="form-control w-full mb-4">
                            <label className="label">
                                <span className="label-text">Nom du rôle *</span>
                            </label>
                            <input
                                type="text"
                                name="roleName"
                                defaultValue={selectedRole?.roleName || ''}
                                className="input input-bordered w-full"
                                placeholder="Ex: admin, transporter, relay_point_manager"
                                required
                            />
                        </div>

                        <div className="form-control w-full mb-4">
                            <label className="label">
                                <span className="label-text">Description</span>
                            </label>
                            <textarea
                                name="description"
                                defaultValue={selectedRole?.description || ''}
                                className="textarea textarea-bordered w-full"
                                placeholder="Description du rôle (optionnel)"
                                rows={3}
                            />
                        </div>
                        </div>

                        <div className="flex-none border-t border-base-300 px-6 py-4">
                            <div className="modal-action">
                                <button type="submit" className="btn btn-primary">
                                    {selectedRole ? t.common?.save || 'Enregistrer' : t.common?.add || 'Ajouter'}
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-ghost"
                                    onClick={() => {
                                        const modal = document.getElementById('role_modal') as HTMLDialogElement;
                                        if (modal) modal.close();
                                    }}
                                >
                                    {t.common?.cancel || 'Annuler'}
                                </button>
                            </div>
                        </div>
                    </form>
                </div>
            </dialog>
        </MainLayout>
    );
};

export default RolesPage;
