"use client";

import React, { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useList, useCreate, useUpdate, useDelete } from "@refinedev/core";
import { MainLayout } from "@/components/layout/main-layout";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { translations } from "@/utils/i18n";
import {
  Plus,
  Pencil,
  Trash2,
  ChevronRight,
  ChevronDown,
  FolderPlus,
  X,
  ImageIcon,
} from "lucide-react";
import Image from "next/image";

const RESOURCE = "announcement-categories" as const;

export interface CategoryTreeItem {
  id: string;
  name: string;
  description?: string | null;
  image?: string | null;
  parentId?: string | null;
  children?: CategoryTreeItem[];
}

function flattenTree(
  cats: CategoryTreeItem[],
  acc: CategoryTreeItem[] = []
): CategoryTreeItem[] {
  cats.forEach((cat) => {
    acc.push(cat);
    if (cat.children && cat.children.length > 0) {
      flattenTree(cat.children, acc);
    }
  });
  return acc;
}

export default function AnnouncementCategoriesPage() {
  const { locale = "fr" } = useParams();
  const t = translations[locale as "fr" | "en"] || translations.fr;

  const [editingCategory, setEditingCategory] =
    useState<CategoryTreeItem | null>(null);
  const [createForm, setCreateForm] = useState({
    name: "",
    description: "",
    parentId: "",
  });
  const [editForm, setEditForm] = useState({ name: "", parentId: "" });
  const [editImage, setEditImage] = useState<File | null>(null);
  const [createImage, setCreateImage] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [categoryToDelete, setCategoryToDelete] = useState<{ id: string; name: string } | null>(null);

  const { result, query } = useList<CategoryTreeItem>({
    resource: RESOURCE,
    pagination: { mode: "off" },
  });

  const { mutate: createMutate } = useCreate();
  const { mutate: updateMutate } = useUpdate();
  const { mutate: deleteMutate } = useDelete();

  const categoriesTree = Array.isArray(result?.data) ? result.data : [];
  const allCategories = flattenTree(categoriesTree);
  const isLoading = query.isLoading;
  const refetch = query.refetch;

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const openCreateModal = () => {
    setCreateForm({ name: "", description: "", parentId: "" });
    setCreateImage(null);
    (document.getElementById("create_category_modal") as HTMLDialogElement)?.showModal();
  };

  const closeCreateModal = () => {
    (document.getElementById("create_category_modal") as HTMLDialogElement)?.close();
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    createMutate(
      {
        resource: RESOURCE,
        values: {
          name: createForm.name,
          description: createForm.description || undefined,
          parentId: createForm.parentId || undefined,
          ...(createImage ? { image: createImage } : {}),
        },
      },
      {
        onSuccess: () => {
          refetch();
          closeCreateModal();
        },
        onError: (err: any) => {
          alert(err?.response?.data?.message ?? "Erreur lors de la création");
        },
        onSettled: () => setIsSubmitting(false),
      }
    );
  };

  const openEditModal = (cat: CategoryTreeItem) => {
    setEditingCategory(cat);
    setEditForm({ name: cat.name, parentId: cat.parentId || "" });
    setEditImage(null);
    (document.getElementById("edit_category_modal") as HTMLDialogElement)?.showModal();
  };

  const closeEditModal = () => {
    setEditingCategory(null);
    setEditImage(null);
    (document.getElementById("edit_category_modal") as HTMLDialogElement)?.close();
  };

  const handleEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;
    setIsSubmitting(true);
    updateMutate(
      {
        resource: RESOURCE,
        id: editingCategory.id,
        values: {
          name: editForm.name,
          parentId: editForm.parentId || undefined,
          ...(editImage ? { image: editImage } : {}),
        },
      },
      {
        onSuccess: () => {
          refetch();
          closeEditModal();
        },
        onError: (err: any) => {
          alert(err?.response?.data?.message ?? "Erreur lors de la modification");
        },
        onSettled: () => setIsSubmitting(false),
      }
    );
  };

  const handleDelete = (id: string, name: string) => {
    setCategoryToDelete({ id, name });
  };

  const confirmDeleteCategory = () => {
    if (!categoryToDelete) return;
    deleteMutate(
      { resource: RESOURCE, id: categoryToDelete.id },
      {
        onSuccess: () => {
          setCategoryToDelete(null);
          refetch();
        },
        onError: (err: any) => {
          alert(err?.response?.data?.message ?? "Erreur lors de la suppression");
        },
      }
    );
  };

  const CategoryRow: React.FC<{
    category: CategoryTreeItem;
    depth: number;
  }> = ({ category, depth }) => {
    const hasChildren = category.children && category.children.length > 0;
    const isExpanded = expandedIds.has(category.id);
    return (
      <>
        <tr className="border-b border-base-200 hover:bg-base-200/50">
          <td className="p-2 align-middle">
            <div
              className="flex items-center gap-1"
              style={{ paddingLeft: `${depth * 20}px` }}
            >
              {hasChildren ? (
                <button
                  type="button"
                  className="btn btn-ghost btn-xs btn-square"
                  onClick={() => toggleExpand(category.id)}
                  aria-label={isExpanded ? "Replier" : "Déplier"}
                >
                  {isExpanded ? (
                    <ChevronDown size={16} />
                  ) : (
                    <ChevronRight size={16} />
                  )}
                </button>
              ) : (
                <span className="w-6 inline-block" />
              )}
              {hasChildren ? (
                <button
                  type="button"
                  className="font-medium text-left hover:underline cursor-pointer"
                  onClick={() => toggleExpand(category.id)}
                >
                  {category.name}
                </button>
              ) : (
                <span className="font-medium">{category.name}</span>
              )}
            </div>
          </td>
          <td className="p-2 align-middle max-w-xs">
            <span className="text-sm text-base-content/70 line-clamp-2">
              {category.description || "—"}
            </span>
          </td>
          <td className="p-2 align-middle">
            {category.image ? (
              <div className="relative w-10 h-10 rounded overflow-hidden bg-base-200">
                <Image
                  src={category.image}
                  alt=""
                  fill
                  className="object-cover"
                  sizes="40px"
                />
              </div>
            ) : (
              <span className="text-base-content/40 text-xs flex items-center gap-1">
                <ImageIcon size={14} /> —
              </span>
            )}
          </td>
          <td className="p-2 align-middle">
            <div className="flex gap-1">
              <button
                type="button"
                className="btn btn-ghost btn-xs btn-square"
                onClick={() => openEditModal(category)}
                title="Modifier"
              >
                <Pencil size={14} />
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-xs btn-square text-error"
                onClick={() => handleDelete(category.id, category.name)}
                title="Supprimer"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </td>
        </tr>
        {hasChildren && isExpanded &&
          category.children!.map((child) => (
            <CategoryRow key={child.id} category={child} depth={depth + 1} />
          ))}
      </>
    );
  };

  return (
    <MainLayout translations={t}>
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link
              href={`/${locale}/announcements`}
              className="btn btn-ghost btn-sm"
            >
              ← {t.common.back}
            </Link>
            <h1 className="text-2xl font-bold">
              {t.announcementCategories?.title ?? 'Catégories'}
            </h1>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={openCreateModal}
          >
            <FolderPlus size={18} />
            {t.announcementCategories?.create ?? "Créer une catégorie"}
          </button>
        </div>

        <div className="card bg-base-100 shadow-xl">
          <div className="card-body p-0">
            {isLoading ? (
              <div className="flex justify-center py-12">
                <span className="loading loading-spinner loading-lg text-primary" />
              </div>
            ) : categoriesTree.length === 0 ? (
              <div className="text-center py-12 text-base-content/70">
                Aucune catégorie. Créez-en une pour commencer.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Nom</th>
                      <th>Description</th>
                      <th>Image</th>
                      <th className="w-24">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categoriesTree.map((cat: CategoryTreeItem) => (
                      <CategoryRow key={cat.id} category={cat} depth={0} />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal Créer */}
      <dialog id="create_category_modal" className="modal" style={{ zIndex: 50 }}>
        <div className="modal-box">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-lg">
              {t.announcementCategories?.create ?? "Créer une catégorie"}
            </h3>
            <button
              type="button"
              className="btn btn-sm btn-circle btn-ghost"
              onClick={closeCreateModal}
            >
              <X size={18} />
            </button>
          </div>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="form-control">
              <label className="label">
                <span className="label-text">Nom *</span>
              </label>
              <input
                type="text"
                className="input input-bordered w-full"
                value={createForm.name}
                onChange={(e) =>
                  setCreateForm((f) => ({ ...f, name: e.target.value }))
                }
                required
                placeholder="Ex: Électronique"
              />
            </div>
            <div className="form-control">
              <label className="label">
                <span className="label-text">Description</span>
              </label>
              <textarea
                className="textarea textarea-bordered w-full"
                value={createForm.description}
                onChange={(e) =>
                  setCreateForm((f) => ({ ...f, description: e.target.value }))
                }
                rows={2}
                placeholder="Optionnel"
              />
            </div>
            <div className="form-control">
              <label className="label">
                <span className="label-text">Catégorie parente</span>
              </label>
              <select
                className="select select-bordered w-full"
                value={createForm.parentId}
                onChange={(e) =>
                  setCreateForm((f) => ({ ...f, parentId: e.target.value }))
                }
              >
                <option value="">Aucune (racine)</option>
                {allCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-control">
              <label className="label">
                <span className="label-text">Image</span>
              </label>
              <input
                type="file"
                className="file-input file-input-bordered w-full"
                accept="image/*"
                onChange={(e) => setCreateImage(e.target.files?.[0] ?? null)}
              />
            </div>
            <div className="modal-action">
              <button type="button" className="btn btn-ghost" onClick={closeCreateModal}>
                {t.common.cancel}
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <span className="loading loading-spinner loading-sm" />
                    Création...
                  </>
                ) : (
                  <>
                    <Plus size={16} />
                    Créer
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
        <form method="dialog" className="modal-backdrop">
          <button type="button" onClick={closeCreateModal}>Fermer</button>
        </form>
      </dialog>

      {/* Modal Modifier */}
      <dialog id="edit_category_modal" className="modal" style={{ zIndex: 50 }}>
        <div className="modal-box">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-lg">Modifier la catégorie</h3>
            <button
              type="button"
              className="btn btn-sm btn-circle btn-ghost"
              onClick={closeEditModal}
            >
              <X size={18} />
            </button>
          </div>
          {editingCategory && (
            <form onSubmit={handleEdit} className="space-y-4">
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Nom *</span>
                </label>
                <input
                  type="text"
                  className="input input-bordered w-full"
                  value={editForm.name}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, name: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Catégorie parente</span>
                </label>
                <select
                  className="select select-bordered w-full"
                  value={editForm.parentId}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, parentId: e.target.value }))
                  }
                >
                  <option value="">Aucune (racine)</option>
                  {allCategories
                    .filter((c) => c.id !== editingCategory.id)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Image</span>
                </label>
                <p className="label-text-alt text-base-content/70 mb-1">
                  {editingCategory.image
                    ? "Image actuelle affichée dans la liste. Choisir un fichier pour la remplacer."
                    : "Optionnel. Choisir une image pour la catégorie."}
                </p>
                <input
                  type="file"
                  className="file-input file-input-bordered w-full"
                  accept="image/*"
                  onChange={(e) =>
                    setEditImage(e.target.files?.[0] ?? null)
                  }
                />
              </div>
              <div className="modal-action">
                <button type="button" className="btn btn-ghost" onClick={closeEditModal}>
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <span className="loading loading-spinner loading-sm" />
                      Enregistrement...
                    </>
                  ) : (
                    t.common.save
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
        <form method="dialog" className="modal-backdrop">
          <button type="button" onClick={closeEditModal}>Fermer</button>
        </form>
      </dialog>

      <ConfirmDialog
        open={!!categoryToDelete}
        title="Confirmer la suppression"
        message={
          <>
            La catégorie <span className="font-semibold">« {categoryToDelete?.name} »</span> sera supprimée.
            Cette action est destructive.
          </>
        }
        confirmLabel="Supprimer la catégorie"
        onCancel={() => setCategoryToDelete(null)}
        onConfirm={confirmDeleteCategory}
      />
    </MainLayout>
  );
}
