// Version à copier
// src/providers/data-provider/mock-data.ts

// Données simulées pour le mode développement
export const mockUsers = [
    {
        id: 1,
        email: "tsafack@example.com",
        firstName: "Bertrand",
        lastName: "TSAFACK",
        createdAt: "2025-05-24T00:00:00.000Z",
        roles: ["user", "vendor"],
        status: "active",
    },
    {
        id: 2,
        email: "etoundi@example.com",
        firstName: "Cabrel",
        lastName: "ETOUNDI",
        createdAt: "2025-05-24T00:00:00.000Z",
        roles: ["user", "vendor"],
        status: "active",
    },
    {
        id: 3,
        email: "ngassa@example.com",
        firstName: "Ascar",
        lastName: "NGASSA",
        createdAt: "2025-05-24T00:00:00.000Z",
        roles: ["user", "buyer"],
        status: "active",
    },
    {
        id: 4,
        email: "etame@example.com",
        firstName: "Abass Legrand",
        lastName: "ETAME",
        createdAt: "2025-05-24T00:00:00.000Z",
        roles: ["user", "vendor"],
        status: "active",
    },
];

export const mockAnnouncements = [
    {
        id: "anno-3684",
        title: "Ensemble Apple : Watch, iPhone & iPad",
        description: "Je me sépare de tout mon ensemble d'appareils Apple : iPhone, MacBook, iPad... Le tout est en excellent état. Je change d'écosystème et cherche soit à vendre, soit à troquer contre du matériel équivalent.",
        price: 125000,
        condition: "used",
        location: "Douala",
        city: "Douala",
        district: "Bonanjo",
        brand: "Apple",
        stockQuantity: 1,
        userId: "user-1",
        categoryId: "electronics",
        viewCount: 109,
        interactionCount: 12,
        images: [
            "/images/apple-set-1.jpg",
            "/images/apple-set-2.jpg",
        ],
        createdAt: "2025-04-15T00:00:00.000Z",
        updatedAt: "2025-04-16T00:00:00.000Z",
    },
    {
        id: "anno-85613",
        title: "Nike Air Jordan 1",
        description: "Paire de Nike Air Jordan 1 High 'Chicago', taille 43, état neuf, portée une seule fois.",
        price: 45000,
        condition: "used",
        location: "Yaoundé",
        city: "Yaoundé",
        district: "Bastos",
        brand: "Nike",
        stockQuantity: 1,
        userId: "user-4",
        categoryId: "shoes",
        viewCount: 64,
        interactionCount: 7,
        images: [
            "/images/jordan-1.jpg",
            "/images/jordan-2.jpg",
        ],
        createdAt: "2025-04-22T00:00:00.000Z",
        updatedAt: "2025-04-23T00:00:00.000Z",
    },
];

export const mockTransactions = [
    {
        id: "2567",
        announcementId: "anno-3684",
        announcementRef: "ANNO-3684",
        vendorId: 1,
        vendorName: "TALLA Bertin",
        buyerId: 2,
        buyerName: "Isabella Nguemo",
        status: "completed",
        amount: 125000,
        startDate: "2025-05-04T00:00:00.000Z",
    },
    {
        id: "5698",
        announcementId: "anno-85613",
        announcementRef: "ANNO-85613",
        vendorId: 3,
        vendorName: "Yolande Mba'a",
        buyerId: 4,
        buyerName: "Judith Ambassa",
        status: "canceled",
        amount: 45000,
        startDate: "2025-06-24T00:00:00.000Z",
    },
];

export const mockDeliveries = [
    {
        id: "2AD5",
        transactionId: "2567",
        transactionRef: "TRANS-2982",
        dropPoint: "Carrefour Bastos",
        transporter: "Moto de Landry",
        status: "delivered",
        shipDate: "2025-05-04T00:00:00.000Z",
        estimatedArrival: "2025-05-04T00:00:00.000Z",
    },
    {
        id: "A56B",
        transactionId: "5698",
        transactionRef: "TRANS-4896",
        dropPoint: "Agence FINEX Douala",
        transporter: "FINEX Voyages",
        status: "canceled",
        shipDate: "2025-06-24T00:00:00.000Z",
        estimatedArrival: "2025-06-26T00:00:00.000Z",
    },
];

export const mockAds = [
    {
        id: "6949",
        reference: "ANNO-6949",
        type: "BANNIÈRE",
        createdAt: "2025-05-15T00:00:00.000Z",
        duration: "1 semaine",
        amount: 35000,
        impressions: 3000,
        status: "finished",
    },
    {
        id: "8586",
        reference: "ANNO-8586",
        type: "MISE EN AVANT",
        createdAt: "2025-06-24T00:00:00.000Z",
        duration: "3 mois",
        amount: 350000,
        impressions: 1000000,
        status: "suspended",
    },
];

export const mockPayments = [
    {
        id: "7549",
        reference: "TRANS-7549",
        amount: 145000,
        initiatedAt: "2025-05-15T00:00:00.000Z",
        receivedAt: "2025-05-24T00:00:00.000Z",
        status: "successful",
    },
    {
        id: "0576",
        reference: "TRANS-0576",
        amount: 68000,
        initiatedAt: "2025-06-24T00:00:00.000Z",
        receivedAt: "2025-06-24T00:00:00.000Z",
        status: "failed",
    },
];

export const mockTransporters = [
    {
        id: 1,
        name: "Agence FINEX Voyages - Douala",
        address: "BP 9048, Bonabéri Douala",
        representativeName: "Mr. Abouma Raphaël",
        contactNumber: "+237 685697453",
        type: "agency",
    },
    {
        id: 2,
        name: "Moto de Dimitri",
        address: "Dérrière Cité SIC, Douala",
        representativeName: "Dimitri Tionang",
        contactNumber: "+237 677589453",
        type: "moto",
    },
];

export const mockDepots = [
    {
        id: 1,
        address: "BP 9048, Bonabéri Douala",
        coordinates: "4.0922361.69 / 9.7258495.69",
        representativeName: "Mr. Abouma Raphaël",
        contactNumber: "+237 685697453",
    },
    {
        id: 2,
        address: "Dérrière Cité SIC, Douala",
        coordinates: "4.0578858.36 / 9.7584558.89",
        representativeName: "Dimitri Tionang",
        contactNumber: "+237 677589453",
    },
];

// Export all mock data
export const mockData = {
    users: mockUsers,
    announcements: mockAnnouncements,
    transactions: mockTransactions,
    deliveries: mockDeliveries,
    ads: mockAds,
    payments: mockPayments,
    transporters: mockTransporters,
    depots: mockDepots,
};