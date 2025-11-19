import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { AgencyPricingRepositoryService } from '../repositories/agency-pricing.repository';
import { AgencyRepositoryService } from '../repositories/agency.repository';
import { AgencyPricing, NewAgencyPricing } from '../database/schema/agency-pricings.schema';

@Injectable()
export class AgencyPricingService {
  constructor(
    private readonly agencyPricingRepository: AgencyPricingRepositoryService,
    private readonly agencyRepository: AgencyRepositoryService,
  ) {}

  /**
   * Vérifie si l'utilisateur est admin OU owner de l'agence
   */
  private async checkOwnership(agencyId: string, userId: string, roles: string[]): Promise<void> {
    // Si admin, autoriser directement
    if (roles.includes('admin')) {
      return;
    }

    // Sinon vérifier que l'utilisateur est owner de l'agence
    const agency = await this.agencyRepository.findById(agencyId);
    if (!agency) {
      throw new NotFoundException(`Agency with ID ${agencyId} not found`);
    }

    if (agency.ownerId !== userId) {
      throw new ForbiddenException('Vous ne pouvez gérer que les tarifs de votre propre agence');
    }
  }

  async findAll(): Promise<AgencyPricing[]> {
    return this.agencyPricingRepository.findAll();
  }

  async findById(id: string): Promise<AgencyPricing> {
    const pricing = await this.agencyPricingRepository.findById(id);
    if (!pricing) {
      throw new NotFoundException(`Agency pricing with ID ${id} not found`);
    }
    return pricing;
  }

  async findByIdWithOwnerCheck(id: string, userId: string, roles: string[]): Promise<AgencyPricing> {
    const pricing = await this.findById(id);
    await this.checkOwnership(pricing.agencyId, userId, roles);
    return pricing;
  }

  async findByAgency(agencyId: string): Promise<AgencyPricing[]> {
    return this.agencyPricingRepository.findByAgency(agencyId);
  }

  async findByAgencyWithOwnerCheck(agencyId: string, userId: string, roles: string[]): Promise<AgencyPricing[]> {
    await this.checkOwnership(agencyId, userId, roles);
    return this.agencyPricingRepository.findByAgency(agencyId);
  }

  async create(data: NewAgencyPricing): Promise<AgencyPricing> {
    return this.agencyPricingRepository.create(data);
  }

  async createWithOwnerCheck(data: NewAgencyPricing, userId: string, roles: string[]): Promise<AgencyPricing> {
    await this.checkOwnership(data.agencyId, userId, roles);
    return this.agencyPricingRepository.create(data);
  }

  async update(id: string, data: Partial<NewAgencyPricing>): Promise<AgencyPricing> {
    await this.findById(id);
    const updated = await this.agencyPricingRepository.update(id, data);
    if (!updated) {
      throw new NotFoundException(`Failed to update agency pricing with ID ${id}`);
    }
    return updated;
  }

  async updateWithOwnerCheck(id: string, data: Partial<NewAgencyPricing>, userId: string, roles: string[]): Promise<AgencyPricing> {
    const pricing = await this.findById(id);
    await this.checkOwnership(pricing.agencyId, userId, roles);
    const updated = await this.agencyPricingRepository.update(id, data);
    if (!updated) {
      throw new NotFoundException(`Failed to update agency pricing with ID ${id}`);
    }
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.findById(id);
    await this.agencyPricingRepository.delete(id);
  }

  async deleteWithOwnerCheck(id: string, userId: string, roles: string[]): Promise<void> {
    const pricing = await this.findById(id);
    await this.checkOwnership(pricing.agencyId, userId, roles);
    await this.agencyPricingRepository.delete(id);
  }
}
