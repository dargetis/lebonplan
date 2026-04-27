import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { AgencyRepository } from '../repositories/agency.repository';
import { TransporterRepository } from '../repositories/transporter.repository';
import { NewTransporter, Transporter } from '../database/schema';
import { BecomeTransporterDto, CreateTransporterDto } from '../dto/transporter.dto';
import { UserRoleSyncService } from './user-role-sync.service';

@Injectable()
export class TransporterService {
  constructor(
    private readonly transporterRepository: TransporterRepository,
    private readonly agencyRepository: AgencyRepository,
    private readonly userRoleSyncService: UserRoleSyncService,
  ) {}

  private validateTransporterSnapshot(data: Record<string, unknown>): void {
    const dto = plainToInstance(CreateTransporterDto, data);
    const errors = validateSync(dto, {
      whitelist: true,
      forbidNonWhitelisted: false,
    });

    if (errors.length > 0) {
      const messages = errors.flatMap((error) => Object.values(error.constraints ?? {}));
      throw new BadRequestException(messages);
    }
  }

  async findAll(kycStatus?: 'pending' | 'approved' | 'rejected' | 'exempt'): Promise<Transporter[]> {
    return this.transporterRepository.findAllByKycStatus(kycStatus);
  }

  async findById(id: string): Promise<Transporter> {
    const transporter = await this.transporterRepository.findById(id);
    if (!transporter) {
      throw new NotFoundException(`Transporter with ID ${id} not found`);
    }
    return transporter;
  }

  async getOperationalTransporterById(id: string): Promise<Transporter> {
    const transporter = await this.findById(id);

    if (!['approved', 'exempt'].includes(transporter.kycStatus)) {
      throw new NotFoundException(`Transporter with ID ${id} not found`);
    }

    if (transporter.kycStatus === 'exempt') {
      const agencyId = await this.agencyRepository.findAgencyByTransporterId(id);
      if (!agencyId) {
        throw new NotFoundException(`Transporter with ID ${id} not found`);
      }

      const agency = await this.agencyRepository.findById(agencyId);
      const isOperational = agency?.isActive && ['approved', 'exempt'].includes(agency.kycStatus);
      if (!isOperational) {
        throw new NotFoundException(`Transporter with ID ${id} not found`);
      }
    }

    return transporter;
  }

  async findByRepresentantId(representantId: string): Promise<Transporter[]> {
    return this.transporterRepository.findByRepresentantId(representantId);
  }

  async findEligibleByRepresentantId(representantId: string): Promise<Transporter[]> {
    return this.transporterRepository.findEligibleByRepresentantId(representantId);
  }

  // Alias pour correspondre au naming du controller
  async getTransportersByRepresentant(representantId: string): Promise<Transporter[]> {
    return this.findByRepresentantId(representantId);
  }

  async create(data: NewTransporter): Promise<Transporter> {
    return this.transporterRepository.create({
      ...data,
      kycStatus: data.kycStatus ?? 'pending',
    });
  }

  async become(representantId: string, data: BecomeTransporterDto): Promise<Transporter> {
    const transporter = await this.create({
      ...data,
      representantId,
    });

    await this.userRoleSyncService.ensureRole(representantId, 'transporter');

    return transporter;
  }

  async update(id: string, data: Partial<NewTransporter>): Promise<Transporter> {
    const existing = await this.findById(id);
    this.validateTransporterSnapshot({
      representantId: data.representantId ?? existing.representantId,
      name: data.name ?? existing.name,
      type: data.type ?? existing.type,
      capacityWeightGrams: data.capacityWeightGrams ?? existing.capacityWeightGrams,
      capacityHeightCm: data.capacityHeightCm ?? existing.capacityHeightCm,
      capacityWidthCm: data.capacityWidthCm ?? existing.capacityWidthCm,
      zones: data.zones ?? existing.zones,
      phoneNumber: data.phoneNumber ?? existing.phoneNumber,
      email: data.email ?? existing.email,
      licenseNumber: data.licenseNumber ?? existing.licenseNumber,
      vehicleInfo: data.vehicleInfo ?? existing.vehicleInfo,
      status: data.status ?? existing.status,
      currentLocation: data.currentLocation ?? existing.currentLocation,
      isAvailable: data.isAvailable ?? existing.isAvailable,
    });

    const agencyId = await this.agencyRepository.findAgencyByTransporterId(id);
    const shouldResetKyc = !agencyId && [
      data.name,
      data.type,
      data.capacityWeightGrams,
      data.capacityHeightCm,
      data.capacityWidthCm,
      data.zones,
      data.phoneNumber,
      data.email,
      data.licenseNumber,
      data.vehicleInfo,
    ].some((value) => value !== undefined);

    const updated = await this.transporterRepository.update(id, {
      ...data,
      kycStatus: data.kycStatus ?? (shouldResetKyc ? 'pending' : existing.kycStatus),
    });
    if (!updated) {
      throw new NotFoundException(`Failed to update transporter with ID ${id}`);
    }
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.findById(id);
    const blockers: string[] = [];
    const agencyId = await this.agencyRepository.findAgencyByTransporterId(id);
    if (agencyId) {
      blockers.push(`Transporteur rattaché à l'agence ${agencyId}`);
    }

    const deliveryStepRefs = await this.transporterRepository.countDeliveryStepReferences(id);
    if (deliveryStepRefs > 0) {
      blockers.push(`Référencé dans ${deliveryStepRefs} étape(s) de livraison`);
    }

    if (blockers.length > 0) {
      throw new ConflictException({
        message: 'Suppression du transporteur impossible',
        blockers,
      });
    }

    await this.transporterRepository.delete(id);
  }
}
