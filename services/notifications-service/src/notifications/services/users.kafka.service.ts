import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';
import { firstValueFrom, timeout, catchError, of } from 'rxjs';
import { KAFKA_RPC_PATTERNS } from '@lebonplan/shared-kafka';

export interface UserContact {
  id: number;
  email: string;
  username: string;
}

@Injectable()
export class UsersKafkaService implements OnModuleInit {
  private readonly logger = new Logger(UsersKafkaService.name);

  constructor(
    @Inject('USERS_RPC_CLIENT') private readonly usersRpcClient: ClientKafka,
  ) {}

  async onModuleInit(): Promise<void> {
    this.usersRpcClient.subscribeToResponseOf(
      KAFKA_RPC_PATTERNS['users-service'].GET_USER_CONTACT,
    );
    await this.usersRpcClient.connect();
  }

  async getUserContact(userId: number | string): Promise<UserContact | null> {
    const numericId = typeof userId === 'string' ? parseInt(userId, 10) : userId;
    if (isNaN(numericId)) {
      this.logger.warn(`Invalid userId: ${userId}`);
      return null;
    }

    try {
      const result = await firstValueFrom(
        this.usersRpcClient
          .send<UserContact | null>(
            KAFKA_RPC_PATTERNS['users-service'].GET_USER_CONTACT,
            { userId: numericId },
          )
          .pipe(
            timeout(5000),
            catchError((err) => {
              this.logger.error(`RPC GET_USER_CONTACT failed for userId=${numericId}`, err);
              return of(null);
            }),
          ),
      );
      return result;
    } catch (err) {
      this.logger.error(`Failed to get user contact for userId=${numericId}`, err);
      return null;
    }
  }
}
