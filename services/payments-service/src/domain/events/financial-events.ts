import { Event } from '@ocoda/event-sourcing';
import { OwnerType } from '../enums/owner-type.enum';
import { PaymentMethod } from '../enums/payment-method.enum';

export type WalletCurrency = 'XAF';
export type WalletTransactionStatus = 'pending' | 'completed' | 'failed' | 'cancelled';
export type WalletBalanceAvailability = 'PENDING' | 'AVAILABLE';

type BaseFinancialEventProps = {
  ownerType: OwnerType;
  ownerId: string;
  currency: WalletCurrency;
  reference: string;
  amountInCents: number;
  occurredAt: Date;
};

type WalletProjectionMovementProps = BaseFinancialEventProps & {
  type: string;
  label: string;
  status: WalletTransactionStatus;
  balanceAvailability: WalletBalanceAvailability;
  allowNegativeBalance?: boolean;
  referenceType: string;
  referenceId: string;
  metadata?: Record<string, unknown>;
  fromWalletOwnerType?: OwnerType | null;
  fromWalletOwnerId?: string | null;
  toWalletOwnerType?: OwnerType | null;
  toWalletOwnerId?: string | null;
};

@Event('cashout-debited')
export class CashoutDebitedFinancialEvent {
  readonly ownerType!: OwnerType;
  readonly ownerId!: string;
  readonly currency!: WalletCurrency;
  readonly reference!: string;
  readonly amountInCents!: number;
  readonly occurredAt!: Date;
  readonly cashoutMethod!: PaymentMethod;
  readonly phoneNumber!: string;

  constructor(
    props: BaseFinancialEventProps & {
      cashoutMethod: PaymentMethod;
      phoneNumber: string;
    },
  ) {
    Object.assign(this, props);
  }
}

@Event('cashout-fee-debited')
export class CashoutFeeDebitedFinancialEvent {
  readonly ownerType!: OwnerType;
  readonly ownerId!: string;
  readonly currency!: WalletCurrency;
  readonly reference!: string;
  readonly amountInCents!: number;
  readonly occurredAt!: Date;
  readonly cashoutMethod!: PaymentMethod;
  readonly payoutPercent!: number;

  constructor(
    props: BaseFinancialEventProps & {
      cashoutMethod: PaymentMethod;
      payoutPercent: number;
    },
  ) {
    Object.assign(this, props);
  }
}

@Event('cashout-reversed')
export class CashoutReversedFinancialEvent {
  readonly ownerType!: OwnerType;
  readonly ownerId!: string;
  readonly currency!: WalletCurrency;
  readonly reference!: string;
  readonly amountInCents!: number;
  readonly occurredAt!: Date;
  readonly reason!: string;

  constructor(
    props: BaseFinancialEventProps & {
      reason: string;
    },
  ) {
    Object.assign(this, props);
  }
}

@Event('cashout-fee-reversed')
export class CashoutFeeReversedFinancialEvent {
  readonly ownerType!: OwnerType;
  readonly ownerId!: string;
  readonly currency!: WalletCurrency;
  readonly reference!: string;
  readonly amountInCents!: number;
  readonly occurredAt!: Date;
  readonly reason!: string;

  constructor(
    props: BaseFinancialEventProps & {
      reason: string;
    },
  ) {
    Object.assign(this, props);
  }
}

@Event('wallet-credited')
export class WalletCreditedFinancialEvent {
  readonly ownerType!: OwnerType;
  readonly ownerId!: string;
  readonly currency!: WalletCurrency;
  readonly reference!: string;
  readonly amountInCents!: number;
  readonly occurredAt!: Date;
  readonly type!: string;
  readonly label!: string;
  readonly status!: WalletTransactionStatus;
  readonly balanceAvailability!: WalletBalanceAvailability;
  readonly allowNegativeBalance!: boolean;
  readonly referenceType!: string;
  readonly referenceId!: string;
  readonly metadata!: Record<string, unknown>;
  readonly fromWalletOwnerType!: OwnerType | null;
  readonly fromWalletOwnerId!: string | null;
  readonly toWalletOwnerType!: OwnerType | null;
  readonly toWalletOwnerId!: string | null;

