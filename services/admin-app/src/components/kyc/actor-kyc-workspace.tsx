"use client";

import React, { useMemo, useState } from "react";
import { useCustom } from "@refinedev/core";
import { Download, FileText, Eye, Upload, ShieldCheck, ShieldAlert, ShieldX } from "lucide-react";
import { LOGISTICS_SERVICE_URL } from "@/config/services";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { axiosInstance } from "@/utils/axios-instance";
import type {
  KycDocument,
  KycDocumentReviewStatus,
  KycDocumentType,
  KycStatus,
} from "@/models";

type ActorType = "transporter" | "relay-point" | "agency";
type WorkspaceMode = "profile" | "admin";

type ActorKycWorkspaceProps = {
  actorId: string;
  actorName: string;
  actorLabel: string;
  actorType: ActorType;
  kycStatus: KycStatus;
  mode: WorkspaceMode;
  refreshActor: () => Promise<unknown> | unknown;
};

const AVAILABLE_DOCUMENTS: Record<ActorType, KycDocumentType[]> = {
  transporter: ["IDENTITY_FRONT", "IDENTITY_BACK", "SELFIE", "DRIVING_LICENSE", "VEHICLE_PHOTO", "SIGNED_CONTRACT"],
  "relay-point": ["IDENTITY_FRONT", "IDENTITY_BACK", "SHOP_FRONT_PHOTO", "SHOP_INTERIOR_PHOTO", "SIGNED_CONTRACT"],
  agency: ["SIGNED_CONTRACT"],
};

const REQUIRED_DOCUMENTS: Record<ActorType, KycDocumentType[]> = {
  transporter: ["IDENTITY_FRONT", "IDENTITY_BACK", "SELFIE", "VEHICLE_PHOTO", "SIGNED_CONTRACT"],
  "relay-point": ["IDENTITY_FRONT", "IDENTITY_BACK", "SHOP_FRONT_PHOTO", "SHOP_INTERIOR_PHOTO", "SIGNED_CONTRACT"],
  agency: ["SIGNED_CONTRACT"],
};

const DOCUMENT_LABELS: Record<KycDocumentType, string> = {
  IDENTITY_FRONT: "Pièce d’identité recto",
  IDENTITY_BACK: "Pièce d’identité verso",
  SELFIE: "Photo du transporteur",
  DRIVING_LICENSE: "Permis de conduire",
  VEHICLE_PHOTO: "Photo du véhicule",
  SHOP_FRONT_PHOTO: "Photo extérieure du point relais",
  SHOP_INTERIOR_PHOTO: "Photo intérieure du point relais",
  SIGNED_CONTRACT: "Contrat signé",
};

const CONTRACT_TEMPLATE_URLS: Record<ActorType, string> = {
  transporter: `${LOGISTICS_SERVICE_URL}/kyc/contracts/transporter/template`,
  "relay-point": `${LOGISTICS_SERVICE_URL}/kyc/contracts/relay-point/template`,
  agency: `${LOGISTICS_SERVICE_URL}/kyc/contracts/agency/template`,
};

const STATUS_STYLES: Record<KycStatus | KycDocumentReviewStatus, string> = {
  pending: "badge-warning",
  approved: "badge-success",
  rejected: "badge-error",
  exempt: "badge-info",
};

const STATUS_LABELS: Record<KycStatus | KycDocumentReviewStatus, string> = {
  pending: "En attente",
  approved: "Validé",
  rejected: "Rejeté",
  exempt: "Activé via agence",
};

function statusIcon(status: KycStatus | KycDocumentReviewStatus) {
  if (status === "approved" || status === "exempt") return <ShieldCheck size={18} className="text-success" />;
  if (status === "rejected") return <ShieldX size={18} className="text-error" />;
  return <ShieldAlert size={18} className="text-warning" />;
}

function actorStatusLabel(status: KycStatus, actorType: ActorType) {
  if (status === "exempt" && actorType === "agency") {
    return "Activée B2B";
  }

  return STATUS_LABELS[status];
}

function actorPaths(actorType: ActorType, actorId: string, mode: WorkspaceMode) {
  const publicBase =
    actorType === "transporter"
      ? `${LOGISTICS_SERVICE_URL}/transporters/${actorId}`
      : actorType === "relay-point"
        ? `${LOGISTICS_SERVICE_URL}/relay-points/${actorId}`
        : `${LOGISTICS_SERVICE_URL}/agencies/me`;
  const adminBase =
    actorType === "transporter"
      ? `${LOGISTICS_SERVICE_URL}/admin/transporters/${actorId}`
      : actorType === "relay-point"
        ? `${LOGISTICS_SERVICE_URL}/admin/relay-points/${actorId}`
        : `${LOGISTICS_SERVICE_URL}/admin/agencies/${actorId}`;

  return {
    listUrl: `${mode === "admin" ? adminBase : publicBase}/kyc-documents`,
    uploadUrl: `${publicBase}/kyc-documents`,
    downloadUrl: (documentId: string) =>
      `${mode === "admin" ? adminBase : publicBase}/kyc-documents/${documentId}/download`,
    reviewUrl: (documentId: string) => `${adminBase}/kyc-documents/${documentId}/review`,
    approveActorUrl: actorType === "agency" ? `${adminBase}/exempt` : `${adminBase}/approve`,
    rejectActorUrl: `${adminBase}/reject`,
  };
}

