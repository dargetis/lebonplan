import {
    Controller,
    Post,
    Get,
    Body,
    Param,
    Query,
    HttpStatus,
    HttpException,
    Req
} from '@nestjs/common';
import {
    ApiTags,
    ApiOperation,
    ApiResponse,
    ApiParam,
    ApiQuery,
    ApiBody,
    ApiBearerAuth
} from '@nestjs/swagger';
import { LoggerService } from '@lebonplan/shared-logging';
import { CurrentUser, AuthPayload } from '@lebonplan/shared-auth';

import { SendMessageUseCase } from '../../application/use-cases/negotiations/commands/send-message.usecase';
import { GetMessagesUseCase } from '../../application/use-cases/negotiations/queries/get-messages.usecase';
import { SendMessageCommand } from '../../application/use-cases/negotiations/commands/send-message.command';
import { GetMessagesQuery } from '../../application/use-cases/negotiations/queries/get-messages.query';

import { SendMessageRequest } from '../dto/requests/send-message.request';
import {
    SendMessageResponse,
    GetMessagesResponse
} from '../dto/responses/message.response';
import { ApiErrorResponse } from '../dto/responses/common.response';

@ApiTags('Messages')
@ApiBearerAuth('access-token')
@Controller('v1/messages')
export class MessageController {
    constructor(
        private readonly sendMessageUseCase: SendMessageUseCase,
        private readonly getMessagesUseCase: GetMessagesUseCase,
        private readonly logger: LoggerService
    ) { }

    @Post()
    @ApiOperation({
        summary: 'Send a message in negotiation',
        description: 'Send a new message in an active negotiation as authenticated user'
    })
    @ApiBody({ type: SendMessageRequest })
    @ApiResponse({
        status: 201,
        description: 'Message sent successfully',
        type: SendMessageResponse
    })
    @ApiResponse({
        status: 400,
        description: 'Bad request - validation errors',
        type: ApiErrorResponse
    })
    @ApiResponse({
        status: 403,
        description: 'Not authorized to send message',
        type: ApiErrorResponse
    })
    @ApiResponse({
        status: 404,
        description: 'Negotiation not found',
        type: ApiErrorResponse
    })
    async sendMessage(
        @Body() request: SendMessageRequest,
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ): Promise<SendMessageResponse> {
        try {
            const logger = req.logger || this.logger;
            const senderId = String(user.id);

            logger.info('Send message request received', {
                negotiationId: request.negotiationId,
                senderId,
                messageLength: request.message.length
            });

            // Create command with authenticated user ID
            const command = new SendMessageCommand(
                request.negotiationId,
                senderId,
                request.message
            );

            // Execute use case
            const result = await this.sendMessageUseCase.execute(command, logger);

            if (result.isFailure) {
                logger.warn('Send message failed', {
                    error: typeof result.error === 'string' ? new Error(result.error) : result.error,
                    negotiationId: request.negotiationId,
                    senderId
                });

                if (result.error.includes('not found')) {
                    throw new HttpException(result.error, HttpStatus.NOT_FOUND);
                }
                if (result.error.includes('Not authorized')) {
                    throw new HttpException(result.error, HttpStatus.FORBIDDEN);
                }
                throw new HttpException(result.error, HttpStatus.BAD_REQUEST);
            }

            logger.info('Message sent successfully', {
                messageId: result.value.messageId,
                negotiationId: result.value.negotiationId,
                senderId: result.value.senderId
            });

            return result.value;

        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in send message endpoint', error as Error, {
                negotiationId: request.negotiationId,
                senderId: String(user.id)
            });

            throw new HttpException(
                'An unexpected error occurred while sending message',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    @Get('negotiation/:negotiationId')
    @ApiOperation({
        summary: 'Get messages for negotiation',
        description: 'Retrieve paginated messages for a specific negotiation (only for participants)'
    })
    @ApiParam({
        name: 'negotiationId',
        description: 'ID of the negotiation',
        example: 'nego_123'
    })
    @ApiQuery({
        name: 'limit',
        description: 'Number of messages per page (1-50)',
        example: 20,
        required: false
    })
    @ApiQuery({
        name: 'cursor',
        description: 'Cursor for pagination (message ID)',
        example: 'msg_789',
        required: false
    })
    @ApiResponse({
        status: 200,
        description: 'Messages retrieved successfully',
        type: GetMessagesResponse
    })
    @ApiResponse({
        status: 400,
        description: 'Invalid parameters',
        type: ApiErrorResponse
    })
    @ApiResponse({
        status: 403,
        description: 'User not authorized to view messages',
        type: ApiErrorResponse
    })
    @ApiResponse({
        status: 404,
        description: 'Negotiation not found',
        type: ApiErrorResponse
    })
    async getMessages(
        @Param('negotiationId') negotiationId: string,
        @CurrentUser() user: AuthPayload,
        @Req() req: any,
        @Query('limit') limit?: string,
        @Query('cursor') cursor?: string,
    ): Promise<GetMessagesResponse> {
        try {
            const logger = req.logger || this.logger;
            const userId = String(user.id);

            // Parse et valider les paramètres
            const parsedLimit = limit ? parseInt(limit, 10) : 20;

            if (parsedLimit < 1 || parsedLimit > 50) {
                throw new HttpException('Limit must be between 1 and 50', HttpStatus.BAD_REQUEST);
            }

            logger.info('Get messages request received', {
                negotiationId,
                userId,
                limit: parsedLimit,
                cursor
            });

            // Validate parameters
            if (!negotiationId || negotiationId.trim().length === 0) {
                throw new HttpException('Negotiation ID is required', HttpStatus.BAD_REQUEST);
            }

            // Create query with authenticated user ID
            const query = new GetMessagesQuery(negotiationId, userId, parsedLimit, cursor);

            // Execute use case
            const result = await this.getMessagesUseCase.execute(query);

            if (result.isFailure) {
                logger.warn('Get messages failed', {
                    error: typeof result.error === 'string' ? new Error(result.error) : result.error,
                    negotiationId,
                    userId
                });

                if (result.error.includes('not found')) {
                    throw new HttpException(result.error, HttpStatus.NOT_FOUND);
                }
                if (result.error.includes('Not authorized')) {
                    throw new HttpException(result.error, HttpStatus.FORBIDDEN);
                }
                throw new HttpException(result.error, HttpStatus.BAD_REQUEST);
            }

            logger.info('Messages retrieved successfully', {
                negotiationId,
                userId,
                messageCount: result.value.messages.length,
                hasMore: result.value.pagination.hasMore
            });

            return result.value;

        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in get messages endpoint', error as Error, {
                negotiationId,
                userId: String(user.id)
            });

            throw new HttpException(
                'An unexpected error occurred while retrieving messages',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }
}