  constructor(props: WalletProjectionMovementProps) {
    Object.assign(this, {
      metadata: {},
      allowNegativeBalance: false,
      fromWalletOwnerType: null,
      fromWalletOwnerId: null,
      toWalletOwnerType: null,
      toWalletOwnerId: null,
      ...props,
    });
  }
}

@Event('wallet-debited')
export class WalletDebitedFinancialEvent {
  readonly ownerType!: OwnerType;
  readonly ownerId!: string;
  readonly currency!: WalletCurrency;
  readonly reference!: string;
  readonly amountInCents!: number;
  readonly occurredAt!: Date;
  readonly type!: string;
  readonly label!: string;
  readonly status!: WalletTransactionStatus;
  readonly balanceAvailability!: WalletBalanceAvailability;
  readonly allowNegativeBalance!: boolean;
  readonly referenceType!: string;
  readonly referenceId!: string;
  readonly metadata!: Record<string, unknown>;
  readonly fromWalletOwnerType!: OwnerType | null;
  readonly fromWalletOwnerId!: string | null;
  readonly toWalletOwnerType!: OwnerType | null;
  readonly toWalletOwnerId!: string | null;

  constructor(props: WalletProjectionMovementProps) {
    Object.assign(this, {
      metadata: {},
      allowNegativeBalance: false,
      fromWalletOwnerType: null,
      fromWalletOwnerId: null,
      toWalletOwnerType: null,
      toWalletOwnerId: null,
      ...props,
    });
  }
}

@Event('wallet-pending-credit-released')
export class WalletPendingCreditReleasedFinancialEvent {
  readonly ownerType!: OwnerType;
  readonly ownerId!: string;
  readonly currency!: WalletCurrency;
  readonly reference!: string;
  readonly amountInCents!: number;
  readonly occurredAt!: Date;
  readonly type!: string;
  readonly referenceType!: string;
  readonly referenceId!: string;
  readonly targetStatus!: WalletTransactionStatus;

  constructor(
    props: BaseFinancialEventProps & {
      type: string;
      referenceType: string;
      referenceId: string;
      targetStatus: WalletTransactionStatus;
    },
  ) {
    Object.assign(this, props);
  }
}

@Event('wallet-transaction-status-updated')
export class WalletTransactionStatusUpdatedFinancialEvent {
  readonly ownerType!: OwnerType;
  readonly ownerId!: string;
  readonly currency!: WalletCurrency;
  readonly reference!: string;
  readonly occurredAt!: Date;
  readonly type!: string;
  readonly referenceType!: string;
  readonly referenceId!: string;
  readonly status!: WalletTransactionStatus;

  constructor(
    props: Omit<BaseFinancialEventProps, 'amountInCents'> & {
      type: string;
      referenceType: string;
      referenceId: string;
      status: WalletTransactionStatus;
    },
  ) {
    Object.assign(this, props);
  }
}

@Event('wallet-transaction-recorded')
export class WalletTransactionRecordedFinancialEvent {
  readonly ownerType!: OwnerType;
  readonly ownerId!: string;
  readonly currency!: WalletCurrency;
  readonly reference!: string;
  readonly occurredAt!: Date;
  readonly amountInCents!: number;
  readonly direction!: 'IN' | 'OUT';
  readonly type!: string;
  readonly label!: string;
  readonly status!: WalletTransactionStatus;
  readonly referenceType!: string;
  readonly referenceId!: string;
  readonly metadata!: Record<string, unknown>;
  readonly fromWalletOwnerType!: OwnerType | null;
  readonly fromWalletOwnerId!: string | null;
  readonly toWalletOwnerType!: OwnerType | null;
  readonly toWalletOwnerId!: string | null;

  constructor(
    props: Omit<WalletProjectionMovementProps, 'balanceAvailability'> & {
      direction: 'IN' | 'OUT';
    },
  ) {
    Object.assign(this, {
      metadata: {},
      fromWalletOwnerType: null,
      fromWalletOwnerId: null,
      toWalletOwnerType: null,
      toWalletOwnerId: null,
      ...props,
    });
  }
}