export function ActorKycWorkspace({
  actorId,
  actorName,
  actorLabel,
  actorType,
  kycStatus,
  mode,
  refreshActor,
}: ActorKycWorkspaceProps) {
  const paths = actorPaths(actorType, actorId, mode);
  const contractTemplateUrl = CONTRACT_TEMPLATE_URLS[actorType];
  const requiredTypes = REQUIRED_DOCUMENTS[actorType];
  const availableTypes = AVAILABLE_DOCUMENTS[actorType];
  const [documentType, setDocumentType] = useState<KycDocumentType>(availableTypes[0]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [actingDocumentId, setActingDocumentId] = useState<string | null>(null);
  const [rejectingDocumentId, setRejectingDocumentId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [actorActionPending, setActorActionPending] = useState<"approve" | "reject" | null>(null);
  const [actorRejectReason, setActorRejectReason] = useState("");
  const [showApproveConfirm, setShowApproveConfirm] = useState(false);

  const { result, query } = useCustom<KycDocument[]>({
    url: paths.listUrl,
    method: "get",
    queryOptions: { enabled: !!actorId },
  });

  const documents = Array.isArray(result?.data) ? result.data : [];
  const latestByType = useMemo(() => {
    const map = new Map<KycDocumentType, KycDocument>();
    for (const document of documents) {
      if (!map.has(document.documentType)) {
        map.set(document.documentType, document);
      }
    }
    return map;
  }, [documents]);
  const checklistTypes = useMemo(() => {
    const extraTypes = documents
      .map((document) => document.documentType)
      .filter((type): type is KycDocumentType => !requiredTypes.includes(type));

    return [...requiredTypes, ...extraTypes.filter((type, index) => extraTypes.indexOf(type) === index)];
  }, [documents, requiredTypes]);

  const refreshAll = async () => {
    await query.refetch();
    await refreshActor();
  };

  const handleUpload = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedFile) {
      return;
    }

    const formData = new FormData();
    formData.append("file", selectedFile);
    formData.append("documentType", documentType);

    setUploading(true);
    try {
      await axiosInstance.post(paths.uploadUrl, formData);
      setSelectedFile(null);
      setDocumentType(availableTypes[0]);
      await refreshAll();
    } finally {
      setUploading(false);
    }
  };

  const handlePreview = async (document: KycDocument) => {
    const response = await axiosInstance.get<ArrayBuffer>(paths.downloadUrl(document.id), {
      responseType: "arraybuffer",
    });
    const blob = new Blob([response.data], { type: document.mimeType || "application/octet-stream" });
    const blobUrl = URL.createObjectURL(blob);
    window.open(blobUrl, "_blank", "noopener,noreferrer");
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
  };

  const downloadContractTemplate = async () => {
    try {
      const response = await axiosInstance.get<ArrayBuffer>(contractTemplateUrl, {
        responseType: "arraybuffer",
      });
      const blob = new Blob([response.data], { type: "application/pdf" });
      const blobUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      const actorSlug = actorType === "relay-point" ? "point-relais" : actorType;

      anchor.href = blobUrl;
      anchor.download = `contrat-partenaire-${actorSlug}-lebonplan.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
    } catch (error) {
      console.error("Failed to download contract template:", error);
      alert("Impossible de télécharger le modèle de contrat pour le moment.");
    }
  };

  const reviewDocument = async (
    document: KycDocument,
    status: KycDocumentReviewStatus,
    rejectionReason?: string,
  ) => {
    setActingDocumentId(document.id);
    try {
      await axiosInstance.post(paths.reviewUrl(document.id), {
        status,
        rejectionReason: status === "rejected" ? rejectionReason : undefined,
      });
      setRejectingDocumentId(null);
      setRejectReason("");
      await refreshAll();
    } finally {
      setActingDocumentId(null);
    }
  };

  const handleActorApprove = async () => {
    setActorActionPending("approve");
    try {
      await axiosInstance.post(paths.approveActorUrl, {});
      setShowApproveConfirm(false);
      await refreshAll();
    } finally {
      setActorActionPending(null);
    }
  };

  const handleActorReject = async () => {
    if (!actorRejectReason.trim()) {
      return;
    }
    setActorActionPending("reject");
    try {
      await axiosInstance.post(paths.rejectActorUrl, { reason: actorRejectReason.trim() });
      setActorRejectReason("");
      await refreshAll();
    } finally {
      setActorActionPending(null);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-base-300 bg-base-100 p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-base-300 bg-base-200 px-3 py-1 text-xs uppercase tracking-[0.24em] text-base-content/60">
              {actorLabel}
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-base-content">{actorName}</h2>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-base-content/70">
                Déposez, relisez et validez les pièces KYC depuis un seul écran. Les informations métier comme le téléphone, le nom commercial ou la zone de travail restent sur le profil de l’acteur.
              </p>
            </div>
          </div>
          <div className="flex min-w-[240px] flex-col gap-3 rounded-2xl border border-base-300 bg-base-200/60 p-4">
            <div className="flex items-center justify-between gap-3">
              {statusIcon(kycStatus)}
              <div className="min-w-0 flex-1">
                <div className="text-xs uppercase tracking-[0.2em] text-base-content/50">Statut KYC</div>
              </div>
              <div className={`badge ${STATUS_STYLES[kycStatus]} shrink-0`}>
                {actorStatusLabel(kycStatus, actorType)}
              </div>
            </div>
            <div className="text-xs leading-5 text-base-content/60">
              {requiredTypes.length} pièce(s) attendue(s), {documents.length} version(s) déjà déposée(s).
            </div>
            {actorType === "transporter" ? (
              <div className="text-xs leading-5 text-base-content/60">
                Le permis est facultatif pour les transporteurs.
              </div>
            ) : null}
            {actorType === "agency" ? (
              <div className="text-xs leading-5 text-base-content/60">
                L’agence reste invisible dans les flows métier tant qu’un admin ne l’a pas activée.
              </div>
            ) : null}
          </div>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-3xl border border-base-300 bg-base-100 p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <FileText size={18} className="text-primary" />
            <h3 className="text-lg font-semibold">Checklist KYC</h3>
          </div>
          <div className="space-y-3">
            {checklistTypes.map((type) => {
              const document = latestByType.get(type);
              const isRequired = requiredTypes.includes(type);
              return (
                <div key={type} className="rounded-2xl border border-base-300 bg-base-50 p-4">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                      <div className="font-medium text-base-content">
                        {DOCUMENT_LABELS[type]}{isRequired ? "" : " (optionnel)"}
                      </div>
                      <div className="mt-1 text-sm text-base-content/65">
                        {document
                          ? `${document.originalFilename} · ${new Date(document.updatedAt).toLocaleString()}`
                          : isRequired
                            ? "Aucun document déposé pour cette exigence."
                            : "Aucun document optionnel déposé."}
                      </div>
                      {document?.rejectionReason ? (
                        <div className="mt-2 rounded-xl border border-error/20 bg-error/10 px-3 py-2 text-sm text-error">
                          Motif de rejet: {document.rejectionReason}
                        </div>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`badge ${STATUS_STYLES[document?.status ?? "pending"]}`}>
                        {document ? STATUS_LABELS[document.status] : "Manquant"}
                      </span>
                      {document ? (
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost gap-2"
                          onClick={() => handlePreview(document)}
                        >
                          <Eye size={16} />
                          Ouvrir
                        </button>
                      ) : null}
                      {type === "SIGNED_CONTRACT" ? (
                        <button
                          type="button"
                          className="btn btn-sm btn-ghost gap-2"
                          onClick={downloadContractTemplate}
                        >
                          <Download size={16} />
                          Modèle
                        </button>
                      ) : null}
                      {mode === "admin" && document ? (
                        <>
                          <button
                            type="button"
                            className="btn btn-sm btn-success"
                            disabled={actingDocumentId === document.id}
                            onClick={() => reviewDocument(document, "approved")}
                          >
                            Valider
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-warning"
                            disabled={actingDocumentId === document.id}
                            onClick={() => {
                              setRejectingDocumentId(document.id);
                              setRejectReason(document.rejectionReason || "");
                            }}
                          >
                            Rejeter
                          </button>
                        </>
                      ) : null}
                    </div>
                  </div>
                  {mode === "admin" && document && rejectingDocumentId === document.id ? (
                    <div className="mt-3 flex flex-col gap-3 rounded-2xl border border-base-300 bg-base-100 p-3">
                      <textarea
                        className="textarea textarea-bordered w-full"
                        rows={3}
                        placeholder="Motif du rejet"
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => {
                            setRejectingDocumentId(null);
                            setRejectReason("");
                          }}
                        >
                          Annuler
                        </button>
                        <button
                          type="button"
                          className="btn btn-warning btn-sm"
                          disabled={!rejectReason.trim() || actingDocumentId === document.id}
                          onClick={() => reviewDocument(document, "rejected", rejectReason.trim())}
                        >
                          Confirmer le rejet
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          {mode === "profile" ? (
            <section className="rounded-3xl border border-base-300 bg-base-100 p-6 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <Upload size={18} className="text-primary" />
                <h3 className="text-lg font-semibold">Déposer une pièce</h3>
              </div>
              <form onSubmit={handleUpload} className="space-y-4">
                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Type de document</span>
                  </label>
                  <select
                    className="select select-bordered w-full"
                    value={documentType}
                    onChange={(e) => setDocumentType(e.target.value as KycDocumentType)}
                  >
                    {availableTypes.map((type) => (
                      <option key={type} value={type}>
                        {DOCUMENT_LABELS[type]}{requiredTypes.includes(type) ? "" : " (optionnel)"}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Fichier</span>
                  </label>
                  <input
                    type="file"
                    className="file-input file-input-bordered w-full"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                    accept="image/*,.pdf"
                  />
                </div>
                {documentType === "SIGNED_CONTRACT" ? (
                  <div className="rounded-2xl border border-base-300 bg-base-200/60 px-4 py-3 text-sm text-base-content/75">
                    Téléchargez d’abord le modèle de contrat, faites-le signer, puis revenez ici pour téléverser la version
                    finale.
                    <div className="mt-3">
                      <button type="button" onClick={downloadContractTemplate} className="btn btn-sm btn-outline gap-2">
                        <Download size={15} />
                        Télécharger le modèle
                      </button>
                    </div>
                  </div>
                ) : null}
                <button type="submit" className="btn btn-primary w-full" disabled={!selectedFile || uploading}>
                  {uploading ? <span className="loading loading-spinner loading-sm" /> : "Envoyer le document"}
                </button>
              </form>
            </section>
          ) : (
            <section className="rounded-3xl border border-base-300 bg-base-100 p-6 shadow-sm">
              <div className="mb-4 flex items-center gap-2">
                <ShieldCheck size={18} className="text-primary" />
                <h3 className="text-lg font-semibold">Décision globale</h3>
              </div>
              <div className="space-y-3">
                <button
                  type="button"
                  className="btn btn-success w-full"
                  disabled={actorActionPending !== null}
                  onClick={() => setShowApproveConfirm(true)}
                >
                  {actorType === "agency" ? "Activer l’agence" : "Valider le dossier KYC"}
                </button>
                <textarea
                  className="textarea textarea-bordered w-full"
                  rows={3}
                  placeholder="Motif du rejet global"
                  value={actorRejectReason}
                  onChange={(e) => setActorRejectReason(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-warning w-full"
                  disabled={!actorRejectReason.trim() || actorActionPending !== null}
                  onClick={handleActorReject}
                >
                  Rejeter le dossier KYC
                </button>
              </div>
            </section>
          )}

          <section className="rounded-3xl border border-base-300 bg-base-100 p-6 shadow-sm">
            <h3 className="text-lg font-semibold">Historique des dépôts</h3>
            <div className="mt-4 space-y-3">
              {documents.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-base-300 px-4 py-6 text-sm text-base-content/60">
                  Aucun document KYC n’a encore été déposé.
                </div>
              ) : (
                documents.map((document) => (
                  <div key={document.id} className="flex items-center justify-between gap-3 rounded-2xl border border-base-300 px-4 py-3">
                    <div className="min-w-0">
                      <div className="truncate font-medium">{document.originalFilename}</div>
                      <div className="text-xs text-base-content/60">
                        {DOCUMENT_LABELS[document.documentType]} · {new Date(document.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`badge ${STATUS_STYLES[document.status]}`}>{STATUS_LABELS[document.status]}</span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => handlePreview(document)}
                        title="Ouvrir le document"
                        aria-label={`Ouvrir ${DOCUMENT_LABELS[document.documentType]}`}
                      >
                        <Eye size={15} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </section>
      <ConfirmDialog
        open={showApproveConfirm}
        title={actorType === "agency" ? "Activer l’agence" : "Valider le dossier KYC"}
        message={
          actorType === "agency"
            ? "L’agence sera activée par décision admin, même sans contrat déposé."
            : "Le dossier KYC sera validé globalement."
        }
        confirmLabel={actorType === "agency" ? "Activer l’agence" : "Valider le dossier"}
        confirmClassName="btn btn-success"
        busy={actorActionPending === "approve"}
        onCancel={() => setShowApproveConfirm(false)}
        onConfirm={handleActorApprove}
      />
    </div>
  );
}
