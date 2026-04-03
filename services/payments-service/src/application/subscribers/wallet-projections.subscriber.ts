import { Inject, Injectable } from '@nestjs/common';
import { EventEnvelope, EventSubscriber, IEventSubscriber } from '@ocoda/event-sourcing';
import { LoggerService } from '@lebonplan/shared-logging';
import { DrizzleAsyncProvider } from '../../database/drizzle.provider';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { WalletRepository } from '../../repositories/wallet.repository';
import { TransactionRepository } from '../../repositories/transaction.repository';
import { OwnerType } from '../../domain/enums/owner-type.enum';
import {
  CashoutDebitedFinancialEvent,
  CashoutFeeDebitedFinancialEvent,
  CashoutFeeReversedFinancialEvent,
  CashoutReversedFinancialEvent,
  WalletCreditedFinancialEvent,
  WalletDebitedFinancialEvent,
  WalletPendingCreditReleasedFinancialEvent,
  WalletTransactionRecordedFinancialEvent,
  WalletTransactionStatusUpdatedFinancialEvent,
} from '../../domain/events/financial-events';

const SYSTEM_OWNER_TYPE: OwnerType = 'SYSTEM';
const SYSTEM_OWNER_ID = 'lebonplan';

@Injectable()
@EventSubscriber(
  CashoutDebitedFinancialEvent,
  CashoutFeeDebitedFinancialEvent,
  CashoutReversedFinancialEvent,
  CashoutFeeReversedFinancialEvent,
  WalletCreditedFinancialEvent,
  WalletDebitedFinancialEvent,
  WalletPendingCreditReleasedFinancialEvent,
  WalletTransactionRecordedFinancialEvent,
  WalletTransactionStatusUpdatedFinancialEvent,
)
export class WalletProjectionsSubscriber implements IEventSubscriber {
  constructor(
    @Inject(DrizzleAsyncProvider)
    private readonly db: NodePgDatabase,
    private readonly walletRepository: WalletRepository,
    private readonly transactionRepository: TransactionRepository,
    private readonly logger: LoggerService,
  ) {}

  async handle(envelope: EventEnvelope): Promise<void> {
    switch (envelope.event) {
      case 'cashout-debited':
        await this.projectCashoutDebited(envelope.payload as Record<string, any>);
        return;
      case 'cashout-fee-debited':
        await this.projectCashoutFeeDebited(envelope.payload as Record<string, any>);
        return;
      case 'cashout-reversed':
        await this.projectCashoutReversed(envelope.payload as Record<string, any>);
        return;
      case 'cashout-fee-reversed':
        await this.projectCashoutFeeReversed(envelope.payload as Record<string, any>);
        return;
      case 'wallet-credited':
        await this.projectWalletCredited(envelope.payload as Record<string, any>);
        return;
      case 'wallet-debited':
        await this.projectWalletDebited(envelope.payload as Record<string, any>);
        return;
      case 'wallet-pending-credit-released':
        await this.projectPendingCreditReleased(envelope.payload as Record<string, any>);
        return;
      case 'wallet-transaction-recorded':
        await this.projectTransactionRecorded(envelope.payload as Record<string, any>);
        return;
      case 'wallet-transaction-status-updated':
        await this.projectTransactionStatusUpdated(envelope.payload as Record<string, any>);
        return;
      default:
        return;
    }
  }

  private async projectCashoutDebited(event: Record<string, any>): Promise<void> {
    await this.projectMovement({
      ownerType: event.ownerType as OwnerType,
      ownerId: String(event.ownerId),
      currency: String(event.currency),
      direction: 'OUT',
      amountInCents: Number(event.amountInCents),
      type: 'cashout',
      label: 'Retrait Mobile Money',
      status: 'pending',
      referenceType: 'cashout',
      referenceId: String(event.reference),
      metadata: {
        cashoutMethod: event.cashoutMethod,
        phoneNumber: event.phoneNumber,
      },
      occurredAt: new Date(event.occurredAt),
      availability: 'AVAILABLE',
      debitSystemWallet: false,
      creditSystemWallet: true,
    });
  }

