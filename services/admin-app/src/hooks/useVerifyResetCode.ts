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
                    onSuccess: (data: any) => {
                        console.log('Verify code response:', data);
                        if (data.data?.token) {
                            localStorage.setItem('resetToken', data.data.token);
                            console.log('Token stored:', data.data.token);
                        } else {
                            console.error('No token in response:', data);
                        }
                        resolve(data);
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
