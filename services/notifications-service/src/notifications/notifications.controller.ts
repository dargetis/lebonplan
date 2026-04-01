import {
  Controller,
  Post,
  Get,
  Sse,
  Body,
  Param,
  ParseIntPipe,
  Query,
  MessageEvent,
  Logger,
} from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { CurrentUser, Public, AuthPayload } from '@lebonplan/shared-auth';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Observable } from 'rxjs';
import { RealtimeNotificationsService } from './realtime-notifications.service';

@ApiTags('Notifications')
@Controller('notifications')
export class NotificationsController {
  private readonly logger = new Logger(NotificationsController.name);

  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly realtimeNotificationsService: RealtimeNotificationsService,
  ) { }

  @Sse('stream')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Stream realtime notifications for the authenticated user' })
  streamNotifications(@CurrentUser() user: AuthPayload): Observable<MessageEvent> {
    this.logger.log(`SSE stream subscribed for user ${String(user.id)}`);
    return this.realtimeNotificationsService.streamForUser(String(user.id));
  }

  @Post()
  @Public()
  @ApiOperation({ summary: 'Create a notification' })
  @ApiResponse({ status: 201, description: 'Notification created successfully' })
  async createGenericNotification(@Body() dto: CreateNotificationDto) {
    return this.notificationsService.createNotification(
      dto.userId,
      dto.message,
    );
  }

  @Get('me')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get notifications for the authenticated user' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of notifications per page' })
  @ApiQuery({ name: 'offset', required: false, type: Number, description: 'Offset for pagination' })
  @ApiResponse({ status: 200, description: 'Notifications retrieved successfully' })
  async getMyNotifications(
    @CurrentUser() user: AuthPayload,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    const limitNum = limit ? parseInt(limit, 10) : 10;
    const offsetNum = offset ? parseInt(offset, 10) : 0;
    const userId = Number(user.id);

    return this.notificationsService.getNotificationsForUserPaginated(
      userId,
      limitNum,
      offsetNum,
    );
  }

  @Get(':userId')
  @Public()
  @ApiOperation({ summary: 'Get notifications for a specific user (legacy endpoint)' })
  @ApiResponse({ status: 200, description: 'Notifications retrieved successfully' })
  async getNotifications(@Param('userId', ParseIntPipe) userId: number) {
    return this.notificationsService.getNotificationsForUser(userId);
  }
}