  private async projectCashoutFeeDebited(event: Record<string, any>): Promise<void> {
    await this.projectMovement({
      ownerType: event.ownerType as OwnerType,
      ownerId: String(event.ownerId),
      currency: String(event.currency),
      direction: 'OUT',
      amountInCents: Number(event.amountInCents),
      type: 'cashout_fee',
      label: 'Frais de retrait',
      status: 'pending',
      referenceType: 'cashout',
      referenceId: String(event.reference),
      metadata: {
        cashoutMethod: event.cashoutMethod,
        payoutPercent: event.payoutPercent,
      },
      occurredAt: new Date(event.occurredAt),
      availability: 'AVAILABLE',
      debitSystemWallet: false,
      creditSystemWallet: true,
    });
  }

  private async projectCashoutReversed(event: Record<string, any>): Promise<void> {
    await this.projectMovement({
      ownerType: event.ownerType as OwnerType,
      ownerId: String(event.ownerId),
      currency: String(event.currency),
      direction: 'IN',
      amountInCents: Number(event.amountInCents),
      type: 'cashout_reversal',
      label: 'Annulation retrait Mobile Money',
      status: 'completed',
      referenceType: 'cashout',
      referenceId: String(event.reference),
      metadata: {
        reason: event.reason,
      },
      occurredAt: new Date(event.occurredAt),
      availability: 'AVAILABLE',
      debitSystemWallet: true,
      creditSystemWallet: false,
    });
  }

  private async projectCashoutFeeReversed(event: Record<string, any>): Promise<void> {
    await this.projectMovement({
      ownerType: event.ownerType as OwnerType,
      ownerId: String(event.ownerId),
      currency: String(event.currency),
      direction: 'IN',
      amountInCents: Number(event.amountInCents),
      type: 'cashout_fee_reversal',
      label: 'Remboursement frais de retrait',
      status: 'completed',
      referenceType: 'cashout',
      referenceId: String(event.reference),
      metadata: {
        reason: event.reason,
      },
      occurredAt: new Date(event.occurredAt),
      availability: 'AVAILABLE',
      debitSystemWallet: true,
      creditSystemWallet: false,
    });
  }

  private async projectWalletCredited(event: Record<string, any>): Promise<void> {
    const existing = await this.transactionRepository.findByReference(
      event.ownerType as OwnerType,
      String(event.ownerId),
      String(event.referenceType),
      String(event.referenceId),
      String(event.type),
    );

    if (existing) {
      return;
    }

    await this.db.transaction(async (tx) => {
      const ownerWallet = await this.walletRepository.ensureWalletInTransaction(
        tx,
        event.ownerType as OwnerType,
        String(event.ownerId),
        String(event.currency) as 'XAF',
      );

      const creditedWallet = await this.walletRepository.creditPendingOrAvailable(tx, {
        ownerType: event.ownerType as OwnerType,
        ownerId: String(event.ownerId),
        currency: String(event.currency) as 'XAF',
        amount: Number(event.amountInCents),
        availability: event.balanceAvailability as 'PENDING' | 'AVAILABLE',
      });

      let fromWalletId: string | null = null;
      if (event.fromWalletOwnerType && event.fromWalletOwnerId) {
        const fromWallet = await this.walletRepository.ensureWalletInTransaction(
          tx,
          event.fromWalletOwnerType as OwnerType,
          String(event.fromWalletOwnerId),
          String(event.currency) as 'XAF',
        );
        fromWalletId = fromWallet.id;
      }

      await this.transactionRepository.createMany(tx, [
        {
          ownerType: event.ownerType as OwnerType,
          ownerId: String(event.ownerId),
          currency: String(event.currency) as 'XAF',
          direction: 'IN',
          amount: Number(event.amountInCents),
          type: String(event.type),
          status: String(event.status) as 'pending' | 'completed' | 'failed' | 'cancelled',
          label: String(event.label),
          balanceAfter:
            event.balanceAvailability === 'PENDING'
              ? creditedWallet.pendingBalance
              : creditedWallet.availableBalance,
          fromWalletId,
          toWalletId: ownerWallet.id,
          referenceType: String(event.referenceType),
          referenceId: String(event.referenceId),
          metadata: {
            ...((event.metadata as Record<string, unknown>) ?? {}),
            balanceAvailability: event.balanceAvailability,
          },
          occurredAt: new Date(event.occurredAt),
        },
      ]);
    });
  }

