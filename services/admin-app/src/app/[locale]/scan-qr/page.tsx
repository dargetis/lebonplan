"use client";

import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import { useCustomMutation } from '@refinedev/core';
import { translations } from '@/utils/i18n';
import { MainLayout } from '@/components/layout/main-layout';
import { QrCode, CheckCircle, XCircle, Camera, X } from 'lucide-react';
import { LOGISTICS_SERVICE_URL } from '@/config/services';
import Cookies from 'js-cookie';
import { USER_KEY } from '@/config/services';
import QrScanner from 'qr-scanner';

const ScanQrPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [userRoles, setUserRoles] = useState<string[]>([]);
    const [scanResult, setScanResult] = useState<{type: 'success' | 'error', message: string} | null>(null);
    const [isScanning, setIsScanning] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);
    const qrScannerRef = useRef<QrScanner | null>(null);

    const { mutate: scanPackage, mutation: scanMutation } = useCustomMutation();
    const isLoading = scanMutation.isPending;

    useEffect(() => {
        // Récupérer les rôles de l'utilisateur
        const userData = Cookies.get(USER_KEY);
        if (userData) {
            try {
                const user = JSON.parse(userData);
                const roles = user.roles?.map((r: any) => r.roleName) || [];
                setUserRoles(roles);
            } catch (error) {
                console.error('Error parsing user data:', error);
            }
        }
    }, []);

    // Démarrer le scanner quand isScanning devient true et que videoRef est disponible
    useEffect(() => {
        if (isScanning && videoRef.current && !qrScannerRef.current) {
            const initScanner = async () => {
                try {
                    console.log('Initializing scanner in useEffect...');
                    const scanner = new QrScanner(
                        videoRef.current!,
                        handleQrCodeDetected,
                        {
                            returnDetailedScanResult: true,
                            highlightScanRegion: true,
                            highlightCodeOutline: true,
                            preferredCamera: 'environment',
                        }
                    );

                    qrScannerRef.current = scanner;
                    await scanner.start();
                    console.log('Scanner started successfully in useEffect');
                } catch (error) {
                    console.error('Error starting scanner in useEffect:', error);
                    setScanResult({
                        type: 'error',
                        message: 'Impossible d\'accéder à la caméra. Veuillez vérifier les permissions.'
                    });
                    setIsScanning(false);
                }
            };

            initScanner();
        }
    }, [isScanning]);

    // Cleanup du scanner lors du démontage
    useEffect(() => {
        return () => {
            if (qrScannerRef.current) {
                qrScannerRef.current.stop();
                qrScannerRef.current.destroy();
            }
        };
    }, []);

    const isTransporter = userRoles.includes('transporter');
    const isRelayPointRep = userRoles.includes('relay_point_representative');

    const handleQrCodeDetected = (result: QrScanner.ScanResult) => {
        const qrCodeData = result.data;

        // Arrêter le scanner
        stopScanning();

        // Envoyer le QR code scanné au backend
        scanPackage(
            {
                url: `${LOGISTICS_SERVICE_URL}/packages/scan`,
                method: "post",
                values: {
                    qrCode: qrCodeData,
                    location: 'Scan depuis admin panel'
                },
            },
            {
                onSuccess: (data: any) => {
                    setScanResult({
                        type: 'success',
                        message: data?.message || (isTransporter ? t.scanQr.packageTakenInCharge : t.scanQr.packageReceived)
                    });
                },
                onError: (error: any) => {
                    console.error('Scan error:', error);
                    setScanResult({
                        type: 'error',
                        message: error?.response?.data?.message || t.scanQr.scanError
                    });
                },
            }
        );
    };

    const startScanning = () => {
        console.log('startScanning called - setting isScanning to true');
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

    return (
        <MainLayout translations={t}>
            <div className="flex flex-col items-center justify-center space-y-6 min-h-[60vh] p-4">
                {!isScanning ? (
                    <>
                        <QrCode size={64} className="text-primary" />

                        <h1 className="text-2xl font-bold text-center">
                            {isTransporter ? t.scanQr.transporterTitle : t.scanQr.relayPointTitle}
                        </h1>

                        <p className="text-center text-gray-600 max-w-md">
                            {isTransporter ? t.scanQr.transporterDescription : t.scanQr.relayPointDescription}
                        </p>

                        <button
                            className="btn btn-primary btn-lg"
                            onClick={() => {
                                console.log('Button clicked!');
                                startScanning();
                            }}
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <span className="loading loading-spinner"></span>
                            ) : (
                                <>
                                    <Camera size={24} />
                                    {t.scanQr.scanButton}
                                </>
                            )}
                        </button>

                        {scanResult && (
                            <div className={`alert ${scanResult.type === 'success' ? 'alert-success' : 'alert-error'} max-w-md`}>
                                {scanResult.type === 'success' ? (
                                    <CheckCircle size={24} />
                                ) : (
                                    <XCircle size={24} />
                                )}
                                <span>{scanResult.message}</span>
                            </div>
                        )}

                        <div className="card bg-base-100 shadow-xl max-w-md">
                            <div className="card-body">
                                <h3 className="card-title text-sm">Instructions</h3>
                                <ul className="text-sm space-y-2 list-disc list-inside">
                                    <li>Cliquez sur le bouton pour activer la caméra</li>
                                    <li>Placez le QR code du colis devant la caméra</li>
                                    <li>Attendez la confirmation du scan</li>
                                    <li>Le statut du colis sera mis à jour automatiquement</li>
                                </ul>
                            </div>
                        </div>
                    </>
                ) : (
                    <>
                        <div className="relative w-full max-w-md">
                            {/* Skeleton/Placeholder pendant le chargement */}
                            <div className="absolute inset-0 border-4 border-dashed border-primary rounded-lg bg-base-200 flex items-center justify-center">
                                <div className="text-center space-y-4">
                                    <Camera size={48} className="text-primary mx-auto animate-pulse" />
                                    <p className="text-sm font-medium">Initialisation de la caméra...</p>
                                    <span className="loading loading-spinner loading-lg text-primary"></span>
                                </div>
                            </div>

                            <video
                                ref={videoRef}
                                className="w-full rounded-lg relative z-10"
                                style={{ maxHeight: '60vh' }}
                                autoPlay
                                playsInline
                            />
                            <button
                                className="btn btn-circle btn-error absolute top-4 right-4 z-20"
                                onClick={stopScanning}
                            >
                                <X size={24} />
                            </button>
                        </div>

                        <div className="text-center">
                            <p className="text-lg font-semibold">Positionnez le QR code devant la caméra</p>
                            <p className="text-sm text-gray-600 mt-2">Le scan se fera automatiquement</p>
                        </div>

                        {isLoading && (
                            <div className="alert alert-info">
                                <span className="loading loading-spinner"></span>
                                <span>Traitement en cours...</span>
                            </div>
                        )}
                    </>
                )}
            </div>
        </MainLayout>
    );
};

export default ScanQrPage;
