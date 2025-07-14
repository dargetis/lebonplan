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
                title: `Mock Product ${announceId}`,
                price: 15000000,
                isAvailable: true,
                categoryId: 'electronics'
            };
        }

        if (announceId.includes('buyer2_own_') || announceId.startsWith('buyer2_')) {
            return {
                id: announceId,
                sellerId: '3', // buyer2 has ID 3 in test cache
                title: `Mock Product ${announceId}`,
                price: 15000000,
                isAvailable: true,
                categoryId: 'electronics'
            };
        }

        // Regular announces from sellers
        return {
            id: announceId,
            sellerId: 'seller-' + announceId,
            title: `Mock Product ${announceId}`,
            price: 15000000,
            isAvailable: true,
            categoryId: 'electronics'
        };
    }
}