  private async projectWalletDebited(event: Record<string, any>): Promise<void> {
    const existing = await this.transactionRepository.findByReference(
      event.ownerType as OwnerType,
      String(event.ownerId),
      String(event.referenceType),
      String(event.referenceId),
      String(event.type),
    );

    if (existing) {
      return;
    }

    await this.db.transaction(async (tx) => {
      const ownerWallet = await this.walletRepository.ensureWalletInTransaction(
        tx,
        event.ownerType as OwnerType,
        String(event.ownerId),
        String(event.currency) as 'XAF',
      );

      const debitedWallet = event.allowNegativeBalance
        ? await this.walletRepository.debitAvailable(tx, {
            ownerType: event.ownerType as OwnerType,
            ownerId: String(event.ownerId),
            currency: String(event.currency) as 'XAF',
            amount: Number(event.amountInCents),
          })
        : await this.walletRepository.debitAvailableIfEnough(tx, {
            ownerType: event.ownerType as OwnerType,
            ownerId: String(event.ownerId),
            currency: String(event.currency) as 'XAF',
            amount: Number(event.amountInCents),
          });

      if (!debitedWallet) {
        throw new Error(
          `Projection failed: insufficient available balance for ${event.ownerType}/${event.ownerId}`,
        );
      }

      let toWalletId: string | null = null;
      if (event.toWalletOwnerType && event.toWalletOwnerId) {
        const toWallet = await this.walletRepository.ensureWalletInTransaction(
          tx,
          event.toWalletOwnerType as OwnerType,
          String(event.toWalletOwnerId),
          String(event.currency) as 'XAF',
        );
        toWalletId = toWallet.id;
      }

      await this.transactionRepository.createMany(tx, [
        {
          ownerType: event.ownerType as OwnerType,
          ownerId: String(event.ownerId),
          currency: String(event.currency) as 'XAF',
          direction: 'OUT',
          amount: Number(event.amountInCents),
          type: String(event.type),
          status: String(event.status) as 'pending' | 'completed' | 'failed' | 'cancelled',
          label: String(event.label),
          balanceAfter: debitedWallet.availableBalance,
          fromWalletId: ownerWallet.id,
          toWalletId,
          referenceType: String(event.referenceType),
          referenceId: String(event.referenceId),
          metadata: (event.metadata as Record<string, unknown>) ?? {},
          occurredAt: new Date(event.occurredAt),
        },
      ]);
    });
  }

  private async projectPendingCreditReleased(event: Record<string, any>): Promise<void> {
    await this.db.transaction(async (tx) => {
      const wallet = await this.walletRepository.ensureWalletInTransaction(
        tx,
        event.ownerType as OwnerType,
        String(event.ownerId),
        String(event.currency) as 'XAF',
      );

      const releasedWallet = await this.walletRepository.releasePendingToAvailable(tx, {
        ownerType: event.ownerType as OwnerType,
        ownerId: String(event.ownerId),
        currency: String(event.currency) as 'XAF',
        amount: Number(event.amountInCents),
      });

      if (!releasedWallet) {
        throw new Error(
          `Projection failed: insufficient pending balance for ${event.ownerType}/${event.ownerId}`,
        );
      }

      await this.transactionRepository.updateStatusByReference(tx, {
        ownerType: event.ownerType as OwnerType,
        ownerId: String(event.ownerId),
        referenceType: String(event.referenceType),
        referenceId: String(event.referenceId),
        type: String(event.type),
        status: String(event.targetStatus) as 'pending' | 'completed' | 'failed' | 'cancelled',
      });

      this.logger.info('Pending balance released to available balance', {
        walletId: wallet.id,
        ownerType: event.ownerType,
        ownerId: event.ownerId,
        type: event.type,
        referenceId: event.referenceId,
      });
    });
  }

