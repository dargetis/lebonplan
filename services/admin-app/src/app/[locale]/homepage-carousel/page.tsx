"use client";

import React, { useEffect, useMemo, useState } from "react";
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
  Type,
  Images,
  Target,
  CalendarRange,
  AlertCircle,
  Eye,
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
    imageFile: null,
    mobileImageUrl: s.mobileImageUrl ?? "",
    mobileImageFile: null,
    backgroundImageUrl: s.backgroundImageUrl ?? "",
    backgroundImageFile: null,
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

function appendIfPresent(payload: FormData, key: string, value: string) {
  const normalized = value.trim();
  if (normalized) {
    payload.append(key, normalized);
  }
}

/**
 * Construit le payload multipart pour le backend.
 * - les champs texte restent pilotés par FormData ;
 * - les images sont envoyées comme fichiers si l'utilisateur en choisit ;
 * - les URLs existantes sont conservées en édition si aucun nouveau fichier n'est fourni.
 */
function formToPayload(form: SlideFormState): FormData {
  const payload = new FormData();

  appendIfPresent(payload, "title", form.title);
  appendIfPresent(payload, "subtitle", form.subtitle);
  appendIfPresent(payload, "description", form.description);
  appendIfPresent(payload, "imageUrl", form.imageUrl);
  appendIfPresent(payload, "mobileImageUrl", form.mobileImageUrl);
  appendIfPresent(payload, "backgroundImageUrl", form.backgroundImageUrl);

  if (form.imageFile) {
    payload.append("image", form.imageFile);
  }
  if (form.mobileImageFile) {
    payload.append("mobileImage", form.mobileImageFile);
  }
  if (form.backgroundImageFile) {
    payload.append("backgroundImage", form.backgroundImageFile);
  }

  payload.append("displayOrder", String(Number(form.displayOrder) || 0));
  payload.append("isActive", String(form.isActive));
  payload.append("targetType", form.targetType);

  if (form.startsAt) {
    payload.append("startsAt", new Date(form.startsAt).toISOString());
  }
  if (form.endsAt) {
    payload.append("endsAt", new Date(form.endsAt).toISOString());
  }

  switch (form.targetType) {
    case "ANNOUNCEMENT":
    case "ANNOUNCEMENTS":
      form.announcementIds.forEach((announcementId) => {
        payload.append("announcementIds", announcementId);
      });
      break;
    case "PROMOTION":
      appendIfPresent(payload, "promotionId", form.promotionId);
      break;
    case "CATEGORY":
      appendIfPresent(payload, "categoryId", form.categoryId);
      break;
    case "EXTERNAL_URL":
      appendIfPresent(payload, "externalUrl", form.externalUrl);
      break;
    case "NONE":
    default:
      break;
  }

  return payload;
}

/**
 * Validation côté UI alignée sur la validation backend (HomepageService.validateBusinessRules).
 * Renvoie le 1er message d'erreur trouvé, ou null si tout est OK.
 */
