import { useCustomMutation } from '@refinedev/core';

const USERS_SERVICE_URL = process.env.NEXT_PUBLIC_USERS_SERVICE_URL || 'http://127.0.0.1:3001';

export const useVerifyResetCode = () => {
    const { mutate, mutation } = useCustomMutation();

    const verifyCode = async (email: string, code: string) => {
        return new Promise((resolve, reject) => {
            mutate(
                {
                    url: `${USERS_SERVICE_URL}/auth/forget-password/code`,
                    method: 'post',
                    values: { email, code }
                },
                {
                    onSuccess: (response: any) => {
                        console.log('Verify code response FULL:', response);
                        console.log('Verify code response structure:', JSON.stringify(response, null, 2));

                        // Vérifier si le code est exécuté côté client
                        if (typeof window === 'undefined') {
                            console.error('Cannot store token on server side');
                            reject(new Error('Cannot store token on server side'));
                            return;
                        }

                        // La réponse de useCustomMutation peut avoir plusieurs structures possibles
                        // Essayons différents chemins pour trouver le token
                        let token = null;

                        // Essai 1: response.data.data.token (réponse wrappée par axios)
                        if (response?.data?.data?.token) {
                            token = response.data.data.token;
                            console.log('Token found at response.data.data.token');
                        }
                        // Essai 2: response.data.token (réponse directe)
                        else if (response?.data?.token) {
                            token = response.data.token;
                            console.log('Token found at response.data.token');
                        }
                        // Essai 3: response.token (réponse déjà unwrappée)
                        else if (response?.token) {
                            token = response.token;
                            console.log('Token found at response.token');
                        }

                        if (token) {
                            try {
                                localStorage.setItem('resetToken', token);
                                console.log('Token stored successfully:', token);

                                // Vérification immédiate
                                const storedToken = localStorage.getItem('resetToken');
                                console.log('Token verification:', storedToken === token ? 'OK' : 'FAILED');

                                resolve(response);
                            } catch (error) {
                                console.error('Error storing token:', error);
                                reject(error);
                            }
                        } else {
                            console.error('No token found in response:', response);
                            console.error('Tried paths: response.data.data.token, response.data.token, response.token');
                            reject(new Error('No token received from server'));
                        }
                    },
                    onError: (error: any) => {
                        reject(error);
                    }
                }
            );
        });
    };

    return {
        verifyCode,
        isLoading: mutation.isPending,
        error: mutation.error
    };
};