  private async projectTransactionStatusUpdated(event: Record<string, any>): Promise<void> {
    await this.db.transaction(async (tx) => {
      await this.transactionRepository.updateStatusByReference(tx, {
        ownerType: event.ownerType as OwnerType,
        ownerId: String(event.ownerId),
        referenceType: String(event.referenceType),
        referenceId: String(event.referenceId),
        type: String(event.type),
        status: String(event.status) as 'pending' | 'completed' | 'failed' | 'cancelled',
      });
    });
  }

  private async projectTransactionRecorded(event: Record<string, any>): Promise<void> {
    const existing = await this.transactionRepository.findByReference(
      event.ownerType as OwnerType,
      String(event.ownerId),
      String(event.referenceType),
      String(event.referenceId),
      String(event.type),
    );

    if (existing) {
      return;
    }

    await this.db.transaction(async (tx) => {
      const ownerWallet = await this.walletRepository.ensureWalletInTransaction(
        tx,
        event.ownerType as OwnerType,
        String(event.ownerId),
        String(event.currency) as 'XAF',
      );

      let fromWalletId: string | null = null;
      if (event.fromWalletOwnerType && event.fromWalletOwnerId) {
        const fromWallet = await this.walletRepository.ensureWalletInTransaction(
          tx,
          event.fromWalletOwnerType as OwnerType,
          String(event.fromWalletOwnerId),
          String(event.currency) as 'XAF',
        );
        fromWalletId = fromWallet.id;
      }

      let toWalletId: string | null = null;
      if (event.toWalletOwnerType && event.toWalletOwnerId) {
        const toWallet = await this.walletRepository.ensureWalletInTransaction(
          tx,
          event.toWalletOwnerType as OwnerType,
          String(event.toWalletOwnerId),
          String(event.currency) as 'XAF',
        );
        toWalletId = toWallet.id;
      }

      const balanceAfter =
        String(event.direction) === 'OUT' ? ownerWallet.availableBalance : ownerWallet.availableBalance;

      await this.transactionRepository.createMany(tx, [
        {
          ownerType: event.ownerType as OwnerType,
          ownerId: String(event.ownerId),
          currency: String(event.currency) as 'XAF',
          direction: String(event.direction) as 'IN' | 'OUT',
          amount: Number(event.amountInCents),
          type: String(event.type),
          status: String(event.status) as 'pending' | 'completed' | 'failed' | 'cancelled',
          label: String(event.label),
          balanceAfter,
          fromWalletId,
          toWalletId,
          referenceType: String(event.referenceType),
          referenceId: String(event.referenceId),
          metadata: (event.metadata as Record<string, unknown>) ?? {},
          occurredAt: new Date(event.occurredAt),
        },
      ]);
    });
  }

