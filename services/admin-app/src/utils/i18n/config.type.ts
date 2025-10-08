import Cookies from "js-cookie";

// src/utils/i18n/config.ts
export const currentLocale = Cookies.get("APP_LOCALE") || 'fr';
export const locales = ['fr', 'en'] as const;

export type Locale = typeof locales[number];

export interface Translation {
    common: {
        search: string;
        add: string;
        save: string;
        cancel: string;
        delete: string;
        edit: string;
        back: string;
        all: string;
    };
    auth: {
        login: string;
        email: string;
        password: string;
        emailRequired: string;
        passwordRequired: string;
        submitButton: string;
        resetPassword: string;
        forgotPassword: string;
        sendCode: string;
        verifyCode: string;
        newPassword: string;
        confirmPassword: string;
        codeRequired: string;
        newPasswordRequired: string;
        confirmPasswordRequired: string;
        passwordsNotMatch: string;
        codeSent: string;
        codeVerified: string;
        passwordReset: string;
        backToLogin: string;
    };
    header: {
        profile: string;
        logout: string;
        notifications: string;
    };
    sidebar: {
        dashboard: string;
        users: string;
        announcements: string;
        transporters: string;
        deliveries: string;
        ads: string;
        transactions: string;
        payments: string;
        depots: string;
    };
    dashboard: {
        title: string;
        sales: string;
        adRevenue: string;
        users: string;
        announcements: string;
        salesEvolution: string;
        usersEvolution: string;
    };
    users: {
        title: string;
        name: string;
        firstName: string;
        memberSince: string;
        role: string;
        status: string;
        active: string;
        blocked: string;
        restricted: string;
        all: string;
        vendors: string;
        buyers: string;
        admins: string;
    };
    announcements: {
        title: string;
        filters: string;
        sortByDate: string;
        mostRecent: string;
        oldest: string;
        sortByPrice: string;
        mostExpensive: string;
        cheapest: string;
        categories: string;
        itemCondition: string;
        all: string;
        active: string;
        banned: string;
        archived: string;
        suspended: string;
        new: string;
        used: string;
        vintage: string;
        filterByPrice: string;
        clearFilters: string;
        showAll: string;
    };
    deliveries: {
        title: string;
        all: string;
        inProgress: string;
        delivered: string;
        returned: string;
        canceled: string;
        reference: string;
        transaction: string;
        dropPoint: string;
        transporter: string;
        shipped: string;
        eta: string;
        status: string;
    };
    ads: {
        title: string;
        reference: string;
        type: string;
        created: string;
        duration: string;
        amount: string;
        impressions: string;
        status: string;
        finished: string;
        suspended: string;
        inProgress: string;
    };
    transactions: {
        title: string;
        all: string;
        inProgress: string;
        inDelivery: string;
        completed: string;
        canceled: string;
        reference: string;
        announcement: string;
        vendor: string;
        buyer: string;
        started: string;
        status: string;
    };
    payments: {
        title: string;
        all: string;
        successful: string;
        inProgress: string;
        failed: string;
        reference: string;
        amount: string;
        initiated: string;
        received: string;
        status: string;
    };
    transporters: {
        title: string;
        all: string;
        motorcycles: string;
        taxis: string;
        agencies: string;
        name: string;
        address: string;
        representative: string;
        contact: string;
        type: string;
    };
    depots: {
        title: string;
        address: string;
        coordinates: string;
        representative: string;
        contact: string;
    };
}