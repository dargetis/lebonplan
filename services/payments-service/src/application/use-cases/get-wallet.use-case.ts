import { BadRequestException, Injectable } from '@nestjs/common';
import { WalletSummaryDto } from '../dto/wallet.dto';
import { WalletRepository } from '../../repositories/wallet.repository';
import { OWNER_TYPES, OwnerType } from '../../domain/enums/owner-type.enum';

@Injectable()
export class GetWalletUseCase {
  constructor(private readonly walletRepository: WalletRepository) {}

  async execute(ownerType: string, ownerId: string): Promise<WalletSummaryDto> {
    if (!OWNER_TYPES.includes(ownerType as OwnerType)) {
      throw new BadRequestException(`Unsupported ownerType: ${ownerType}`);
    }

    const wallet = await this.walletRepository.findByOwner(ownerType as OwnerType, ownerId);

    return {
      ownerType: wallet?.ownerType ?? ownerType,
      ownerId: wallet?.ownerId ?? ownerId,
      currency: wallet?.currency ?? 'XAF',
      availableBalance: wallet?.availableBalance ?? 0,
      pendingBalance: wallet?.pendingBalance ?? 0,
      updatedAt: wallet?.updatedAt ?? new Date(),
    };
  }
}
