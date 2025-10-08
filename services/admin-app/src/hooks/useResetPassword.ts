import { useCustomMutation } from '@refinedev/core';
import { useState } from 'react';

const USERS_SERVICE_URL = process.env.NEXT_PUBLIC_USERS_SERVICE_URL || 'http://127.0.0.1:3001';

const urls = {
    sendCode: `${USERS_SERVICE_URL}/auth/forget-password/email`,
    verifyCode: `${USERS_SERVICE_URL}/auth/forget-password/code`,
    resetPassword: `${USERS_SERVICE_URL}/auth/forget-password/reset`,
};

export const useResetPasswordFlow = () => {
    const [currentStep, setCurrentStep] = useState<'email' | 'code' | 'password'>('email');
    const [email, setEmail] = useState('');
    const [code, setCode] = useState('');
    const [resetToken, setResetToken] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [successMessage, setSuccessMessage] = useState('');

    const { mutate: sendCodeMutation, mutation: sendCodeMutationState } = useCustomMutation();
    const { mutate: verifyCodeMutation, mutation: verifyCodeMutationState } = useCustomMutation();
    const { mutate: resetPasswordMutation, mutation: resetPasswordMutationState } = useCustomMutation();

    const sendCode = async (emailValue: string) => {
        setEmail(emailValue);
        setErrors({});

        sendCodeMutation(
            {
                url: urls.sendCode,
                method: 'post',
                values: { email: emailValue }
            },
            {
                onSuccess: (data: any) => {
                    setSuccessMessage(data?.message || 'Code envoyé par email');
                    setCurrentStep('code');
                },
                onError: (error: any) => {
                    const backendMessage = error?.response?.data?.message;
                    const fallbackMessage = 'Erreur lors de l\'envoi du code';
                    setErrors({ email: backendMessage || fallbackMessage });
                }
            }
        );
    };

    const verifyCode = async (codeValue: string) => {
        setCode(codeValue);
        setErrors({});

        verifyCodeMutation(
            {
                url: urls.verifyCode,
                method: 'post',
                values: { email, code: codeValue }
            },
            {
                onSuccess: (data: any) => {
                    setResetToken(data.data.token);
                    setSuccessMessage(data?.message || 'Code vérifié avec succès');
                    setCurrentStep('password');
                },
                onError: (error: any) => {
                    const backendMessage = error?.response?.data?.message;
                    const fallbackMessage = 'Code invalide';
                    setErrors({ code: backendMessage || fallbackMessage });
                }
            }
        );
    };

    const resetPassword = async (newPassword: string) => {
        setErrors({});

        resetPasswordMutation(
            {
                url: urls.resetPassword,
                method: 'post',
                values: { newPassword }
            },
            {
                onSuccess: (data: any) => {
                    setSuccessMessage(data?.message || 'Mot de passe réinitialisé');
                    setResetToken('');
                    // Redirection automatique après 2 secondes
                    setTimeout(() => {
                        if (typeof window !== 'undefined') {
                            window.location.href = '/fr/login';
                        }
                    }, 2000);
                },
                onError: (error: any) => {
                    const backendMessage = error?.response?.data?.message;
                    const fallbackMessage = 'Erreur lors de la réinitialisation';
                    setErrors({ newPassword: backendMessage || fallbackMessage });
                }
            }
        );
    };

    const clearErrors = () => setErrors({});
    const clearSuccessMessage = () => setSuccessMessage('');

    return {
        // State
        currentStep,
        email,
        code,
        errors,
        successMessage,
        isLoading: sendCodeMutationState.isPending || verifyCodeMutationState.isPending || resetPasswordMutationState.isPending,

        // Actions
        sendCode,
        verifyCode,
        resetPassword,
        clearErrors,
        clearSuccessMessage,

        // Individual loading states
        isSendingCode: sendCodeMutationState.isPending,
        isVerifyingCode: verifyCodeMutationState.isPending,
        isResettingPassword: resetPasswordMutationState.isPending,
    };
};
