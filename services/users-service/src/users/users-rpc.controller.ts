import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { KAFKA_RPC_PATTERNS } from '@lebonplan/shared-kafka';
import { UsersService } from './users.service';

@Controller()
export class UsersRpcController {
  constructor(private readonly usersService: UsersService) {}

  @MessagePattern(KAFKA_RPC_PATTERNS['users-service'].GET_USER_CONTACT)
  async getUserContact(@Payload() payload: { userId: number }) {
    try {
      const user = await this.usersService.findById(payload.userId);
      return {
        id: user.id,
        email: user.email,
        username: user.username,
      };
    } catch {
      return null;
    }
  }

  @MessagePattern(KAFKA_RPC_PATTERNS['users-service'].ENSURE_USER_ROLE)
  async ensureUserRole(@Payload() payload: { userId: number; roleName: string }) {
    return this.usersService.ensureRole(payload.roleName, payload.userId);
  }

  @MessagePattern(KAFKA_RPC_PATTERNS['users-service'].GET_ADMIN_CONTACTS)
  async getAdminContacts() {
    try {
      return await this.usersService.getAdminContacts();
    } catch {
      return [];
    }
  }
}
