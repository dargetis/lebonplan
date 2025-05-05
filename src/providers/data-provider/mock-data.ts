// src/providers/data-provider/mock-data-generator.ts
import { faker } from '@faker-js/faker/locale/fr';

// Define types for all entities
export interface User {
    id: number;
    email: string;
    firstName: string;
    lastName: string;
    createdAt: string;
    roles: string[];
    status: string;
}

export interface Announcement {
    id: string;
    title: string;
    description: string;
    price: number;
    condition: string;
    location: string;
    city: string;
    status: string;
    district: string;
    brand: string;
    stockQuantity: number;
    userId: string;
    categoryId: string;
    viewCount: number;
    interactionCount: number;
    images: string[];
    createdAt: string;
    updatedAt: string;
}

export interface Transaction {
    id: string;
    announcementId: string;
    announcementRef: string;
    vendorId: number;
    vendorName: string;
    buyerId: number;
    buyerName: string;
    status: string;
    amount: number;
    startDate: string;
}

export interface Delivery {
    id: string;
    transactionId: string;
    transactionRef: string;
    dropPoint: string;
    transporter: string;
    status: string;
    shipDate: string;
    estimatedArrival: string;
}

export interface Ad {
    id: string;
    reference: string;
    type: string;
    createdAt: string;
    duration: string;
    amount: number;
    impressions: number;
    status: string;
}

export interface Payment {
    id: string;
    reference: string;
    amount: number;
    initiatedAt: string;
    receivedAt: string;
    status: string;
}

export interface Transporter {
    id: string | number;
    name: string;
    address: string;
    representativeName: string;
    contactNumber: string;
    type: string;
}

export interface Depot {
    id: string | number;
    address: string;
    coordinates: string;
    representativeName: string;
    contactNumber: string;
}

// Generator functions for each entity
export class MockDataGenerator {
    // Generate a user
    generateUser(id?: number): User {
        const firstName = faker.person.firstName();
        const lastName = faker.person.lastName().toUpperCase();
        const roles = [faker.helpers.arrayElement(['user', 'admin']), faker.helpers.arrayElement(['vendor', 'buyer'])];

        return {
            id: id || faker.number.int({ min: 1, max: 10000 }),
            email: faker.internet.email({ firstName, lastName }).toLowerCase(),
            firstName,
            lastName,
            createdAt: faker.date.recent({ days: 60 }).toISOString(),
            roles,
            status: faker.helpers.arrayElement(['active', 'inactive', 'suspended']),
        };
    }

    /**
     * Génère des chemins d'images provenant du dossier public/images/annonces/
     * @param count Nombre d'images à générer (1-5)
     * @returns Tableau de chemins d'images
     */
    generateAnnouncementImages = (count: number = 1): string[] => {
        // Limiter le nombre d'images entre 1 et 5
        const imageCount = Math.min(Math.max(count, 1), 5);

        // Générer des URLs d'images uniques à partir du dossier public
        const images: string[] = [];

        for (let i = 0; i < imageCount; i++) {
            // Générer un nombre entre 1 et 10, formaté avec un padding à 2 chiffres (01, 02, etc.)
            const imageNumber = (Math.floor(Math.random() * 6) + 1).toString().padStart(2, '0');
            const imagePath = `/images/annonces/${imageNumber}.jpg`;

            // Vérifier que cette image n'est pas déjà dans le tableau
            if (!images.includes(imagePath)) {
                images.push(imagePath);
            } else {
                // Si cette image existe déjà, essayer une autre
                i--;
            }
        }

        return images;
    }

    // Generate an announcement
    generateAnnouncement(id?: string): Announcement {
        const createdAt = faker.date.recent({ days: 30 }).toISOString();
        const updatedAt = faker.date.between({
            from: new Date(createdAt),
            to: new Date()
        }).toISOString();

        const categories = ['electronics', 'shoes', 'clothing', 'furniture', 'vehicles'];
        const conditions = ['new', 'used', 'like-new', 'refurbished'];
        const brands = ['Apple', 'Samsung', 'Nike', 'Adidas', 'Sony', 'LG', 'Toyota'];
        const cities = ['Douala', 'Yaoundé', 'Bafoussam', 'Limbé', 'Kribi'];
        const districts = {
            'Douala': ['Bonanjo', 'Akwa', 'Bonapriso', 'Bonabéri', 'Bali'],
            'Yaoundé': ['Bastos', 'Mvan', 'Biyem-Assi', 'Ngoa-Ekelle', 'Omnisport'],
            'Bafoussam': ['Marché', 'Tayou', 'Kamkop', 'Banengo'],
            'Limbé': ['Down Beach', 'Mile 4', 'Mile 2'],
            'Kribi': ['Centre-ville', 'Nlende', 'Grand Batanga']
        };
        const status = faker.helpers.arrayElement(['active', 'suspended', 'archived', 'banned']);

        const city = faker.helpers.arrayElement(cities);
        const annoId = id || `anno-${faker.number.int({ min: 1000, max: 99999 })}`;

        return {
            id: annoId,
            title: faker.commerce.productName(),
            description: faker.lorem.paragraph(),
            price: faker.number.int({ min: 5000, max: 1000000 }),
            condition: faker.helpers.arrayElement(conditions),
            location: city,
            city,
            status,
            district: faker.helpers.arrayElement(districts[city as keyof typeof districts]),
            brand: faker.helpers.arrayElement(brands),
            stockQuantity: faker.number.int({ min: 1, max: 20 }),
            userId: `user-${faker.number.int({ min: 1, max: 100 })}`,
            categoryId: faker.helpers.arrayElement(categories),
            viewCount: faker.number.int({ min: 0, max: 500 }),
            interactionCount: faker.number.int({ min: 0, max: 50 }),
            images: this.generateAnnouncementImages(faker.number.int({ min: 1, max: 5 })),
            createdAt,
            updatedAt
        };
    }

