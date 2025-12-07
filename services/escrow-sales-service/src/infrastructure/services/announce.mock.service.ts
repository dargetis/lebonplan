/**
 * Convention de nommage des services d'appels externes :
 * 
 * Fichier : {microservice}.{protocol}.service.ts
 * Classe  : {Microservice}{Protocol}Service
 * 
 * Exemples :
 * - announce.http.service.ts     → AnnounceHttpService
 * - announce.kafka.service.ts    → AnnounceKafkaService
 * - announce.mock.service.ts     → AnnounceMockService
 * - payment.http.service.ts      → PaymentHttpService
 * - payment.mock.service.ts      → PaymentMockService
 * 
 * Protocoles supportés : http, kafka, mock, grpc, tcp, etc.
 */

import { Injectable } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { AnnounceService, AnnounceInfo } from '../../application/ports/announce.service';

@Injectable()
export class AnnounceMockService implements AnnounceService {
    private announceCache = new Map<string, AnnounceInfo>();
    private initialized = false;

    constructor(private readonly logger: LoggerService) { }

    async getAnnounceById(announceId: string): Promise<AnnounceInfo | null> {
        this.logger.debug('Mock: Getting announce by ID', { announceId });

        // Initialiser les annonces de test si pas encore fait
        this.ensureTestAnnouncesInitialized();

        console.log(`🔧 AnnounceMockService.getAnnounceById(${announceId}) called`);
        console.log(`🔧 Cache has ${announceId}:`, this.announceCache.has(announceId));

        // Utiliser le cache pour garantir la cohérence
        if (this.announceCache.has(announceId)) {
            const cached = this.announceCache.get(announceId)!;
            console.log(`🔧 AnnounceMockService.getAnnounceById(${announceId}) → CACHED sellerId: ${cached.sellerId}`);
            return Promise.resolve(cached);
        }

        const result = this.createMockAnnounce(announceId);
        if (result) {
            this.announceCache.set(announceId, result);
            console.log(`🔧 AnnounceMockService.getAnnounceById(${announceId}) → NEW sellerId: ${result.sellerId}`);
            console.log(`🔧 Cache now has ${this.announceCache.size} items`);
        }
        return Promise.resolve(result);
    }

    async isAnnounceAvailable(announceId: string): Promise<boolean> {
        // Pattern-based logic for blackbox testing
        if (announceId.startsWith('NOT_FOUND_') || announceId.startsWith('non_existent')) {
            return Promise.resolve(false);
        }
        return Promise.resolve(true);
    }

    async getMultipleAnnounces(announceIds: string[]): Promise<AnnounceInfo[]> {

        this.logger.debug('Mock: Getting multiple announces', {
            announceIds,
            count: announceIds.length
        });

        // Use same pattern logic as getAnnounceById
        const result = announceIds
            .map(id => this.createMockAnnounce(id))
            .filter((announce): announce is AnnounceInfo => announce !== null);

        return Promise.resolve(result);
    }

    private createMockAnnounce(announceId: string): AnnounceInfo | null {
        // Pattern-based logic for blackbox testing
        if (announceId.startsWith('NOT_FOUND_') || announceId.startsWith('non_existent')) {
            return null;
        }

        // Handle self-purchase test patterns (buyer owns the announce)
        if (announceId.includes('buyer1_own_') || announceId.startsWith('buyer1_')) {
            return {
                id: announceId,
                sellerId: '2', // buyer1 has ID 2 in test cache
                title: this.generateRealisticTitle(announceId),
                price: this.generateRealisticPrice(announceId),
                isAvailable: this.generateAvailability(announceId),
                stockQuantity: this.generateRealisticStockQuantity(announceId),
                categoryId: this.generateRealisticCategory()
            };
        }

        if (announceId.includes('buyer2_own_') || announceId.startsWith('buyer2_')) {
            return {
                id: announceId,
                sellerId: '3', // buyer2 has ID 3 in test cache
                title: this.generateRealisticTitle(announceId),
                price: this.generateRealisticPrice(announceId),
                isAvailable: this.generateAvailability(announceId),
                stockQuantity: this.generateRealisticStockQuantity(announceId),
                categoryId: this.generateRealisticCategory()
            };
        }

        // Handle specific test seller patterns
        if (announceId.startsWith('seller1_')) {
            const sellerId = this.getTestUserSellerId('seller1');
            // console.log(`🔧 AnnounceMockService: seller1_ announce ${announceId} -> sellerId: ${sellerId}`);
            const announce = {
                id: announceId,
                sellerId: sellerId, // Get real seller1 ID from cache
                title: this.generateRealisticTitle(announceId),
                price: this.generateRealisticPrice(announceId),
                isAvailable: this.generateAvailability(announceId),
                stockQuantity: this.generateRealisticStockQuantity(announceId),
                categoryId: this.generateRealisticCategory()
            };
            // console.log(`🔧 AnnounceMockService: Created announce:`, announce);
            return announce;
        }

        if (announceId.startsWith('seller2_')) {
            return {
                id: announceId,
                sellerId: this.getTestUserSellerId('seller2'), // Get real seller2 ID from cache
                title: this.generateRealisticTitle(announceId),
                price: this.generateRealisticPrice(announceId),
                isAvailable: this.generateAvailability(announceId),
                stockQuantity: this.generateRealisticStockQuantity(announceId),
                categoryId: this.generateRealisticCategory()
            };
        }

        // Regular announces from sellers
        return {
            id: announceId,
            sellerId: this.generateRealisticSellerId(announceId),
            title: this.generateRealisticTitle(announceId),
            price: this.generateRealisticPrice(announceId),
            isAvailable: this.generateAvailability(announceId),
            stockQuantity: this.generateRealisticStockQuantity(announceId),
            categoryId: this.generateRealisticCategory()
        };
    }

