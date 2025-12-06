import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { LoggerService } from '@lebonplan/shared-logging';
import { CalculatedRoutesRepository } from '../repositories/calculated-routes.repository';

@Injectable()
export class CalculatedRoutesCleanupScheduler {
  constructor(
    private readonly calculatedRoutesRepository: CalculatedRoutesRepository,
    private readonly logger: LoggerService
  ) { }

  @Cron(CronExpression.EVERY_HOUR)
  async handleCron() {
    this.logger.info('Starting calculated routes cleanup');

    try {
      const deletedCount = await this.calculatedRoutesRepository.deleteExpired();

      // ✅ Logger combien de routes sont protégées (avec orderId)
      const protectedCount = await this.calculatedRoutesRepository.countProtected();

      this.logger.info('Calculated routes cleanup completed', {
        deletedCount,
        protectedRoutesCount: protectedCount // Routes liées à une commande (non supprimées)
      });
    } catch (error) {
      this.logger.error('Error during calculated routes cleanup', error as Error);
    }
  }
}