    // Generate a transaction
    generateTransaction(announcements: Announcement[], users: User[], id?: string): Transaction {
        const announcement = faker.helpers.arrayElement(announcements);
        const vendors = users.filter(u => u.roles.includes('vendor'));
        const buyers = users.filter(u => u.roles.includes('buyer'));

        const vendor = faker.helpers.arrayElement(vendors);
        const buyer = faker.helpers.arrayElement(buyers);

        return {
            id: id || faker.number.int({ min: 1000, max: 9999 }).toString(),
            announcementId: announcement.id,
            announcementRef: `ANNO-${announcement.id.replace('anno-', '')}`,
            vendorId: vendor.id,
            vendorName: `${vendor.firstName} ${vendor.lastName}`,
            buyerId: buyer.id,
            buyerName: `${buyer.firstName} ${buyer.lastName}`,
            status: faker.helpers.arrayElement(['pending', 'completed', 'canceled', 'in_progress']),
            amount: announcement.price,
            startDate: faker.date.recent({ days: 60 }).toISOString()
        };
    }

    // Generate a delivery
    generateDelivery(transactions: Transaction[]): Delivery {
        const transaction = faker.helpers.arrayElement(transactions);
        const shipDate = new Date(transaction.startDate);
        const estimatedArrival = new Date(shipDate);
        estimatedArrival.setDate(estimatedArrival.getDate() + faker.number.int({ min: 0, max: 7 }));

        const transporterNames = [
            'FINEX Voyages', 'Moto de Landry', 'Express Delivery', 'Moto de Dimitri',
            'Trans-Cam', 'Agence Touristique', 'Taxis Express'
        ];

        const dropPoints = [
            'Carrefour Bastos', 'Agence FINEX Douala', 'Marché Central', 'Place de la Poste',
            'Carrefour Warda', 'Entrée Cité SIC', 'Station Total Akwa'
        ];

        const id = faker.helpers.replaceSymbols('????').toUpperCase();

        return {
            id,
            transactionId: transaction.id,
            transactionRef: `TRANS-${faker.number.int({ min: 1000, max: 9999 })}`,
            dropPoint: faker.helpers.arrayElement(dropPoints),
            transporter: faker.helpers.arrayElement(transporterNames),
            status: faker.helpers.arrayElement(['pending', 'in_transit', 'delivered', 'canceled']),
            shipDate: shipDate.toISOString(),
            estimatedArrival: estimatedArrival.toISOString()
        };
    }

    // Generate an ad
    generateAd(): Ad {
        const id = faker.number.int({ min: 1000, max: 9999 }).toString();
        const adTypes = ['BANNIÈRE', 'MISE EN AVANT', 'SPONSORISÉ', 'PUB PREMIUM'];
        const durations = ['1 semaine', '2 semaines', '1 mois', '3 mois', '6 mois'];

        const adType = faker.helpers.arrayElement(adTypes);
        let amount, impressions;

        // Logic for different ad types
        switch (adType) {
            case 'BANNIÈRE':
                amount = faker.number.int({ min: 15000, max: 50000 });
                impressions = faker.number.int({ min: 1000, max: 10000 });
                break;
            case 'MISE EN AVANT':
                amount = faker.number.int({ min: 50000, max: 500000 });
                impressions = faker.number.int({ min: 10000, max: 1000000 });
                break;
            case 'SPONSORISÉ':
                amount = faker.number.int({ min: 25000, max: 150000 });
                impressions = faker.number.int({ min: 5000, max: 50000 });
                break;
            default:
                amount = faker.number.int({ min: 100000, max: 1000000 });
                impressions = faker.number.int({ min: 50000, max: 2000000 });
        }

        return {
            id,
            reference: `ANNO-${id}`,
            type: adType,
            createdAt: faker.date.recent({ days: 90 }).toISOString(),
            duration: faker.helpers.arrayElement(durations),
            amount,
            impressions,
            status: faker.helpers.arrayElement(['active', 'finished', 'suspended', 'pending'])
        };
    }