    private generateRealisticTitle(announceId: string): string {
        const products = [
            'iPhone 13 Pro Max 128GB',
            'Samsung Galaxy S24 Ultra',
            'MacBook Air M2 13"',
            'Dell XPS 15 Gaming Laptop',
            'Sony WH-1000XM5 Headphones',
            'Canon EOS R6 Camera',
            'Nike Air Jordan 1 Retro',
            'Adidas Ultraboost 22',
            'Dyson V15 Detect Vacuum',
            'KitchenAid Stand Mixer',
            'Toyota Camry 2020',
            'Honda Civic 2021',
            'Apartment 2BR Downtown',
            'Villa 4BR with Pool',
            'Gaming Chair RGB',
            'Office Desk Standing',
            'Refrigerator Samsung 500L',
            'Washing Machine LG 8KG',
            'Air Conditioner Daikin 1.5HP',
            'Smart TV Samsung 55"'
        ];

        // Use announceId hash for consistent but varied selection
        const hash = this.simpleHash(announceId);
        const productIndex = hash % products.length;
        const condition = hash % 3 === 0 ? 'Neuf' : hash % 3 === 1 ? 'Très bon état' : 'Bon état';

        return `${products[productIndex]} - ${condition}`;
    }

    private generateRealisticPrice(announceId?: string): number {
        // For test announces, use predictable prices that support test scenarios
        if (announceId) {
            // Special handling for unified logic test - ensure high price for negotiations
            if (announceId.includes('coupon_update') || announceId.includes('update_coupon')) {
                return 20000000; // 200,000 FCFA - high enough for 15000000 negotiations
            }

            // Special handling for cart coupon test
            if (announceId.includes('cart_coupon_test')) {
                return 16000000; // 160,000 FCFA - high enough for 15000000 negotiations and 14000000 coupons
            }

            const hash = this.simpleHash(announceId);
            // Ensure test prices are high enough to allow reasonable negotiations
            const basePrice = 10000000; // 100,000 FCFA base
            const variation = hash % 50000000; // Up to 500,000 FCFA variation
            return basePrice + variation;
        }

        // Realistic price ranges in FCFA cents (multiply by 100 for cents)
        const priceRanges = [
            { min: 5000, max: 15000 },      // 50-150 FCFA (small items)
            { min: 25000, max: 75000 },     // 250-750 FCFA (accessories)
            { min: 100000, max: 500000 },   // 1,000-5,000 FCFA (electronics)
            { min: 750000, max: 2000000 },  // 7,500-20,000 FCFA (phones/tablets)
            { min: 10000000, max: 30000000 }, // 100,000-300,000 FCFA (laptops/appliances) - Increased for negotiations
            { min: 50000000, max: 100000000 }, // 500,000-1,000,000 FCFA (cars/real estate) - Increased for negotiations
        ];

        const range = priceRanges[Math.floor(Math.random() * priceRanges.length)];
        return Math.floor(Math.random() * (range.max - range.min + 1)) + range.min;
    }

    private generateRealisticCategory(): string {
        const categories = [
            'electronics',
            'fashion',
            'automotive',
            'real-estate',
            'home-garden',
            'sports-leisure',
            'books-media',
            'services',
            'beauty-health',
            'food-beverage'
        ];

        return categories[Math.floor(Math.random() * categories.length)];
    }

    private generateRealisticStockQuantity(announceId?: string): number {
        // Generate realistic stock quantities based on announce type
        if (announceId?.includes('real-estate') || announceId?.includes('automotive')) {
            return 1; // Real estate and cars are typically unique items
        }

        // For other items, generate quantities between 1 and 50
        const stockQuantities = [1, 2, 3, 5, 10, 15, 20, 25, 30, 50];
        return stockQuantities[Math.floor(Math.random() * stockQuantities.length)];
    }

