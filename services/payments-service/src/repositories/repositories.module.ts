import { Module } from '@nestjs/common';
import { WebhookRepositoryService } from './webhook.repository';
import { SettingsRepositoryService } from './settings.repository';
import { PaymentRepository } from './payment.repository';
import { PricingVersionRepository } from './pricing-version.repository';
import { CashoutRepository } from './cashout.repository';
import { WalletRepository } from './wallet.repository';
import { TransactionRepository } from './transaction.repository';
import { WalletEventRepository } from './wallet-event.repository';

@Module({
  providers: [
    WebhookRepositoryService,
    SettingsRepositoryService,
    PaymentRepository,
    PricingVersionRepository,
    CashoutRepository,
    WalletRepository,
    TransactionRepository,
    WalletEventRepository,
  ],
  exports: [
    WebhookRepositoryService,
    SettingsRepositoryService,
    PaymentRepository,
    PricingVersionRepository,
    CashoutRepository,
    WalletRepository,
    TransactionRepository,
    WalletEventRepository,
  ],
})
export class RepositoriesModule {}
