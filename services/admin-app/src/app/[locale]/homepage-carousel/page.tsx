"use client";

import React, { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  useList,
  useCreate,
  useUpdate,
  useDelete,
  useCustomMutation,
} from "@refinedev/core";
import { MainLayout } from "@/components/layout/main-layout";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { translations } from "@/utils/i18n";
import { ANNOUNCEMENTS_SERVICE_URL } from "@/config/services";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  ImageIcon,
  ToggleLeft,
  ToggleRight,
  ArrowUp,
  ArrowDown,
  ExternalLink,
  GalleryHorizontalEnd,
} from "lucide-react";
import {
  CAROUSEL_TARGET_TYPES,
  CarouselSlide,
  CarouselTargetType,
  EMPTY_FORM,
  SlideFormState,
  TARGET_LABELS,
} from "./types";
import AnnouncementMultiSelect from "./announcement-multi-select";

const RESOURCE = "homepage-carousel" as const;

interface CategoryOption {
  id: string;
  name: string;
  children?: CategoryOption[];
}

/** Aplatit l'arbre des catégories pour les afficher dans un <select>. */
function flattenCats(cats: CategoryOption[], depth = 0): Array<{ id: string; label: string }> {
  const out: Array<{ id: string; label: string }> = [];
  for (const c of cats) {
    out.push({ id: c.id, label: `${"— ".repeat(depth)}${c.name}` });
    if (c.children?.length) out.push(...flattenCats(c.children, depth + 1));
  }
  return out;
}

function slideToForm(s: CarouselSlide): SlideFormState {
  return {
    title: s.title ?? "",
    subtitle: s.subtitle ?? "",
    description: s.description ?? "",
    imageUrl: s.imageUrl ?? "",
    mobileImageUrl: s.mobileImageUrl ?? "",
    backgroundImageUrl: s.backgroundImageUrl ?? "",
    displayOrder: String(s.displayOrder ?? 0),
    isActive: s.isActive ?? true,
    targetType: s.targetType,
    announcementIds: s.announcementIds ?? [],
    promotionId: s.promotionId ?? "",
    categoryId: s.categoryId ?? "",
    externalUrl: s.externalUrl ?? "",
    startsAt: s.startsAt ? s.startsAt.slice(0, 16) : "",
    endsAt: s.endsAt ? s.endsAt.slice(0, 16) : "",
  };
}

/**
 * Construit le payload backend à partir du form. Filtre les champs non pertinents
 * pour le `targetType` choisi pour éviter d'envoyer des valeurs orphelines qui
 * piégeraient la validation côté backend.
 */
function formToPayload(form: SlideFormState): Record<string, unknown> {
  const base: Record<string, unknown> = {
    title: form.title || undefined,
    subtitle: form.subtitle || undefined,
    description: form.description || undefined,
    imageUrl: form.imageUrl,
    mobileImageUrl: form.mobileImageUrl || undefined,
    backgroundImageUrl: form.backgroundImageUrl || undefined,
    displayOrder: Number(form.displayOrder) || 0,
    isActive: form.isActive,
    targetType: form.targetType,
    startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : undefined,
    endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : undefined,
  };

  switch (form.targetType) {
    case "ANNOUNCEMENT":
    case "ANNOUNCEMENTS":
      base.announcementIds = form.announcementIds;
      break;
    case "PROMOTION":
      base.promotionId = form.promotionId;
      break;
    case "CATEGORY":
      base.categoryId = form.categoryId;
      break;
    case "EXTERNAL_URL":
      base.externalUrl = form.externalUrl;
      break;
    case "NONE":
    default:
      break;
  }
  return base;
}

/**
 * Validation côté UI alignée sur la validation backend (HomepageService.validateBusinessRules).
 * Renvoie le 1er message d'erreur trouvé, ou null si tout est OK.
 */
