import { Injectable, NotFoundException } from '@nestjs/common';
import { TransporterRepositoryService } from '../repositories/transporter.repository';
import { NewTransporter, Transporter } from '../database/schema';

@Injectable()
export class TransporterService {
  constructor(
    private readonly transporterRepository: TransporterRepositoryService,
  ) {}

  async findAll(): Promise<Transporter[]> {
    return this.transporterRepository.findAll();
  }

  async findById(id: string): Promise<Transporter> {
    const transporter = await this.transporterRepository.findById(id);
    if (!transporter) {
      throw new NotFoundException(`Transporter with ID ${id} not found`);
    }
    return transporter;
  }

  async findByRepresentantId(representantId: string): Promise<Transporter[]> {
    return this.transporterRepository.findByRepresentantId(representantId);
  }

  // Alias pour correspondre au naming du controller
  async getTransportersByRepresentant(representantId: string): Promise<Transporter[]> {
    return this.findByRepresentantId(representantId);
  }

  async create(data: NewTransporter): Promise<Transporter> {
    return this.transporterRepository.create(data);
  }

  async update(id: string, data: Partial<NewTransporter>): Promise<Transporter> {
    await this.findById(id); // Vérifie l'existence
    const updated = await this.transporterRepository.update(id, data);
    if (!updated) {
      throw new NotFoundException(`Failed to update transporter with ID ${id}`);
    }
    return updated;
  }

  async delete(id: string): Promise<void> {
    const transporter = await this.findById(id); // Vérifie l'existence
    await this.transporterRepository.delete(id);
  }
}
