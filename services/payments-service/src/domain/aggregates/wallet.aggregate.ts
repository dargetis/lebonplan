import { Aggregate, AggregateRoot, EventHandler, EventStream, Id } from '@ocoda/event-sourcing';
import { OwnerType } from '../enums/owner-type.enum';
import { PaymentMethod } from '../enums/payment-method.enum';
import {
  CashoutDebitedFinancialEvent,
  CashoutFeeDebitedFinancialEvent,
  CashoutFeeReversedFinancialEvent,
  CashoutReversedFinancialEvent,
  WalletCreditedFinancialEvent,
  WalletDebitedFinancialEvent,
  WalletPendingCreditReleasedFinancialEvent,
  WalletTransactionStatus,
  WalletTransactionRecordedFinancialEvent,
  WalletTransactionStatusUpdatedFinancialEvent,
  WalletCurrency,
  WalletBalanceAvailability,
} from '../events/financial-events';

@Aggregate({ streamName: 'wallet' })
export class WalletAggregate extends AggregateRoot {
  ownerType: OwnerType;
  ownerId: string;
  currency: WalletCurrency;
  availableBalanceInCents = 0;
  pendingBalanceInCents = 0;
  private readonly appliedKeys = new Set<string>();

  constructor(ownerType: OwnerType, ownerId: string, currency: WalletCurrency = 'XAF') {
    super();
    this.ownerType = ownerType;
    this.ownerId = ownerId;
    this.currency = currency;
  }

  static create(ownerType: OwnerType, ownerId: string, currency: WalletCurrency = 'XAF'): WalletAggregate {
    return new WalletAggregate(ownerType, ownerId, currency);
  }

  static createAggregateId(ownerType: OwnerType, ownerId: string, currency: WalletCurrency = 'XAF'): Id {
    return Id.from(`${ownerType}:${ownerId}:${currency}`);
  }

  get stream(): EventStream {
    return EventStream.for(
      WalletAggregate,
      WalletAggregate.createAggregateId(this.ownerType, this.ownerId, this.currency),
    );
  }

  requestCashout(input: {
    reference: string;
    amountInCents: number;
    feeAmountInCents: number;
    cashoutMethod: PaymentMethod;
    phoneNumber: string;
    payoutPercent: number;
    occurredAt?: Date;
  }): void {
    const debitKey = this.buildKey('cashout_debited', input.reference);
    if (this.appliedKeys.has(debitKey)) {
      return;
    }

    const totalDebit = input.amountInCents + input.feeAmountInCents;
    if (this.availableBalanceInCents < totalDebit) {
      throw new Error(`Insufficient available balance for wallet ${this.ownerType}/${this.ownerId}`);
    }

    const occurredAt = input.occurredAt ?? new Date();
    this.applyEvent(
      new CashoutDebitedFinancialEvent({
        ownerType: this.ownerType,
        ownerId: this.ownerId,
        currency: this.currency,
        reference: input.reference,
        amountInCents: input.amountInCents,
        occurredAt,
        cashoutMethod: input.cashoutMethod,
        phoneNumber: input.phoneNumber,
      }),
    );

    if (input.feeAmountInCents > 0) {
      this.applyEvent(
        new CashoutFeeDebitedFinancialEvent({
          ownerType: this.ownerType,
          ownerId: this.ownerId,
          currency: this.currency,
          reference: input.reference,
          amountInCents: input.feeAmountInCents,
          occurredAt,
          cashoutMethod: input.cashoutMethod,
          payoutPercent: input.payoutPercent,
        }),
      );
    }
  }

  reverseCashout(input: {
    reference: string;
    amountInCents: number;
    feeAmountInCents: number;
    reason: string;
    occurredAt?: Date;
  }): void {
    const reversalKey = this.buildKey('cashout_reversed', input.reference);
    if (this.appliedKeys.has(reversalKey)) {
      return;
    }

    const debitKey = this.buildKey('cashout_debited', input.reference);
    if (!this.appliedKeys.has(debitKey)) {
      return;
    }

    const occurredAt = input.occurredAt ?? new Date();
    this.applyEvent(
      new CashoutReversedFinancialEvent({
        ownerType: this.ownerType,
        ownerId: this.ownerId,
        currency: this.currency,
        reference: input.reference,
        amountInCents: input.amountInCents,
        occurredAt,
        reason: input.reason,
      }),
    );

    if (input.feeAmountInCents > 0) {
      this.applyEvent(
        new CashoutFeeReversedFinancialEvent({
          ownerType: this.ownerType,
          ownerId: this.ownerId,
          currency: this.currency,
          reference: input.reference,
          amountInCents: input.feeAmountInCents,
          occurredAt,
          reason: input.reason,
        }),
      );
    }
  }

