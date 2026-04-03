import { BadRequestException, Injectable } from '@nestjs/common';
import { TransactionsResponseDto } from '../dto/transaction.dto';
import { TransactionRepository } from '../../repositories/transaction.repository';
import { OWNER_TYPES, OwnerType } from '../../domain/enums/owner-type.enum';

@Injectable()
export class GetTransactionsUseCase {
  constructor(private readonly transactionRepository: TransactionRepository) {}

  async execute(
    ownerType: string,
    ownerId: string,
    input: { limit?: number; offset?: number },
  ): Promise<TransactionsResponseDto> {
    if (!OWNER_TYPES.includes(ownerType as OwnerType)) {
      throw new BadRequestException(`Unsupported ownerType: ${ownerType}`);
    }

    const limit = input.limit ?? 20;
    const offset = input.offset ?? 0;
    const normalizedOwnerType = ownerType as OwnerType;

    const [items, total] = await Promise.all([
      this.transactionRepository.listByOwner(normalizedOwnerType, ownerId, limit, offset),
      this.transactionRepository.countByOwner(normalizedOwnerType, ownerId),
    ]);

    return {
      items: items.map((transaction) => ({
        id: transaction.id,
        direction: transaction.direction,
        amount: transaction.amount,
        type: transaction.type,
        status: transaction.status,
        label: transaction.label,
        balanceAfter: transaction.balanceAfter,
        fromWalletId: transaction.fromWalletId,
        toWalletId: transaction.toWalletId,
        referenceType: transaction.referenceType,
        referenceId: transaction.referenceId,
        metadata: transaction.metadata,
        occurredAt: transaction.occurredAt,
      })),
      limit,
      offset,
      total,
    };
  }
}