function validateForm(form: SlideFormState): string | null {
  if (!form.imageFile && !form.imageUrl.trim()) {
    return "L'image principale est obligatoire";
  }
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

  /** Slides activées mais non visibles sur le frontend à cause des dates */
  const hiddenActiveSlides = useMemo(
    () =>
      slides.filter(
        (s) => s.isActive && getSlideVisibility(s) !== "visible",
      ),
    [slides],
  );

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

        {hiddenActiveSlides.length > 0 && (
          <div role="alert" className="alert alert-warning shadow">
            <AlertCircle size={18} />
            <div>
              <span className="font-semibold">
                {hiddenActiveSlides.length} slide{hiddenActiveSlides.length > 1 ? "s" : ""} activée{hiddenActiveSlides.length > 1 ? "s" : ""} mais non visible{hiddenActiveSlides.length > 1 ? "s" : ""} sur le frontend.
              </span>
              <p className="text-sm mt-0.5">
                La date de début est future, la date de fin est expirée, ou les deux dates sont inversées.
                Éditez la slide et effacez ou corrigez les dates (laissez vide = toujours visible).
              </p>
            </div>
          </div>
        )}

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

type SlideVisibility =
  | "visible"
  | "inactive"
  | "not_started"
  | "expired"
  | "invalid_dates";

function getSlideVisibility(slide: CarouselSlide): SlideVisibility {
  if (!slide.isActive) return "inactive";
  const now = new Date();
  if (slide.startsAt && slide.endsAt && new Date(slide.startsAt) >= new Date(slide.endsAt)) {
    return "invalid_dates";
  }
  if (slide.startsAt && new Date(slide.startsAt) > now) return "not_started";
  if (slide.endsAt && new Date(slide.endsAt) < now) return "expired";
  return "visible";
}

const VISIBILITY_BADGE: Record<SlideVisibility, { label: string; className: string; title: string }> = {
  visible: {
    label: "Visible",
    className: "badge-success",
    title: "Cette slide s'affiche sur le frontend",
  },
  inactive: {
    label: "Inactive",
    className: "badge-ghost",
    title: "Désactivée manuellement",
  },
  not_started: {
    label: "Pas encore active",
    className: "badge-warning",
    title: "La date de début est dans le futur — la slide n'apparaît pas encore",
  },
  expired: {
    label: "Expirée",
    className: "badge-error",
    title: "La date de fin est dépassée — la slide n'apparaît plus",
  },
  invalid_dates: {
    label: "Dates invalides",
    className: "badge-error",
    title: "La date de début est postérieure à la date de fin — modifiez ou effacez les dates",
  },
};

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
  const visibility = getSlideVisibility(slide);
  const badge = VISIBILITY_BADGE[visibility];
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
        {(visibility === "invalid_dates" || visibility === "not_started" || visibility === "expired") && (
          <div className="mt-1 flex items-center gap-1 text-error font-medium">
            <AlertCircle size={11} />
            {visibility === "invalid_dates" && "Dates inversées"}
            {visibility === "not_started" && "Pas encore démarrée"}
            {visibility === "expired" && "Expirée"}
          </div>
        )}
      </td>
      <td className="p-2 align-middle">
        <div className="flex flex-col gap-1">
          <span
            className={`badge badge-sm ${badge.className}`}
            title={badge.title}
          >
            {badge.label}
          </span>
          {slide.isActive && visibility !== "visible" && (
            <span className="badge badge-ghost badge-sm" title="Activée mais non visible (dates)">
              Activée
            </span>
          )}
        </div>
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

function SectionHeader({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-2 pt-2">
      <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-primary/10 text-primary shrink-0">
        {icon}
      </div>
      <span className="text-sm font-semibold text-base-content/80 uppercase tracking-wide">{label}</span>
      <div className="flex-1 h-px bg-base-300" />
    </div>
  );
}

function MediaPreview({
  file,
  fallbackUrl,
  alt,
}: {
  file: File | null;
  fallbackUrl?: string;
  alt: string;
}) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(fallbackUrl?.trim() || null);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(fallbackUrl?.trim() || null);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [fallbackUrl, file]);

  if (!previewUrl) {
    return null;
  }

  return (
    <div className="rounded-xl overflow-hidden border border-base-300 relative aspect-video bg-base-200">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={previewUrl} alt={alt} className="h-full w-full object-cover" />
      <div className="absolute top-2 left-2 badge badge-sm badge-neutral gap-1 opacity-80">
        <Eye size={10} /> Aperçu
      </div>
    </div>
  );
}