  private async projectMovement(input: {
    ownerType: OwnerType;
    ownerId: string;
    currency: string;
    direction: 'IN' | 'OUT';
    amountInCents: number;
    type: string;
    label: string;
    status: 'pending' | 'completed' | 'failed' | 'cancelled';
    referenceType: string;
    referenceId: string;
    metadata: Record<string, unknown>;
    occurredAt: Date;
    availability: 'PENDING' | 'AVAILABLE';
    debitSystemWallet: boolean;
    creditSystemWallet: boolean;
  }): Promise<void> {
    const ownerExisting = await this.transactionRepository.findByReference(
      input.ownerType,
      input.ownerId,
      input.referenceType,
      input.referenceId,
      input.type,
    );
    const systemExisting = await this.transactionRepository.findByReference(
      SYSTEM_OWNER_TYPE,
      SYSTEM_OWNER_ID,
      input.referenceType,
      input.referenceId,
      input.type,
    );

    if (ownerExisting && systemExisting) {
      return;
    }

    await this.db.transaction(async (tx) => {
      const ownerWallet = await this.walletRepository.ensureWalletInTransaction(
        tx,
        input.ownerType,
        input.ownerId,
        input.currency as 'XAF',
      );
      const systemWallet = await this.walletRepository.ensureWalletInTransaction(
        tx,
        SYSTEM_OWNER_TYPE,
        SYSTEM_OWNER_ID,
        input.currency as 'XAF',
      );

      let ownerBalanceAfter = input.direction === 'OUT'
        ? ownerWallet.availableBalance
        : input.availability === 'PENDING'
          ? ownerWallet.pendingBalance
          : ownerWallet.availableBalance;
      let systemBalanceAfter = systemWallet.availableBalance;

      if (input.direction === 'OUT') {
        const debitedWallet = await this.walletRepository.debitAvailableIfEnough(tx, {
          ownerType: input.ownerType,
          ownerId: input.ownerId,
          currency: input.currency as 'XAF',
          amount: input.amountInCents,
        });

        if (!debitedWallet) {
          throw new Error(
            `Projection failed: insufficient available balance for ${input.ownerType}/${input.ownerId}`,
          );
        }
        ownerBalanceAfter = debitedWallet.availableBalance;

        if (input.creditSystemWallet) {
          const creditedSystemWallet = await this.walletRepository.creditAvailable(tx, {
            ownerType: SYSTEM_OWNER_TYPE,
            ownerId: SYSTEM_OWNER_ID,
            currency: input.currency as 'XAF',
            amount: input.amountInCents,
          });
          systemBalanceAfter = creditedSystemWallet.availableBalance;
        }
      } else {
        const creditedWallet = await this.walletRepository.creditPendingOrAvailable(tx, {
          ownerType: input.ownerType,
          ownerId: input.ownerId,
          currency: input.currency as 'XAF',
          amount: input.amountInCents,
          availability: input.availability,
        });
        ownerBalanceAfter =
          input.availability === 'PENDING'
            ? creditedWallet.pendingBalance
            : creditedWallet.availableBalance;

        if (input.debitSystemWallet) {
          const debitedSystemWallet = await this.walletRepository.debitAvailableIfEnough(tx, {
            ownerType: SYSTEM_OWNER_TYPE,
            ownerId: SYSTEM_OWNER_ID,
            currency: input.currency as 'XAF',
            amount: input.amountInCents,
          });

          if (!debitedSystemWallet) {
            throw new Error('Projection failed: insufficient SYSTEM/lebonplan available balance');
          }
          systemBalanceAfter = debitedSystemWallet.availableBalance;
        }
      }

      await this.transactionRepository.createMany(tx, [
        {
          ownerType: input.ownerType,
          ownerId: input.ownerId,
          currency: input.currency as 'XAF',
          direction: input.direction,
          amount: input.amountInCents,
          type: input.type,
          status: input.status,
          label: input.label,
          balanceAfter: ownerBalanceAfter,
          fromWalletId: input.direction === 'OUT' ? ownerWallet.id : systemWallet.id,
          toWalletId: input.direction === 'OUT' ? systemWallet.id : ownerWallet.id,
          referenceType: input.referenceType,
          referenceId: input.referenceId,
          metadata: {
            ...input.metadata,
            balanceAvailability: input.availability,
          },
          occurredAt: input.occurredAt,
        },
        {
          ownerType: SYSTEM_OWNER_TYPE,
          ownerId: SYSTEM_OWNER_ID,
          currency: input.currency as 'XAF',
          direction: input.direction === 'OUT' ? 'IN' : 'OUT',
          amount: input.amountInCents,
          type: input.type,
          status: input.status,
          label: input.label,
          balanceAfter: systemBalanceAfter,
          fromWalletId: input.direction === 'OUT' ? ownerWallet.id : systemWallet.id,
          toWalletId: input.direction === 'OUT' ? systemWallet.id : ownerWallet.id,
          referenceType: input.referenceType,
          referenceId: input.referenceId,
          metadata: {
            ...input.metadata,
            counterpartyOwnerType: input.ownerType,
            counterpartyOwnerId: input.ownerId,
            balanceAvailability: input.direction === 'OUT' ? 'AVAILABLE' : input.availability,
          },
          occurredAt: input.occurredAt,
        },
      ]);
    });

    this.logger.info('Wallet projection updated from financial event', {
      ownerType: input.ownerType,
      ownerId: input.ownerId,
      type: input.type,
      referenceId: input.referenceId,
    });
  }
}
