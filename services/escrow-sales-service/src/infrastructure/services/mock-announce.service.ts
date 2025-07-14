// Créez ce fichier : src/infrastructure/services/mock-announce.service.ts

import { Injectable } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { AnnounceService, AnnounceInfo } from '../../application/ports/announce.service';

@Injectable()
export class MockAnnounceService implements AnnounceService {
    constructor(private readonly logger: LoggerService) { }

    async getAnnounceById(announceId: string): Promise<AnnounceInfo | null> {
        this.logger.debug('Mock: Getting announce by ID', { announceId });
        return this.createMockAnnounce(announceId);
    }

    async isAnnounceAvailable(announceId: string): Promise<boolean> {
        // Pattern-based logic for blackbox testing
        if (announceId.startsWith('NOT_FOUND_') || announceId.startsWith('non_existent')) {
            return false;
        }
        return true;
    }

    async getMultipleAnnounces(announceIds: string[]): Promise<AnnounceInfo[]> {
        console.log('=== MOCK SERVICE DEBUG ===');
        console.log('MockAnnounceService.getMultipleAnnounces called');
        console.log('Input announceIds:', announceIds);
        console.log('announceIds length:', announceIds.length);

        this.logger.debug('Mock: Getting multiple announces', {
            announceIds,
            count: announceIds.length
        });

        // Use same pattern logic as getAnnounceById
        const result = announceIds
            .map(id => this.createMockAnnounce(id))
            .filter(announce => announce !== null) as AnnounceInfo[];

        console.log('Mock service returning:', result);
        console.log('Mock service result length:', result.length);
        console.log('=== END MOCK SERVICE DEBUG ===');

        return result;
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
                price: this.generateRealisticPrice(),
                isAvailable: this.generateAvailability(announceId),
                categoryId: this.generateRealisticCategory()
            };
        }

        if (announceId.includes('buyer2_own_') || announceId.startsWith('buyer2_')) {
            return {
                id: announceId,
                sellerId: '3', // buyer2 has ID 3 in test cache
                title: this.generateRealisticTitle(announceId),
                price: this.generateRealisticPrice(),
                isAvailable: this.generateAvailability(announceId),
                categoryId: this.generateRealisticCategory()
            };
        }

        // Regular announces from sellers
        return {
            id: announceId,
            sellerId: this.generateRealisticSellerId(announceId),
            title: this.generateRealisticTitle(announceId),
            price: this.generateRealisticPrice(),
            isAvailable: this.generateAvailability(announceId),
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

    private generateRealisticPrice(): number {
        // Realistic price ranges in FCFA cents (multiply by 100 for cents)
        const priceRanges = [
            { min: 5000, max: 15000 },      // 50-150 FCFA (small items)
            { min: 25000, max: 75000 },     // 250-750 FCFA (accessories)
            { min: 100000, max: 500000 },   // 1,000-5,000 FCFA (electronics)
            { min: 750000, max: 2000000 },  // 7,500-20,000 FCFA (phones/tablets)
            { min: 5000000, max: 15000000 }, // 50,000-150,000 FCFA (laptops/appliances)
            { min: 20000000, max: 50000000 }, // 200,000-500,000 FCFA (cars/real estate)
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
        
        // 90% availability rate for realism
        const hash = this.simpleHash(announceId);
        return (hash % 10) !== 0; // 10% chance of unavailable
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