  credit(input: {
    reference: string;
    amountInCents: number;
    type: string;
    label: string;
    referenceType: string;
    referenceId: string;
    status?: WalletTransactionStatus;
    balanceAvailability?: WalletBalanceAvailability;
    metadata?: Record<string, unknown>;
    fromWalletOwnerType?: OwnerType | null;
    fromWalletOwnerId?: string | null;
    occurredAt?: Date;
  }): void {
    const creditKey = this.buildKey(`wallet_credited:${input.type}`, input.reference);
    if (this.appliedKeys.has(creditKey)) {
      return;
    }

    this.applyEvent(
      new WalletCreditedFinancialEvent({
        ownerType: this.ownerType,
        ownerId: this.ownerId,
        currency: this.currency,
        reference: input.reference,
        amountInCents: input.amountInCents,
        occurredAt: input.occurredAt ?? new Date(),
        type: input.type,
        label: input.label,
        status: input.status ?? 'completed',
        balanceAvailability: input.balanceAvailability ?? 'AVAILABLE',
        referenceType: input.referenceType,
        referenceId: input.referenceId,
        metadata: input.metadata,
        fromWalletOwnerType: input.fromWalletOwnerType ?? null,
        fromWalletOwnerId: input.fromWalletOwnerId ?? null,
        toWalletOwnerType: this.ownerType,
        toWalletOwnerId: this.ownerId,
      }),
    );
  }

  debit(input: {
    reference: string;
    amountInCents: number;
    type: string;
    label: string;
    allowNegativeBalance?: boolean;
    referenceType: string;
    referenceId: string;
    status?: WalletTransactionStatus;
    metadata?: Record<string, unknown>;
    toWalletOwnerType?: OwnerType | null;
    toWalletOwnerId?: string | null;
    occurredAt?: Date;
  }): void {
    const debitKey = this.buildKey(`wallet_debited:${input.type}`, input.reference);
    if (this.appliedKeys.has(debitKey)) {
      return;
    }

    if (!input.allowNegativeBalance && this.availableBalanceInCents < input.amountInCents) {
      throw new Error(`Insufficient available balance for wallet ${this.ownerType}/${this.ownerId}`);
    }

    this.applyEvent(
      new WalletDebitedFinancialEvent({
        ownerType: this.ownerType,
        ownerId: this.ownerId,
        currency: this.currency,
        reference: input.reference,
        amountInCents: input.amountInCents,
        occurredAt: input.occurredAt ?? new Date(),
        type: input.type,
        label: input.label,
        status: input.status ?? 'completed',
        balanceAvailability: 'AVAILABLE',
        allowNegativeBalance: input.allowNegativeBalance ?? false,
        referenceType: input.referenceType,
        referenceId: input.referenceId,
        metadata: input.metadata,
        fromWalletOwnerType: this.ownerType,
        fromWalletOwnerId: this.ownerId,
        toWalletOwnerType: input.toWalletOwnerType ?? null,
        toWalletOwnerId: input.toWalletOwnerId ?? null,
      }),
    );
  }

  releasePendingCredit(input: {
    reference: string;
    amountInCents: number;
    type: string;
    referenceType: string;
    referenceId: string;
    targetStatus?: WalletTransactionStatus;
    occurredAt?: Date;
  }): void {
    const releaseKey = this.buildKey(`wallet_pending_released:${input.type}`, input.reference);
    if (this.appliedKeys.has(releaseKey)) {
      return;
    }

    if (this.pendingBalanceInCents < input.amountInCents) {
      throw new Error(`Insufficient pending balance for wallet ${this.ownerType}/${this.ownerId}`);
    }

    this.applyEvent(
      new WalletPendingCreditReleasedFinancialEvent({
        ownerType: this.ownerType,
        ownerId: this.ownerId,
        currency: this.currency,
        reference: input.reference,
        amountInCents: input.amountInCents,
        occurredAt: input.occurredAt ?? new Date(),
        type: input.type,
        referenceType: input.referenceType,
        referenceId: input.referenceId,
        targetStatus: input.targetStatus ?? 'completed',
      }),
    );
  }

  updateTransactionStatus(input: {
    reference: string;
    type: string;
    referenceType: string;
    referenceId: string;
    status: WalletTransactionStatus;
    occurredAt?: Date;
  }): void {
    const statusKey = this.buildKey(`wallet_transaction_status:${input.type}:${input.status}`, input.reference);
    if (this.appliedKeys.has(statusKey)) {
      return;
    }

    this.applyEvent(
      new WalletTransactionStatusUpdatedFinancialEvent({
        ownerType: this.ownerType,
        ownerId: this.ownerId,
        currency: this.currency,
        reference: input.reference,
        occurredAt: input.occurredAt ?? new Date(),
        type: input.type,
        referenceType: input.referenceType,
        referenceId: input.referenceId,
        status: input.status,
      }),
    );
  }

