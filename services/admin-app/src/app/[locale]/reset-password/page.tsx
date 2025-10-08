"use client";

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useForgotPassword, useUpdatePassword } from '@refinedev/core';
import { translations } from '@/utils/i18n';
import { Eye, EyeOff, ArrowLeft } from 'lucide-react';
import Image from 'next/image';
import { useVerifyResetCode } from '@/hooks/useVerifyResetCode';

type Step = 'email' | 'code' | 'password';

const ResetPasswordPage = () => {
    const { locale = 'fr' } = useParams();
    const router = useRouter();
    const t = translations[locale as 'fr' | 'en'];

    const [currentStep, setCurrentStep] = useState<Step>('email');
    const [emailInput, setEmailInput] = useState('');
    const [codeInput, setCodeInput] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [successMessage, setSuccessMessage] = useState('');

    const { mutate: forgotPassword, isPending: isSendingCode } = useForgotPassword();
    const { mutate: updatePassword, isPending: isResettingPassword } = useUpdatePassword();
    const { verifyCode, isLoading: isVerifyingCode } = useVerifyResetCode();

    const handleSendCode = (e: React.FormEvent) => {
        e.preventDefault();
        if (!emailInput.trim()) return;

        setErrors({});
        forgotPassword(
            { email: emailInput },
            {
                onSuccess: (data) => {
                    if (data.success) {
                        setSuccessMessage(data.successNotification?.message || 'Code envoyé par email');
                        setCurrentStep('code');
                    } else {
                        setErrors({ email: data.error?.message || 'Erreur lors de l\'envoi du code' });
                    }
                }
            }
        );
    };

    const handleVerifyCode = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!codeInput.trim()) return;

        setErrors({});
        try {
            await verifyCode(emailInput, codeInput);
            setSuccessMessage('Code vérifié avec succès');
            setCurrentStep('password');
        } catch (error: any) {
            setErrors({ code: error?.response?.data?.message || 'Code invalide' });
        }
    };

    const handleResetPassword = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newPassword.trim() || newPassword !== confirmPassword) return;

        setErrors({});
        updatePassword(
            { newPassword },
            {
                onSuccess: (data) => {
                    if (data.success) {
                        setSuccessMessage(data.successNotification?.message || 'Mot de passe réinitialisé');
                        // Redirection automatique gérée par l'AuthProvider
                    } else {
                        setErrors({ newPassword: data.error?.message || 'Erreur lors de la réinitialisation' });
                    }
                }
            }
        );
    };

    const getStepTitle = () => {
        switch (currentStep) {
            case 'email': return t.auth.resetPassword;
            case 'code': return t.auth.verifyCode;
            case 'password': return t.auth.newPassword;
            default: return t.auth.resetPassword;
        }
    };

    const getStepDescription = () => {
        switch (currentStep) {
            case 'email': return 'Entrez votre adresse email pour recevoir un code de réinitialisation';
            case 'code': return 'Entrez le code reçu par email';
            case 'password': return 'Définissez votre nouveau mot de passe';
            default: return '';
        }
    };

    return (
        <div className="flex flex-col justify-center min-h-screen py-12 bg-base-200 sm:px-6 lg:px-8">
            <div className="mx-auto shadow-xl card w-96 bg-base-100">
                <div className="card-body">
                    <div className="mb-4 text-center">
                        <div className="flex items-center justify-center mb-2">
                            <Image
                                src="/04.png"
                                alt="LeBonPlan Logo"
                                width={180}
                                height={25}
                                loading='lazy'
                                className='hidden p-2 mr-2 dark:hidden'
                            />
                            <Image
                                src="/05.png"
                                alt="LeBonPlan Logo"
                                width={180}
                                height={25}
                                loading='lazy'
                                className='p-2 mr-2 not-dark:hidden'
                            />
                        </div>
                        <h2 className="text-xl font-bold">{getStepTitle()}</h2>
                        <p className="mt-2 text-sm text-base-content/70">{getStepDescription()}</p>
                    </div>

                    {/* Progress indicator */}
                    <div className="flex justify-center mb-6">
                        <div className="flex space-x-2">
                            {['email', 'code', 'password'].map((step, index) => (
                                <div
                                    key={step}
                                    className={`w-3 h-3 rounded-full ${currentStep === step
                                        ? 'bg-primary'
                                        : ['email', 'code', 'password'].indexOf(currentStep) > index
                                            ? 'bg-success'
                                            : 'bg-base-300'
                                        }`}
                                />
                            ))}
                        </div>
                    </div>

                    {successMessage && (
                        <div className="alert alert-success mb-4">
                            <span>{successMessage}</span>
                        </div>
                    )}

                    {/* Step 1: Email */}
                    {currentStep === 'email' && (
                        <form onSubmit={handleSendCode}>
                            <div className="w-full form-control">
                                <label className="label">
                                    <span className="label-text">{t.auth.email}</span>
                                </label>
                                <input
                                    type="email"
                                    placeholder="admin@lebonplan.com"
                                    className={`input input-bordered w-full ${errors.email ? 'input-error' : ''} ${!emailInput.trim() ? 'input-warning' : ''}`}
                                    value={emailInput}
                                    onChange={(e) => setEmailInput(e.target.value)}
                                    required
                                />
                                {errors.email && (
                                    <label className="label">
                                        <span className="label-text-alt text-error">{errors.email}</span>
                                    </label>
                                )}
                            </div>

                            <div className="mt-6 form-control">
                                <button
                                    type="submit"
                                    className={`btn btn-primary w-full ${isSendingCode ? 'loading' : ''}`}
                                    disabled={isSendingCode || !emailInput.trim()}
                                >
                                    {isSendingCode ? (
                                        <>
                                            <span className="loading loading-spinner loading-sm"></span>
                                            Envoi en cours...
                                        </>
                                    ) : (
                                        t.auth.sendCode
                                    )}
                                </button>
                            </div>
                        </form>
                    )}

                    {/* Step 2: Code verification */}
                    {currentStep === 'code' && (
                        <form onSubmit={handleVerifyCode}>
                            <div className="w-full form-control">
                                <label className="label">
                                    <span className="label-text">Code de vérification</span>
                                </label>
                                <input
                                    type="text"
                                    placeholder="123456"
                                    className={`input input-bordered w-full ${errors.code ? 'input-error' : ''} ${!codeInput.trim() ? 'input-warning' : ''}`}
                                    value={codeInput}
                                    onChange={(e) => setCodeInput(e.target.value)}
                                    required
                                />
                                {errors.code && (
                                    <label className="label">
                                        <span className="label-text-alt text-error">{errors.code}</span>
                                    </label>
                                )}
                            </div>

                            <div className="mt-6 form-control">
                                <button
                                    type="submit"
                                    className={`btn btn-primary w-full ${isVerifyingCode ? 'loading' : ''}`}
                                    disabled={isVerifyingCode || !codeInput.trim()}
                                >
                                    {isVerifyingCode ? (
                                        <>
                                            <span className="loading loading-spinner loading-sm"></span>
                                            Vérification...
                                        </>
                                    ) : (
                                        t.auth.verifyCode
                                    )}
                                </button>
                            </div>
                        </form>
                    )}

                    {/* Step 3: New password */}
                    {currentStep === 'password' && (
                        <form onSubmit={handleResetPassword}>
                            <div className="w-full form-control">
                                <label className="label">
                                    <span className="label-text">{t.auth.newPassword}</span>
                                </label>
                                <div className="relative">
                                    <input
                                        type={showNewPassword ? "text" : "password"}
                                        placeholder="••••••••"
                                        className={`input input-bordered w-full pr-10 ${errors.newPassword ? 'input-error' : ''} ${!newPassword.trim() ? 'input-warning' : ''}`}
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        required
                                    />
                                    <button
                                        type="button"
                                        className="absolute transform -translate-y-1/2 right-3 top-1/2 text-base-content/70 hover:text-base-content"
                                        onClick={() => setShowNewPassword(!showNewPassword)}
                                    >
                                        {showNewPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                    </button>
                                </div>
                                {errors.newPassword && (
                                    <label className="label">
                                        <span className="label-text-alt text-error">{errors.newPassword}</span>
                                    </label>
                                )}
                            </div>

                            <div className="w-full mt-4 form-control">
                                <label className="label">
                                    <span className="label-text">{t.auth.confirmPassword}</span>
                                </label>
                                <div className="relative">
                                    <input
                                        type={showConfirmPassword ? "text" : "password"}
                                        placeholder="••••••••"
                                        className={`input input-bordered w-full pr-10 ${errors.confirmPassword ? 'input-error' : ''} ${!confirmPassword.trim() || newPassword !== confirmPassword ? 'input-warning' : ''}`}
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        required
                                    />
                                    <button
                                        type="button"
                                        className="absolute transform -translate-y-1/2 right-3 top-1/2 text-base-content/70 hover:text-base-content"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                    >
                                        {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                    </button>
                                </div>
                                {errors.confirmPassword && (
                                    <label className="label">
                                        <span className="label-text-alt text-error">{errors.confirmPassword}</span>
                                    </label>
                                )}
                            </div>

                            <div className="mt-6 form-control">
                                <button
                                    type="submit"
                                    className={`btn btn-primary w-full ${isResettingPassword ? 'loading' : ''}`}
                                    disabled={isResettingPassword || !newPassword.trim() || !confirmPassword.trim() || newPassword !== confirmPassword}
                                >
                                    {isResettingPassword ? (
                                        <>
                                            <span className="loading loading-spinner loading-sm"></span>
                                            Réinitialisation...
                                        </>
                                    ) : (
                                        t.auth.passwordReset
                                    )}
                                </button>
                            </div>
                        </form>
                    )}

                    {/* Back button */}
                    <div className="mt-4 text-center">
                        <button
                            onClick={() => router.push(`/${locale}/login`)}
                            className="btn btn-ghost btn-sm"
                        >
                            <ArrowLeft size={16} className="mr-2" />
                            {t.auth.backToLogin}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ResetPasswordPage;
