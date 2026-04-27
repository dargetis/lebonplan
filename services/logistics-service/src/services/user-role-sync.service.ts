import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { firstValueFrom, timeout } from 'rxjs';
import { KAFKA_RPC_PATTERNS } from '@lebonplan/shared-kafka';
import { LoggerService } from '@lebonplan/shared-logging';

@Injectable()
export class UserRoleSyncService implements OnModuleInit {
  constructor(
    @Inject('USERS_RPC_CLIENT') private readonly usersClient: ClientKafka,
    private readonly logger: LoggerService,
  ) {}

  async onModuleInit(): Promise<void> {
    this.usersClient.subscribeToResponseOf(KAFKA_RPC_PATTERNS['users-service'].ENSURE_USER_ROLE);
    await this.usersClient.connect();
  }

  async ensureRole(userId: string | number, roleName: string): Promise<{
    assigned: boolean;
    alreadyHadRole: boolean;
    roles: string[];
  }> {
    const numericUserId = Number(userId);
    if (!Number.isInteger(numericUserId)) {
      throw new Error(`Impossible d'assurer le rôle ${roleName}: userId invalide ${userId}`);
    }

    this.logger.info('Ensuring user role via users-service RPC', {
      userId: numericUserId,
      roleName,
    });

    return firstValueFrom(
      this.usersClient
        .send<{
          assigned: boolean;
          alreadyHadRole: boolean;
          roles: string[];
        }>(KAFKA_RPC_PATTERNS['users-service'].ENSURE_USER_ROLE, {
          userId: numericUserId,
          roleName,
        })
        .pipe(timeout(5000)),
    );
  }
}
