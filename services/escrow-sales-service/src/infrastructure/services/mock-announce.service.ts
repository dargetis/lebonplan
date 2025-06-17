// Créez ce fichier : src/infrastructure/services/mock-announce.service.ts

import { Injectable } from '@nestjs/common';
import { LoggerService } from '@lebonplan/shared-logging';
import { AnnounceService, AnnounceInfo } from '../../application/ports/announce.service';

@Injectable()
export class MockAnnounceService implements AnnounceService {
    constructor(private readonly logger: LoggerService) { }

    async getAnnounceById(announceId: string): Promise<AnnounceInfo | null> {
        this.logger.debug('Mock: Getting announce by ID', { announceId });

        return {
            id: announceId,
            sellerId: 'seller-' + announceId,
            title: `Mock Product ${announceId}`,
            price: 15000000, // 150,000 FCFA en centimes
            isAvailable: true,
            categoryId: 'electronics'
        };
    }

    async isAnnounceAvailable(announceId: string): Promise<boolean> {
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

        // Retourner un mock pour chaque ID demandé
        const result = announceIds.map(id => ({
            id,
            sellerId: 'seller-' + id,
            title: `Mock Product ${id}`,
            price: 15000000,
            isAvailable: true,
            categoryId: 'electronics'
        }));

        console.log('Mock service returning:', result);
        console.log('Mock service result length:', result.length);
        console.log('=== END MOCK SERVICE DEBUG ===');

        return result;
    }
}