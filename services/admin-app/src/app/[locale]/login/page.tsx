// Version à copier
// src/app/[locale]/login/page.tsx
"use client";

import React, { useState } from 'react';
import { useLogin } from '@refinedev/core';
import { useParams } from 'next/navigation';
import { translations } from '@/utils/i18n';
import { Eye, EyeOff } from 'lucide-react';
import Image from 'next/image';

const LoginPage = () => {
    const { locale = 'fr' } = useParams();
    const t = translations[locale as 'fr' | 'en'];

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
    const [serverError, setServerError] = useState<string | null>(null);

    const { mutate: login, isPending: isLoading } = useLogin();

    const validateForm = () => {
        const newErrors: { email?: string; password?: string } = {};
        let isValid = true;

        if (!email) {
            newErrors.email = t.auth.emailRequired;
            isValid = false;
        }

        if (!password) {
            newErrors.password = t.auth.passwordRequired;
            isValid = false;
        }

        setErrors(newErrors);
        return isValid;
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setServerError(null);

        if (validateForm()) {
            login(
                { email, password },
                {
                    onSuccess: (data) => {
                        if (!data?.success && data?.error?.message) {
                            setServerError(data.error.message);
                        }
                    },
                }
            );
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
                        <h2 className="text-xl font-bold">{t.auth.login}</h2>
                    </div>

                    <form onSubmit={handleSubmit}>
                        <div className="w-full form-control">
                            <label className="label">
                                <span className="label-text">{t.auth.email}</span>
                            </label>
                            <input
                                type="email"
                                placeholder="admin@lebonplan.com"
                                className={`input input-bordered w-full ${errors.email ? 'input-error' : ''}`}
                                value={email}
                                onChange={(e) => {
                                    setEmail(e.target.value);
                                    setServerError(null);
                                }}
                            />
                            {errors.email && (
                                <label className="label">
                                    <span className="label-text-alt text-error">{errors.email}</span>
                                </label>
                            )}
                        </div>

                        <div className="w-full mt-4 form-control">
                            <label className="label">
                                <span className="label-text">{t.auth.password}</span>
                            </label>
                            <div className="relative">
                                <input
                                    type={showPassword ? "text" : "password"}
                                    placeholder="••••••••"
                                    className={`input input-bordered w-full pr-10 ${errors.password ? 'input-error' : ''}`}
                                    value={password}
                                    onChange={(e) => {
                                        setPassword(e.target.value);
                                        setServerError(null);
                                    }}
                                />
                                <button
                                    type="button"
                                    className="absolute transform -translate-y-1/2 right-3 top-1/2 text-base-content/70 hover:text-base-content"
                                    onClick={() => setShowPassword(!showPassword)}
                                >
                                    {showPassword ? (
                                        <EyeOff size={20} />
                                    ) : (
                                        <Eye size={20} />
                                    )}
                                </button>
                            </div>
                            {errors.password && (
                                <label className="label">
                                    <span className="label-text-alt text-error">{errors.password}</span>
                                </label>
                            )}
                        </div>

                        {serverError && (
                            <div role="alert" className="mt-4 alert alert-error">
                                <span>{serverError}</span>
                            </div>
                        )}

                        <div className="mt-6 form-control">
                            <button
                                type="submit"
                                className={`btn btn-primary w-full ${isLoading ? 'loading' : ''}`}
                                disabled={isLoading}
                            >
                                {t.auth.submitButton}
                            </button>
                        </div>

                        <div className="mt-4 text-center">
                            <a
                                href={`/${locale}/reset-password`}
                                className="text-sm text-primary hover:underline"
                            >
                                {t.auth.forgotPassword}
                            </a>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default LoginPage;