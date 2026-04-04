"use client";

import React, { useState, useEffect, useRef } from "react";
import { useParams } from "next/navigation";
import { useCustomMutation } from "@refinedev/core";
import { translations } from "@/utils/i18n";
import { MainLayout } from "@/components/layout/main-layout";
import { QrCode, CheckCircle, XCircle, X } from "lucide-react";
import { LOGISTICS_SERVICE_URL, USER_KEY } from "@/config/services";
import { UserRole } from "@/models";
import { useSessionContextStore } from "@/stores/session-context.store";
import Cookies from "js-cookie";
import QrScanner from "qr-scanner";

/** Lieu de scan capturé en arrière-plan (traçabilité), jamais affiché à l'utilisateur. */
function getBackgroundLocation(mode: "qr" | "manual"): string {
  const ts = new Date().toISOString();
  const origin = "admin-panel";
  return mode === "qr" ? `${origin}|${ts}` : `${origin}|manual|${ts}`;
}

const ScanQrPage = () => {
  const { locale = "fr" } = useParams();
  const t = translations[locale as "fr" | "en"];
  const activeRole = useSessionContextStore((state) => state.activeRole);

  const [currentRole, setCurrentRole] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [manualTrackingCode, setManualTrackingCode] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const qrScannerRef = useRef<QrScanner | null>(null);

  const { mutate: scanPackage, mutation: scanMutation } = useCustomMutation();
  const isLoading = scanMutation.isPending;

  useEffect(() => {
    if (activeRole === UserRole.TRANSPORTER || activeRole === UserRole.RELAY_POINT_REPRESENTATIVE) {
      setCurrentRole(activeRole);
      return;
    }
    const userData = Cookies.get(USER_KEY);
    if (userData) {
      try {
        const user = JSON.parse(userData);
        const roles = user.roles?.map((r: { roleName?: string }) => r.roleName) || [];
        if (roles.includes(UserRole.TRANSPORTER)) setCurrentRole(UserRole.TRANSPORTER);
        else if (roles.includes(UserRole.RELAY_POINT_REPRESENTATIVE)) setCurrentRole(UserRole.RELAY_POINT_REPRESENTATIVE);
        else setCurrentRole(null);
      } catch {
        setCurrentRole(null);
      }
    } else {
      setCurrentRole(null);
    }
  }, [activeRole]);

  useEffect(() => {
    if (!isScanning || !videoRef.current || qrScannerRef.current) return;
    const initScanner = async () => {
      try {
        const scanner = new QrScanner(
          videoRef.current!,
          handleQrCodeDetected,
          {
            returnDetailedScanResult: true,
            highlightScanRegion: true,
            highlightCodeOutline: true,
            preferredCamera: "environment",
          }
        );
        qrScannerRef.current = scanner;
        await scanner.start();
      } catch {
        setScanResult({
          type: "error",
          message: "Impossible d'accéder à la caméra. Vérifiez les permissions.",
        });
        setIsScanning(false);
      }
    };
    initScanner();
  }, [isScanning]);

  useEffect(() => {
    return () => {
      if (qrScannerRef.current) {
        qrScannerRef.current.stop();
        qrScannerRef.current.destroy();
        qrScannerRef.current = null;
      }
    };
  }, []);

  const isTransporter = currentRole === UserRole.TRANSPORTER;

  const handleQrCodeDetected = (result: QrScanner.ScanResult) => {
    stopScanning();
    scanPackage(
      {
        url: `${LOGISTICS_SERVICE_URL}/packages/scan`,
        method: "post",
        values: {
          qrCode: result.data,
          location: getBackgroundLocation("qr"),
        },
      },
      {
        onSuccess: (data: unknown) => {
          const msg = (data as { message?: string })?.message;
          setScanResult({
            type: "success",
            message: msg || (isTransporter ? t.scanQr.packageTakenInCharge : t.scanQr.packageReceived),
          });
        },
        onError: (error: unknown) => {
          const message =
            error && typeof error === "object" && "response" in error
              ? (error as { response?: { data?: { message?: string } } }).response?.data?.message
              : undefined;
          setScanResult({ type: "error", message: message || t.scanQr.scanError });
        },
      }
    );
  };

  const startScanning = () => {
    setScanResult(null);
    setIsScanning(true);
  };

  const stopScanning = () => {
    if (qrScannerRef.current) {
      qrScannerRef.current.stop();
      qrScannerRef.current.destroy();
      qrScannerRef.current = null;
    }
    setIsScanning(false);
  };

  const hasLbpPrefix = (v: string) => /^LBP/i.test(v.trim());
  const displayPrefix = !hasLbpPrefix(manualTrackingCode) && manualTrackingCode.trim() !== "" ? "LBP-" : "";

  const handleManualSubmit = () => {
    const raw = manualTrackingCode.trim();
    if (!raw) return;
    setScanResult(null);
    const trackingCode = hasLbpPrefix(raw) ? raw : `LBP-${raw}`;
    scanPackage(
      {
        url: `${LOGISTICS_SERVICE_URL}/packages/manual-scan`,
        method: "post",
        values: {
          trackingCode,
          location: getBackgroundLocation("manual"),
        },
      },
      {
        onSuccess: (data: unknown) => {
          const msg = (data as { message?: string })?.message;
          setScanResult({
            type: "success",
            message: msg || (isTransporter ? t.scanQr.packageTakenInCharge : t.scanQr.packageReceived),
          });
          setManualTrackingCode("");
        },
        onError: (error: unknown) => {
          const message =
            error && typeof error === "object" && "response" in error
              ? (error as { response?: { data?: { message?: string } } }).response?.data?.message
              : undefined;
          setScanResult({ type: "error", message: message || t.scanQr.scanError });
        },
      }
    );
  };

  return (
    <MainLayout translations={t}>
      <div className="flex flex-col min-h-[60vh] p-4 md:p-6">
        <header className="text-center mb-8">
          <h1 className="text-2xl font-bold">
            {isTransporter ? t.scanQr.transporterTitle : t.scanQr.relayPointTitle}
          </h1>
          <p className="text-base-content/70 mt-2 max-w-md mx-auto">
            {isTransporter ? t.scanQr.transporterDescription : t.scanQr.relayPointDescription}
          </p>
        </header>

        {!isScanning ? (
          <div className="flex flex-col items-center gap-8 max-w-md mx-auto w-full">
            {/* Instructions à la place de l’icône caméra */}
            <section className="w-full card bg-base-100 border border-base-300 shadow-sm">
              <div className="card-body">
                <h2 className="card-title text-base">Instructions</h2>
                <ul className="text-sm text-base-content/70 space-y-1 list-disc list-inside">
                  <li>Cliquez sur le bouton pour activer la caméra</li>
                  <li>Placez le QR code du colis devant la caméra</li>
                  <li>Le statut du colis sera mis à jour automatiquement</li>
                </ul>
                <button
                  type="button"
                  className="btn btn-primary btn-lg mt-2"
                  onClick={startScanning}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <span className="loading loading-spinner" />
                  ) : (
                    <>
                      <QrCode size={22} />
                      {t.scanQr.scanButton}
                    </>
                  )}
                </button>
              </div>
            </section>

            <div className="divider text-base-content/50 text-sm">ou</div>

            {/* Saisie manuelle */}
            <section className="w-full card bg-base-100 border border-base-300 shadow-sm">
              <div className="card-body">
                <h2 className="card-title text-base">{t.scanQr.manualScan}</h2>
                <p className="text-sm text-base-content/70">{t.scanQr.manualScanLabel}</p>
                <div className="flex items-stretch gap-0 rounded-lg overflow-hidden border border-base-300 bg-base-100">
                  {displayPrefix && (
                    <span className="inline-flex items-center px-3 bg-base-200 text-base-content/70 text-sm border-r border-base-300">
                      LBP-
                    </span>
                  )}
                  <input
                    type="text"
                    value={manualTrackingCode}
                    onChange={(e) => setManualTrackingCode(e.target.value)}
                    placeholder={t.scanQr.manualScanPlaceholder}
                    className="input input-bordered flex-1 rounded-none border-0 min-w-0"
                    onKeyDown={(e) => e.key === "Enter" && handleManualSubmit()}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={handleManualSubmit}
                  disabled={isLoading || !manualTrackingCode.trim()}
                >
                  {isLoading ? <span className="loading loading-spinner loading-sm" /> : t.scanQr.submitManual}
                </button>
              </div>
            </section>

            {scanResult && (
              <div
                className={`alert max-w-md w-full ${scanResult.type === "success" ? "alert-success" : "alert-error"}`}
                role="alert"
              >
                {scanResult.type === "success" ? <CheckCircle size={22} /> : <XCircle size={22} />}
                <span>{scanResult.message}</span>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 max-w-md mx-auto w-full">
            <div className="relative w-full aspect-[4/3] max-h-[60vh] rounded-xl overflow-hidden bg-base-200">
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="loading loading-spinner loading-lg text-primary" />
              </div>
              <video
                ref={videoRef}
                className="w-full h-full object-cover relative z-10"
                autoPlay
                playsInline
                muted
              />
              <button
                type="button"
                className="btn btn-circle btn-error absolute top-3 right-3 z-20"
                onClick={stopScanning}
                aria-label="Fermer la caméra"
              >
                <X size={20} />
              </button>
            </div>
            <p className="text-sm font-medium">Positionnez le QR code devant la caméra</p>
            {isLoading && (
              <div className="alert alert-info alert-sm">
                <span className="loading loading-spinner loading-sm" />
                <span>Traitement en cours...</span>
              </div>
            )}
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default ScanQrPage;