    // Generate a payment
    generatePayment(): Payment {
        const id = faker.helpers.replaceSymbols('????');
        const initiatedAt = faker.date.recent({ days: 30 }).toISOString();
        let receivedAt = null;
        const status = faker.helpers.arrayElement(['pending', 'successful', 'failed', 'refunded']);

        if (status !== 'pending') {
            const receivedDate = new Date(initiatedAt);
            receivedDate.setHours(receivedDate.getHours() + faker.number.int({ min: 1, max: 48 }));
            receivedAt = receivedDate.toISOString();
        }

        return {
            id,
            reference: `TRANS-${id}`,
            amount: faker.number.int({ min: 5000, max: 500000 }),
            initiatedAt,
            receivedAt: receivedAt || initiatedAt,
            status
        };
    }

    // Generate a transporter
    generateTransporter(id?: number): Transporter {
        const transporterTypes = ['agency', 'moto', 'van', 'car'];
        const type = faker.helpers.arrayElement(transporterTypes);

        let name;
        if (type === 'agency') {
            const agencyNames = ['FINEX Voyages', 'Trans-Cam', 'General Express', 'Touristique Voyages'];
            const cities = ['Douala', 'Yaoundé', 'Bafoussam', 'Kribi'];
            name = `Agence ${faker.helpers.arrayElement(agencyNames)} - ${faker.helpers.arrayElement(cities)}`;
        } else if (type === 'moto') {
            name = `Moto de ${faker.person.firstName()}`;
        } else {
            name = `${faker.vehicle.manufacturer()} ${faker.vehicle.model()}`;
        }

        const firstName = faker.person.firstName();
        const lastName = faker.person.lastName();

        return {
            id: id || faker.number.int({ min: 1, max: 100 }),
            name,
            address: faker.location.streetAddress(),
            representativeName: `${type === 'agency' ? 'Mr.' : ''} ${firstName} ${lastName}`,
            contactNumber: `+237 ${faker.helpers.replaceSymbols('6########')}`,
            type
        };
    }

    // Generate a depot
    generateDepot(id?: number): Depot {
        const firstName = faker.person.firstName();
        const lastName = faker.person.lastName();
        const lat = faker.location.latitude({ min: 3, max: 5 });
        const lon = faker.location.longitude({ min: 9, max: 11 });
        const coordinates = `${lat.toFixed(2)}/${lon.toFixed(2)}`;

        return {
            id: id || faker.number.int({ min: 1, max: 100 }),
            address: faker.location.streetAddress(),
            coordinates: coordinates,
            representativeName: `${faker.helpers.arrayElement(['Mr.', 'Mme.'])} ${firstName} ${lastName}`,
            contactNumber: `+237 ${faker.helpers.replaceSymbols('6########')}`
        };
    }

    // Generate all mock data with specified counts
    generateMockData({
        userCount = 100,
        announcementCount = 110,
        transactionCount = 123,
        deliveryCount = 98,
        adCount = 24,
        paymentCount = 99,
        transporterCount = 15,
        depotCount = 25
    } = {}) {
        // Generate users first as they're needed for transactions
        const users = Array.from({ length: userCount }, (_, i) => this.generateUser(i + 1));

        // Generate announcements
        const announcements = Array.from({ length: announcementCount }, () => this.generateAnnouncement());

        // Generate transactions using the users and announcements
        const transactions = Array.from({ length: transactionCount }, () =>
            this.generateTransaction(announcements, users));

        // Generate the rest of the data
        const deliveries = Array.from({ length: deliveryCount }, () => this.generateDelivery(transactions));
        const ads = Array.from({ length: adCount }, () => this.generateAd());
        const payments = Array.from({ length: paymentCount }, () => this.generatePayment());
        const transporters = Array.from({ length: transporterCount }, (_, i) => this.generateTransporter(i + 1));
        const depots = Array.from({ length: depotCount }, (_, i) => this.generateDepot(i + 1));

        return {
            users,
            announcements,
            transactions,
            deliveries,
            ads,
            payments,
            transporters,
            depots
        };
    }
}

export const mockDataGenerator = new MockDataGenerator();

// Export a default configuration with a preset number of items
export const mockData = mockDataGenerator.generateMockData();

// Example usage:
// import { mockDataGenerator } from './mock-data-generator';
//
// // Generate 50 users and 30 announcements
// const customMockData = mockDataGenerator.generateMockData({
//   userCount: 50,
//   announcementCount: 30
// });