function FileUploadField({
  label,
  required,
  file,
  existingUrl,
  accept = "image/*",
  hint,
  onFileChange,
}: {
  label: string;
  required?: boolean;
  file: File | null;
  existingUrl?: string;
  accept?: string;
  hint?: string;
  onFileChange: (file: File | null) => void;
}) {
  const hasExistingAsset = Boolean(existingUrl?.trim());

  return (
    <div className="form-control">
      <label className="label pb-1">
        <span className="label-text font-medium">
          {label}
          {required ? <span className="text-error"> *</span> : null}
        </span>
        {!file && hasExistingAsset ? (
          <span className="label-text-alt text-base-content/50">média actuel conservé</span>
        ) : null}
      </label>
      <input
        type="file"
        accept={accept}
        className="file-input file-input-bordered file-input-sm w-full"
        onChange={(e) => onFileChange(e.target.files?.[0] ?? null)}
      />
      <div className="mt-1.5 flex min-h-5 items-center gap-2 text-xs text-base-content/55">
        {file ? (
          <span className="truncate">{file.name}</span>
        ) : hint ? (
          <span>{hint}</span>
        ) : hasExistingAsset ? (
          <span className="truncate">Fichier déjà enregistré</span>
        ) : (
          <span>Aucun fichier sélectionné</span>
        )}
      </div>
    </div>
  );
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

  const isCreate = id === "create_slide_modal";

  return (
    <dialog id={id} className="modal" style={{ zIndex: 50 }}>
      <div className="modal-box max-w-2xl p-0 overflow-hidden flex flex-col max-h-[90vh]">
        {/* En-tête */}
        <div className={`flex items-center justify-between px-6 py-4 border-b border-base-300 ${isCreate ? "bg-primary/5" : "bg-base-200/60"}`}>
          <div className="flex items-center gap-3">
            <div className={`flex items-center justify-center w-9 h-9 rounded-xl ${isCreate ? "bg-primary text-primary-content" : "bg-base-300 text-base-content"}`}>
              <GalleryHorizontalEnd size={18} />
            </div>
            <div>
              <h3 className="font-bold text-base leading-tight">{title}</h3>
              <p className="text-xs text-base-content/50">{isCreate ? "Créer une nouvelle slide" : "Modifier les informations"}</p>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-circle btn-ghost"
            onClick={onCancel}
          >
            <X size={16} />
          </button>
        </div>

        {/* Corps scrollable */}
        <form
          onSubmit={(e) => { e.preventDefault(); onSubmit(); }}
          className="flex flex-col flex-1 overflow-hidden"
        >
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {formError && (
              <div className="alert alert-error text-sm py-3">
                <AlertCircle size={16} className="shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* Section : Contenu textuel */}
            <SectionHeader icon={<Type size={14} />} label="Contenu textuel" />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="form-control">
                <label className="label pb-1">
                  <span className="label-text font-medium">Titre</span>
                  <span className="label-text-alt text-base-content/40">{form.title.length}/120</span>
                </label>
                <input
                  type="text"
                  className="input input-bordered input-sm"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  maxLength={120}
                  placeholder="Titre accrocheur…"
                />
              </div>
              <div className="form-control">
                <label className="label pb-1">
                  <span className="label-text font-medium">Sous-titre</span>
                  <span className="label-text-alt text-base-content/40">{form.subtitle.length}/200</span>
                </label>
                <input
                  type="text"
                  className="input input-bordered input-sm"
                  value={form.subtitle}
                  onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))}
                  maxLength={200}
                  placeholder="Courte accroche…"
                />
              </div>
            </div>

            <div className="form-control w-full gap-2">
              <div className="flex w-full items-center justify-between">
                <span className="text-sm font-medium text-base-content">Description</span>
                <span className="text-xs text-base-content/40">{form.description.length}/500</span>
              </div>
              <textarea
                className="textarea textarea-bordered textarea-sm min-h-[112px] w-full"
                rows={4}
                maxLength={500}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Texte secondaire affiché sur la slide, sous le titre principal…"
              />
              <p className="text-xs text-base-content/50">
                Utilisez ce champ pour le bloc narratif de la slide.
              </p>
            </div>

            {/* Section : Médias */}
            <SectionHeader icon={<Images size={14} />} label="Médias" />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <FileUploadField
                  label="Image principale"
                  required
                  file={form.imageFile}
                  existingUrl={form.imageUrl}
                  hint="Fichier desktop principal de la slide"
                  onFileChange={(file) => setForm((f) => ({ ...f, imageFile: file }))}
                />
              </div>
              <div className="form-control">
                <label className="label pb-1">
                  <span className="label-text font-medium">Ordre d&apos;affichage</span>
                </label>
                <input
                  type="number"
                  min={0}
                  className="input input-bordered input-sm"
                  value={form.displayOrder}
                  onChange={(e) => setForm((f) => ({ ...f, displayOrder: e.target.value }))}
                />
              </div>
            </div>

            <MediaPreview
              file={form.imageFile}
              fallbackUrl={form.imageUrl}
              alt="Aperçu image principale"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FileUploadField
                label="Image mobile"
                file={form.mobileImageFile}
                existingUrl={form.mobileImageUrl}
                hint="Version recadrée pour smartphone"
                onFileChange={(file) => setForm((f) => ({ ...f, mobileImageFile: file }))}
              />
              <FileUploadField
                label="Image de fond"
                file={form.backgroundImageFile}
                existingUrl={form.backgroundImageUrl}
                hint="Illustration ou texture derrière la slide"
                onFileChange={(file) => setForm((f) => ({ ...f, backgroundImageFile: file }))}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <MediaPreview
                file={form.mobileImageFile}
                fallbackUrl={form.mobileImageUrl}
                alt="Aperçu image mobile"
              />
              <MediaPreview
                file={form.backgroundImageFile}
                fallbackUrl={form.backgroundImageUrl}
                alt="Aperçu image de fond"
              />
            </div>

            {/* Section : Comportement */}
            <SectionHeader icon={<Target size={14} />} label="Comportement & cible" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div className="form-control">
                <label className="label pb-1">
                  <span className="label-text font-medium">Type de cible</span>
                </label>
                <select
                  className="select select-bordered select-sm"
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
              <div className="form-control">
                <label className="label pb-1">
                  <span className="label-text font-medium">Statut</span>
                </label>
                <label className={`flex items-center gap-3 px-4 py-2 rounded-lg border cursor-pointer transition-colors ${form.isActive ? "border-success/40 bg-success/5" : "border-base-300 bg-base-200/50"}`}>
                  <input
                    type="checkbox"
                    className="toggle toggle-success toggle-sm"
                    checked={form.isActive}
                    onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                  />
                  <span className={`text-sm font-medium ${form.isActive ? "text-success" : "text-base-content/60"}`}>
                    {form.isActive ? "Active" : "Inactive"}
                  </span>
                </label>
              </div>
            </div>

            <TargetSpecificFields form={form} setForm={setForm} categories={categories} />

            {/* Section : Programmation */}
            <SectionHeader icon={<CalendarRange size={14} />} label="Programmation" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="form-control">
                <label className="label pb-1">
                  <span className="label-text font-medium">Date de début</span>
                  <span className="label-text-alt text-base-content/40">optionnel</span>
                </label>
                <input
                  type="datetime-local"
                  className="input input-bordered input-sm"
                  value={form.startsAt}
                  onChange={(e) => setForm((f) => ({ ...f, startsAt: e.target.value }))}
                />
              </div>
              <div className="form-control">
                <label className="label pb-1">
                  <span className="label-text font-medium">Date de fin</span>
                  <span className="label-text-alt text-base-content/40">optionnel</span>
                </label>
                <input
                  type="datetime-local"
                  className="input input-bordered input-sm"
                  value={form.endsAt}
                  onChange={(e) => setForm((f) => ({ ...f, endsAt: e.target.value }))}
                />
              </div>
            </div>
            {form.startsAt && form.endsAt && (
              <p className="text-xs text-base-content/50">
                La slide sera visible du{" "}
                <span className="font-medium text-base-content/70">{new Date(form.startsAt).toLocaleString("fr-FR")}</span>
                {" "}au{" "}
                <span className="font-medium text-base-content/70">{new Date(form.endsAt).toLocaleString("fr-FR")}</span>.
              </p>
            )}
          </div>

          {/* Pied de formulaire fixe */}
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-base-300 bg-base-100">
            <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>
              Annuler
            </button>
            <button type="submit" className="btn btn-primary btn-sm min-w-[130px]" disabled={submitting}>
              {submitting ? (
                <>
                  <span className="loading loading-spinner loading-xs" />
                  Enregistrement…
                </>
              ) : (
                isCreate ? "Créer la slide" : "Enregistrer"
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
        <div className="flex items-center gap-2 text-sm text-base-content/50 bg-base-200/60 rounded-lg px-4 py-3">
          <ImageIcon size={14} className="shrink-0" />
          La slide ne sera pas cliquable.
        </div>
      );

    case "ANNOUNCEMENT":
    case "ANNOUNCEMENTS":
      return (
        <div className="form-control">
          <label className="label pb-1">
            <span className="label-text font-medium">
              {form.targetType === "ANNOUNCEMENT" ? "Annonce ciblée (1 seule)" : "Annonces ciblées (≥ 2)"}
            </span>
          </label>
          <AnnouncementMultiSelect
            value={form.announcementIds}
            maxSelected={form.targetType === "ANNOUNCEMENT" ? 1 : undefined}
            onChange={(ids) => setForm((f) => ({ ...f, announcementIds: ids }))}
          />
          <p className="text-xs text-base-content/50 mt-1.5">
            Tapez au moins 2 caractères pour lancer la recherche.
          </p>
        </div>
      );

    case "PROMOTION":
      return (
        <div className="form-control">
          <label className="label pb-1">
            <span className="label-text font-medium">ID Promotion</span>
          </label>
          <input
            type="text"
            className="input input-bordered input-sm font-mono"
            value={form.promotionId}
            onChange={(e) => setForm((f) => ({ ...f, promotionId: e.target.value }))}
            placeholder="ex : 65f1a2b3c4d5e6f7…"
          />
        </div>
      );

    case "CATEGORY":
      return (
        <div className="form-control">
          <label className="label pb-1">
            <span className="label-text font-medium">Catégorie</span>
          </label>
          <select
            className="select select-bordered select-sm"
            value={form.categoryId}
            onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
          >
            <option value="">— Sélectionner une catégorie —</option>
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
          <label className="label pb-1">
            <span className="label-text font-medium">URL externe</span>
          </label>
          <input
            type="url"
            className="input input-bordered input-sm"
            value={form.externalUrl}
            onChange={(e) => setForm((f) => ({ ...f, externalUrl: e.target.value }))}
            placeholder="https://…"
            required
          />
          <p className="text-xs text-base-content/50 mt-1.5">
            S&apos;ouvre dans un nouvel onglet (rel=&quot;noopener noreferrer&quot;).
          </p>
        </div>
      );

    default:
      return null;
  }
}