function validateForm(form: SlideFormState): string | null {
  if (!form.imageUrl.trim()) return "imageUrl est obligatoire";
  if (Number(form.displayOrder) < 0) return "displayOrder doit être positif";
  if (form.startsAt && form.endsAt && new Date(form.startsAt) >= new Date(form.endsAt)) {
    return "La date de début doit être strictement antérieure à la date de fin";
  }

  switch (form.targetType) {
    case "ANNOUNCEMENT":
      if (form.announcementIds.length !== 1)
        return "Sélectionnez exactement 1 annonce";
      break;
    case "ANNOUNCEMENTS":
      if (form.announcementIds.length < 2)
        return "Sélectionnez au moins 2 annonces";
      break;
    case "PROMOTION":
      if (!form.promotionId.trim()) return "promotionId est obligatoire";
      break;
    case "CATEGORY":
      if (!form.categoryId.trim()) return "categoryId est obligatoire";
      break;
    case "EXTERNAL_URL":
      if (!form.externalUrl.trim()) return "URL externe obligatoire";
      break;
  }
  return null;
}

export default function HomepageCarouselPage() {
  const { locale = "fr" } = useParams();
  const t = translations[locale as "fr" | "en"] || translations.fr;

  const { result, query } = useList<CarouselSlide>({
    resource: RESOURCE,
    pagination: { mode: "off" },
  });

  // Catégories pour le sélecteur quand targetType = CATEGORY.
  const { result: catResult } = useList<CategoryOption>({
    resource: "announcement-categories",
    pagination: { mode: "off" },
  });

  const slides: CarouselSlide[] = useMemo(
    () => (Array.isArray(result?.data) ? [...result.data] : []),
    [result?.data],
  );
  const categoriesFlat = useMemo(
    () => flattenCats(Array.isArray(catResult?.data) ? catResult.data : []),
    [catResult?.data],
  );

  const { mutate: createMutate } = useCreate();
  const { mutate: updateMutate } = useUpdate();
  const { mutate: deleteMutate } = useDelete();
  // Endpoints custom hors CRUD standard (activate/deactivate/reorder).
  const { mutate: customMutate } = useCustomMutation();

  const [form, setForm] = useState<SlideFormState>(EMPTY_FORM);
  const [editing, setEditing] = useState<CarouselSlide | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [slideToDelete, setSlideToDelete] = useState<CarouselSlide | null>(null);

  const refetch = query.refetch;

  // -- Modals --------------------------------------------------------------

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    (document.getElementById("create_slide_modal") as HTMLDialogElement)?.showModal();
  };

  const openEdit = (slide: CarouselSlide) => {
    setEditing(slide);
    setForm(slideToForm(slide));
    setFormError(null);
    (document.getElementById("edit_slide_modal") as HTMLDialogElement)?.showModal();
  };

  const closeModal = (id: string) => {
    (document.getElementById(id) as HTMLDialogElement)?.close();
  };

  // -- Handlers ------------------------------------------------------------

  const submit = (mode: "create" | "edit") => {
    const err = validateForm(form);
    if (err) {
      setFormError(err);
      return;
    }
    setFormError(null);
    setSubmitting(true);

    const onError = (e: any) => {
      setFormError(
        e?.response?.data?.message ?? "Erreur lors de l'enregistrement",
      );
    };
    const onSettled = () => setSubmitting(false);

    if (mode === "create") {
      createMutate(
        { resource: RESOURCE, values: formToPayload(form) },
        {
          onSuccess: () => {
            refetch();
            closeModal("create_slide_modal");
          },
          onError,
          onSettled,
        },
      );
    } else if (editing) {
      updateMutate(
        { resource: RESOURCE, id: editing.id, values: formToPayload(form) },
        {
          onSuccess: () => {
            refetch();
            closeModal("edit_slide_modal");
          },
          onError,
          onSettled,
        },
      );
    }
  };

  const confirmDelete = () => {
    if (!slideToDelete) return;
    deleteMutate(
      { resource: RESOURCE, id: slideToDelete.id },
      {
        onSuccess: () => {
          setSlideToDelete(null);
          refetch();
        },
        onError: (err: any) => {
          alert(
            err?.response?.data?.message ?? "Erreur lors de la suppression",
          );
        },
      },
    );
  };

  const toggleActive = (slide: CarouselSlide) => {
    const action = slide.isActive ? "deactivate" : "activate";
    customMutate(
      {
        url: `${ANNOUNCEMENTS_SERVICE_URL}/admin/homepage/carousel/${slide.id}/${action}`,
        method: "patch",
        values: {},
      },
      {
        onSuccess: () => refetch(),
        onError: (err: any) =>
          alert(err?.response?.data?.message ?? "Erreur lors du changement de statut"),
      },
    );
  };

  /**
   * Réordonne en swapant la slide avec sa voisine. Envoie l'ENSEMBLE des slides
   * touchées avec leurs nouveaux displayOrder pour rester atomique côté backend
   * (un seul appel `reorder`).
   */
  const move = (slide: CarouselSlide, direction: "up" | "down") => {
    const idx = slides.findIndex((s) => s.id === slide.id);
    if (idx < 0) return;
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= slides.length) return;

    const a = slides[idx];
    const b = slides[swapIdx];

    customMutate(
      {
        url: `${ANNOUNCEMENTS_SERVICE_URL}/admin/homepage/carousel/reorder`,
        method: "patch",
        values: {
          items: [
            { id: a.id, displayOrder: b.displayOrder },
            { id: b.id, displayOrder: a.displayOrder },
          ],
        },
      },
      {
        onSuccess: () => refetch(),
        onError: (err: any) =>
          alert(err?.response?.data?.message ?? "Erreur lors du réordonnancement"),
      },
    );
  };

  // -- Render --------------------------------------------------------------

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
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <GalleryHorizontalEnd size={22} /> Carousel de la home
            </h1>
          </div>
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={18} /> Nouvelle slide
          </button>
        </div>

        <div className="card bg-base-100 shadow-xl">
          <div className="card-body p-0">
            {query.isLoading ? (
              <div className="flex justify-center py-12">
                <span className="loading loading-spinner loading-lg text-primary" />
              </div>
            ) : slides.length === 0 ? (
              <div className="text-center py-12 text-base-content/70">
                Aucune slide. Créez-en une pour commencer.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="table">
                  <thead>
                    <tr>
                      <th className="w-16">Ordre</th>
                      <th className="w-24">Image</th>
                      <th>Titre</th>
                      <th>Cible</th>
                      <th>Période</th>
                      <th className="w-24">Statut</th>
                      <th className="w-44">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {slides.map((slide, idx) => (
                      <SlideRow
                        key={slide.id}
                        slide={slide}
                        isFirst={idx === 0}
                        isLast={idx === slides.length - 1}
                        onMove={move}
                        onToggle={toggleActive}
                        onEdit={openEdit}
                        onDelete={(s) => setSlideToDelete(s)}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal Créer */}
      <SlideModal
        id="create_slide_modal"
        title="Nouvelle slide"
        form={form}
        setForm={setForm}
        categories={categoriesFlat}
        formError={formError}
        submitting={submitting}
        onCancel={() => closeModal("create_slide_modal")}
        onSubmit={() => submit("create")}
      />

      {/* Modal Modifier */}
      <SlideModal
        id="edit_slide_modal"
        title={`Modifier — ${editing?.title ?? editing?.id ?? ""}`}
        form={form}
        setForm={setForm}
        categories={categoriesFlat}
        formError={formError}
        submitting={submitting}
        onCancel={() => closeModal("edit_slide_modal")}
        onSubmit={() => submit("edit")}
      />

      <ConfirmDialog
        open={!!slideToDelete}
        title="Supprimer cette slide ?"
        message={
          <>
            La slide{" "}
            <span className="font-semibold">
              « {slideToDelete?.title ?? slideToDelete?.id} »
            </span>{" "}
            sera supprimée définitivement.
          </>
        }
        confirmLabel="Supprimer"
        onCancel={() => setSlideToDelete(null)}
        onConfirm={confirmDelete}
      />
    </MainLayout>
  );
}

// ============================================================================
// Sous-composants
// ============================================================================

interface SlideRowProps {
  slide: CarouselSlide;
  isFirst: boolean;
  isLast: boolean;
  onMove: (slide: CarouselSlide, direction: "up" | "down") => void;
  onToggle: (slide: CarouselSlide) => void;
  onEdit: (slide: CarouselSlide) => void;
  onDelete: (slide: CarouselSlide) => void;
}

function SlideRow({
  slide,
  isFirst,
  isLast,
  onMove,
  onToggle,
  onEdit,
  onDelete,
}: SlideRowProps) {
  const start = slide.startsAt ? new Date(slide.startsAt).toLocaleString() : "—";
  const end = slide.endsAt ? new Date(slide.endsAt).toLocaleString() : "—";
  return (
    <tr className="border-b border-base-200 hover:bg-base-200/50">
      <td className="p-2 align-middle">
        <div className="flex items-center gap-1">
          <span className="font-mono text-sm">{slide.displayOrder}</span>
          <div className="flex flex-col">
            <button
              type="button"
              className="btn btn-ghost btn-xs btn-square"
              disabled={isFirst}
              onClick={() => onMove(slide, "up")}
              title="Monter"
            >
              <ArrowUp size={12} />
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-xs btn-square"
              disabled={isLast}
              onClick={() => onMove(slide, "down")}
              title="Descendre"
            >
              <ArrowDown size={12} />
            </button>
          </div>
        </div>
      </td>
      <td className="p-2 align-middle">
        {slide.imageUrl ? (
          <div className="relative w-20 h-12 rounded overflow-hidden bg-base-200">
            <Image
              src={slide.imageUrl}
              alt=""
              fill
              className="object-cover"
              sizes="80px"
              unoptimized
            />
          </div>
        ) : (
          <span className="text-base-content/40 text-xs flex items-center gap-1">
            <ImageIcon size={14} /> —
          </span>
        )}
      </td>
      <td className="p-2 align-middle max-w-xs">
        <div className="font-medium truncate">{slide.title || "—"}</div>
        {slide.subtitle && (
          <div className="text-xs text-base-content/70 truncate">{slide.subtitle}</div>
        )}
      </td>
      <td className="p-2 align-middle">
        <TargetBadge slide={slide} />
      </td>
      <td className="p-2 align-middle text-xs">
        <div>du: {start}</div>
        <div>au: {end}</div>
      </td>
      <td className="p-2 align-middle">
        {slide.isActive ? (
          <span className="badge badge-success badge-sm">Active</span>
        ) : (
          <span className="badge badge-ghost badge-sm">Inactive</span>
        )}
      </td>
      <td className="p-2 align-middle">
        <div className="flex gap-1">
          <button
            type="button"
            className="btn btn-ghost btn-xs btn-square"
            onClick={() => onToggle(slide)}
            title={slide.isActive ? "Désactiver" : "Activer"}
          >
            {slide.isActive ? (
              <ToggleRight size={16} className="text-success" />
            ) : (
              <ToggleLeft size={16} />
            )}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-xs btn-square"
            onClick={() => onEdit(slide)}
            title="Modifier"
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-xs btn-square text-error"
            onClick={() => onDelete(slide)}
            title="Supprimer"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </td>
    </tr>
  );
}

function TargetBadge({ slide }: { slide: CarouselSlide }) {
  const label = TARGET_LABELS[slide.targetType];
  const detail =
    slide.targetType === "ANNOUNCEMENT" || slide.targetType === "ANNOUNCEMENTS"
      ? `${slide.announcementIds?.length ?? 0} annonce(s)`
      : slide.targetType === "PROMOTION"
        ? slide.promotionId
        : slide.targetType === "CATEGORY"
          ? slide.categoryId
          : slide.targetType === "EXTERNAL_URL"
            ? slide.externalUrl
            : "";

  return (
    <div className="flex flex-col gap-0.5">
      <span className="badge badge-outline badge-sm">{label}</span>
      {detail && (
        <span className="text-xs text-base-content/60 truncate max-w-[180px]">
          {slide.targetType === "EXTERNAL_URL" ? (
            <a
              href={String(detail)}
              target="_blank"
              rel="noopener noreferrer"
              className="link inline-flex items-center gap-1"
            >
              <ExternalLink size={10} /> {detail}
            </a>
          ) : (
            detail
          )}
        </span>
      )}
    </div>
  );
}

interface SlideModalProps {
  id: string;
  title: string;
  form: SlideFormState;
  setForm: React.Dispatch<React.SetStateAction<SlideFormState>>;
  categories: Array<{ id: string; label: string }>;
  formError: string | null;
  submitting: boolean;
  onCancel: () => void;
  onSubmit: () => void;
}

/**
 * Formulaire create/edit unifié — réutilisé pour les deux modes.
 * Les champs spécifiques à `targetType` (announcementIds, promotionId, …) sont
 * conditionnés au runtime, ce qui évite tout payload orphelin côté API.
 */
function SlideModal({
  id,
  title,
  form,
  setForm,
  categories,
  formError,
  submitting,
  onCancel,
  onSubmit,
}: SlideModalProps) {
  // Au changement de targetType, on nettoie les champs non pertinents pour éviter
  // de garder des valeurs résiduelles d'un type précédent.
  const setTargetType = (t: CarouselTargetType) => {
    setForm((f) => ({
      ...f,
      targetType: t,
      announcementIds: t === "ANNOUNCEMENT" || t === "ANNOUNCEMENTS" ? f.announcementIds : [],
      promotionId: t === "PROMOTION" ? f.promotionId : "",
      categoryId: t === "CATEGORY" ? f.categoryId : "",
      externalUrl: t === "EXTERNAL_URL" ? f.externalUrl : "",
    }));
  };

  return (
    <dialog id={id} className="modal" style={{ zIndex: 50 }}>
      <div className="modal-box max-w-3xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-lg">{title}</h3>
          <button
            type="button"
            className="btn btn-sm btn-circle btn-ghost"
            onClick={onCancel}
          >
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
          className="space-y-4"
        >
          {formError && (
            <div className="alert alert-error text-sm">
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="form-control">
              <label className="label"><span className="label-text">Titre</span></label>
              <input
                type="text"
                className="input input-bordered"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                maxLength={120}
              />
            </div>
            <div className="form-control">
              <label className="label"><span className="label-text">Sous-titre</span></label>
              <input
                type="text"
                className="input input-bordered"
                value={form.subtitle}
                onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))}
                maxLength={200}
              />
            </div>
          </div>

          <div className="form-control">
            <label className="label"><span className="label-text">Description</span></label>
            <textarea
              className="textarea textarea-bordered"
              rows={2}
              maxLength={500}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="form-control sm:col-span-2">
              <label className="label">
                <span className="label-text">Image principale (URL) *</span>
              </label>
              <input
                type="url"
                className="input input-bordered"
                value={form.imageUrl}
                onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
                placeholder="https://minio.lebonplan.cm/..."
                required
              />
            </div>
            <div className="form-control">
              <label className="label"><span className="label-text">Ordre</span></label>
              <input
                type="number"
                min={0}
                className="input input-bordered"
                value={form.displayOrder}
                onChange={(e) => setForm((f) => ({ ...f, displayOrder: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="form-control">
              <label className="label"><span className="label-text">Image mobile (URL)</span></label>
              <input
                type="url"
                className="input input-bordered"
                value={form.mobileImageUrl}
                onChange={(e) => setForm((f) => ({ ...f, mobileImageUrl: e.target.value }))}
              />
            </div>
            <div className="form-control">
              <label className="label"><span className="label-text">Image de fond (URL)</span></label>
              <input
                type="url"
                className="input input-bordered"
                value={form.backgroundImageUrl}
                onChange={(e) => setForm((f) => ({ ...f, backgroundImageUrl: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="form-control sm:col-span-1">
              <label className="label"><span className="label-text">Type de cible</span></label>
              <select
                className="select select-bordered"
                value={form.targetType}
                onChange={(e) => setTargetType(e.target.value as CarouselTargetType)}
              >
                {CAROUSEL_TARGET_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {TARGET_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-control sm:col-span-2 flex flex-row items-end gap-3">
              <label className="label cursor-pointer gap-2">
                <span className="label-text">Active</span>
                <input
                  type="checkbox"
                  className="toggle toggle-success"
                  checked={form.isActive}
                  onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                />
              </label>
            </div>
          </div>

          <TargetSpecificFields form={form} setForm={setForm} categories={categories} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="form-control">
              <label className="label"><span className="label-text">Date de début</span></label>
              <input
                type="datetime-local"
                className="input input-bordered"
                value={form.startsAt}
                onChange={(e) => setForm((f) => ({ ...f, startsAt: e.target.value }))}
              />
            </div>
            <div className="form-control">
              <label className="label"><span className="label-text">Date de fin</span></label>
              <input
                type="datetime-local"
                className="input input-bordered"
                value={form.endsAt}
                onChange={(e) => setForm((f) => ({ ...f, endsAt: e.target.value }))}
              />
            </div>
          </div>

          <div className="modal-action">
            <button type="button" className="btn btn-ghost" onClick={onCancel}>
              Annuler
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? (
                <>
                  <span className="loading loading-spinner loading-sm" />
                  Enregistrement…
                </>
              ) : (
                "Enregistrer"
              )}
            </button>
          </div>
        </form>
      </div>
      <form method="dialog" className="modal-backdrop">
        <button type="button" onClick={onCancel}>Fermer</button>
      </form>
    </dialog>
  );
}

function TargetSpecificFields({
  form,
  setForm,
  categories,
}: {
  form: SlideFormState;
  setForm: React.Dispatch<React.SetStateAction<SlideFormState>>;
  categories: Array<{ id: string; label: string }>;
}) {
  switch (form.targetType) {
    case "NONE":
      return (
        <div className="text-sm text-base-content/60">
          Aucune cible : la slide ne sera pas cliquable.
        </div>
      );

    case "ANNOUNCEMENT":
    case "ANNOUNCEMENTS":
      return (
        <div className="form-control">
          <label className="label">
            <span className="label-text">
              {form.targetType === "ANNOUNCEMENT"
                ? "Annonce (1 seule)"
                : "Annonces (au moins 2)"}
            </span>
          </label>
          <AnnouncementMultiSelect
            value={form.announcementIds}
            maxSelected={form.targetType === "ANNOUNCEMENT" ? 1 : undefined}
            onChange={(ids) =>
              setForm((f) => ({ ...f, announcementIds: ids }))
            }
          />
          <p className="text-xs text-base-content/60 mt-1">
            Tape au moins 2 caractères pour rechercher.
          </p>
        </div>
      );

    case "PROMOTION":
      return (
        <div className="form-control">
          <label className="label"><span className="label-text">ID Promotion</span></label>
          <input
            type="text"
            className="input input-bordered"
            value={form.promotionId}
            onChange={(e) => setForm((f) => ({ ...f, promotionId: e.target.value }))}
            placeholder="ex: 65f1a2b3c4d5e6f7..."
          />
        </div>
      );

    case "CATEGORY":
      return (
        <div className="form-control">
          <label className="label"><span className="label-text">Catégorie</span></label>
          <select
            className="select select-bordered"
            value={form.categoryId}
            onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
          >
            <option value="">— Sélectionner —</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      );

    case "EXTERNAL_URL":
      return (
        <div className="form-control">
          <label className="label"><span className="label-text">URL externe</span></label>
          <input
            type="url"
            className="input input-bordered"
            value={form.externalUrl}
            onChange={(e) => setForm((f) => ({ ...f, externalUrl: e.target.value }))}
            placeholder="https://..."
            required
          />
          <p className="text-xs text-base-content/60 mt-1">
            S'ouvre dans un nouvel onglet (rel=&quot;noopener noreferrer&quot;).
          </p>
        </div>
      );

    default:
      return null;
  }
}