    private getTestUserSellerId(sellerKey: string): string {
        // Map test seller keys to their actual user IDs from auth system
        // These match the IDs in userCache.json
        const testUserMapping = {
            'seller1': '3', // seller1 is user ID 3
            'seller2': '4', // seller2 is user ID 4  
            'buyer1': '2',  // buyer1 is user ID 2
            'buyer2': '5',  // buyer2 is user ID 5
        };

        return testUserMapping[sellerKey] || this.generateRealisticSellerId(`unknown_${sellerKey}`);
    }

    private generateRealisticSellerId(announceId: string): string {
        // Generate consistent but varied seller IDs
        const hash = this.simpleHash(announceId);
        const sellerTypes = ['user', 'shop', 'dealer', 'individual'];
        const sellerType = sellerTypes[hash % sellerTypes.length];
        const sellerId = Math.abs(hash % 9999) + 1000; // IDs between 1000-10999

        return `${sellerType}_${sellerId}`;
    }

    private generateAvailability(announceId: string): boolean {
        // Most announces should be available, but some variation for realism
        if (announceId.includes('unavailable') || announceId.includes('sold')) {
            return false;
        }

        // For test announces, always return true unless explicitly marked as unavailable
        if (announceId.includes('_announce_') || announceId.startsWith('seller') || announceId.startsWith('buyer')) {
            return true;
        }

        // 90% availability rate for realism for non-test announces
        const hash = this.simpleHash(announceId);
        return (hash % 10) !== 0; // 10% chance of unavailable
    }

    private ensureTestAnnouncesInitialized(): void {
        if (this.initialized) return;

        // Pre-initialize common test announce patterns with consistent seller IDs
        const testAnnounces = [
            // Seller1 announces
            { id: 'seller1_announce_1', sellerId: '3' },
            { id: 'seller1_announce_electronics', sellerId: '3' },
            { id: 'seller1_announce_phone', sellerId: '3' },
            { id: 'seller1_announce_laptop', sellerId: '3' },
            { id: 'seller1_announce_coupon_123', sellerId: '3' },
            { id: 'seller1_announce_get_coupon_123', sellerId: '3' },
            { id: 'seller1_announce_update_coupon_price', sellerId: '3' },
            { id: 'seller1_announce_coupon_update', sellerId: '3' },
            { id: 'seller1_announce_coupon_higher', sellerId: '3' },
            { id: 'seller1_announce_coupon_zero', sellerId: '3' },
            { id: 'seller1_announce_coupon_negative', sellerId: '3' },
            { id: 'seller1_announce_coupon_buyer_auth', sellerId: '3' },
            { id: 'seller1_announce_coupon_unauth', sellerId: '3' },
            { id: 'seller1_announce_coupon_lower', sellerId: '3' },
            { id: 'seller1_announce_coupon_minimal', sellerId: '3' },
            { id: 'seller1_announce_update_coupon_message', sellerId: '3' },
            { id: 'seller1_announce_update_coupon_history', sellerId: '3' },
            { id: 'seller1_announce_update_coupon_both', sellerId: '3' },
            { id: 'seller1_announce_get_coupon_buyer', sellerId: '3' },
            { id: 'seller1_announce_get_coupon_seller', sellerId: '3' },
            { id: 'seller1_announce_get_coupon_unauth', sellerId: '3' },

            // Seller2 announces
            { id: 'seller2_announce_1', sellerId: '4' },
            { id: 'seller2_announce_fashion', sellerId: '4' },
            { id: 'seller2_announce_car', sellerId: '4' },
            { id: 'seller2_announce_house', sellerId: '4' },

            // Buyer owned announces (for self-purchase tests)
            { id: 'buyer1_own_announce', sellerId: '2' },
            { id: 'buyer2_own_announce', sellerId: '5' },
        ];

        testAnnounces.forEach(({ id, sellerId }) => {
            if (!this.announceCache.has(id)) {
                this.announceCache.set(id, {
                    id,
                    sellerId,
                    title: this.generateRealisticTitle(id),
                    price: this.generateRealisticPrice(id),
                    isAvailable: this.generateAvailability(id),
                    stockQuantity: this.generateRealisticStockQuantity(id),
                    categoryId: this.generateRealisticCategory()
                });
            }
        });

        this.initialized = true;
        console.log(`🔧 AnnounceMockService: Initialized ${testAnnounces.length} test announces`);
    }

    private simpleHash(str: string): number {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        return Math.abs(hash);
    }
}