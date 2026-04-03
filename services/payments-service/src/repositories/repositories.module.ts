import { Module } from '@nestjs/common';
import { WebhookRepositoryService } from './webhook.repository';
import { SettingsRepositoryService } from './settings.repository';
import { PaymentRepository } from './payment.repository';
import { PricingVersionRepository } from './pricing-version.repository';
import { CashoutRepository } from './cashout.repository';
import { WalletRepository } from './wallet.repository';
import { TransactionRepository } from './transaction.repository';

@Module({
  providers: [
    WebhookRepositoryService,
    SettingsRepositoryService,
    PaymentRepository,
    PricingVersionRepository,
    CashoutRepository,
    WalletRepository,
    TransactionRepository,
  ],
  exports: [
    WebhookRepositoryService,
    SettingsRepositoryService,
    PaymentRepository,
    PricingVersionRepository,
    CashoutRepository,
    WalletRepository,
    TransactionRepository,
  ],
})
export class RepositoriesModule {}