  recordTransaction(input: {
    reference: string;
    amountInCents: number;
    direction: 'IN' | 'OUT';
    type: string;
    label: string;
    referenceType: string;
    referenceId: string;
    status?: WalletTransactionStatus;
    metadata?: Record<string, unknown>;
    fromWalletOwnerType?: OwnerType | null;
    fromWalletOwnerId?: string | null;
    toWalletOwnerType?: OwnerType | null;
    toWalletOwnerId?: string | null;
    occurredAt?: Date;
  }): void {
    const key = this.buildKey(`wallet_transaction_recorded:${input.type}`, input.reference);
    if (this.appliedKeys.has(key)) {
      return;
    }

    this.applyEvent(
      new WalletTransactionRecordedFinancialEvent({
        ownerType: this.ownerType,
        ownerId: this.ownerId,
        currency: this.currency,
        reference: input.reference,
        amountInCents: input.amountInCents,
        occurredAt: input.occurredAt ?? new Date(),
        direction: input.direction,
        type: input.type,
        label: input.label,
        status: input.status ?? 'completed',
        referenceType: input.referenceType,
        referenceId: input.referenceId,
        metadata: input.metadata,
        fromWalletOwnerType: input.fromWalletOwnerType ?? null,
        fromWalletOwnerId: input.fromWalletOwnerId ?? null,
        toWalletOwnerType: input.toWalletOwnerType ?? null,
        toWalletOwnerId: input.toWalletOwnerId ?? null,
      }),
    );
  }

  @EventHandler(CashoutDebitedFinancialEvent)
  protected onCashoutDebited(event: CashoutDebitedFinancialEvent): void {
    this.availableBalanceInCents -= event.amountInCents;
    this.appliedKeys.add(this.buildKey('cashout_debited', event.reference));
  }

  @EventHandler(CashoutFeeDebitedFinancialEvent)
  protected onCashoutFeeDebited(event: CashoutFeeDebitedFinancialEvent): void {
    this.availableBalanceInCents -= event.amountInCents;
    this.appliedKeys.add(this.buildKey('cashout_fee_debited', event.reference));
  }

  @EventHandler(CashoutReversedFinancialEvent)
  protected onCashoutReversed(event: CashoutReversedFinancialEvent): void {
    this.availableBalanceInCents += event.amountInCents;
    this.appliedKeys.add(this.buildKey('cashout_reversed', event.reference));
  }

  @EventHandler(CashoutFeeReversedFinancialEvent)
  protected onCashoutFeeReversed(event: CashoutFeeReversedFinancialEvent): void {
    this.availableBalanceInCents += event.amountInCents;
    this.appliedKeys.add(this.buildKey('cashout_fee_reversed', event.reference));
  }

  @EventHandler(WalletCreditedFinancialEvent)
  protected onWalletCredited(event: WalletCreditedFinancialEvent): void {
    if (event.balanceAvailability === 'PENDING') {
      this.pendingBalanceInCents += event.amountInCents;
    } else {
      this.availableBalanceInCents += event.amountInCents;
    }

    this.appliedKeys.add(this.buildKey(`wallet_credited:${event.type}`, event.reference));
  }

  @EventHandler(WalletDebitedFinancialEvent)
  protected onWalletDebited(event: WalletDebitedFinancialEvent): void {
    this.availableBalanceInCents -= event.amountInCents;
    this.appliedKeys.add(this.buildKey(`wallet_debited:${event.type}`, event.reference));
  }

  @EventHandler(WalletPendingCreditReleasedFinancialEvent)
  protected onWalletPendingCreditReleased(event: WalletPendingCreditReleasedFinancialEvent): void {
    this.pendingBalanceInCents -= event.amountInCents;
    this.availableBalanceInCents += event.amountInCents;
    this.appliedKeys.add(this.buildKey(`wallet_pending_released:${event.type}`, event.reference));
  }

  @EventHandler(WalletTransactionRecordedFinancialEvent)
  protected onWalletTransactionRecorded(event: WalletTransactionRecordedFinancialEvent): void {
    this.appliedKeys.add(this.buildKey(`wallet_transaction_recorded:${event.type}`, event.reference));
  }

  @EventHandler(WalletTransactionStatusUpdatedFinancialEvent)
  protected onWalletTransactionStatusUpdated(event: WalletTransactionStatusUpdatedFinancialEvent): void {
    this.appliedKeys.add(
      this.buildKey(`wallet_transaction_status:${event.type}:${event.status}`, event.reference),
    );
  }

  private buildKey(type: string, reference: string): string {
    return `${type}:${reference}`;
  }
}
