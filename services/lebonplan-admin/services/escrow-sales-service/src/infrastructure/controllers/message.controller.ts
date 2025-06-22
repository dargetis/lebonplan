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

import { SendConversationMessageUseCase } from '../../application/use-cases/conversations/commands/send-conversation-message.usecase';
import { GetConversationMessagesUseCase } from '../../application/use-cases/conversations/queries/get-conversation-messages.usecase';
import { SendConversationMessageCommand } from '../../application/use-cases/conversations/commands/send-conversation-message.command';
import { GetConversationMessagesQuery } from '../../application/use-cases/conversations/queries/get-conversation-messages.query';

import { SendMessageRequest } from '../dto/requests/send-message.request';
import {
    SendMessageResponse,
    GetConversationMessagesResponse
} from '../dto/responses/message.response';
import { ApiErrorResponse } from '../dto/responses/common.response';

@ApiTags('Messages')
@ApiBearerAuth('access-token')
@Controller('v1/messages')
export class MessageController {
    constructor(
        private readonly sendConversationMessageUseCase: SendConversationMessageUseCase,
        private readonly getConversationMessagesUseCase: GetConversationMessagesUseCase,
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
            const command = new SendConversationMessageCommand(
                '', // conversationId sera résolu depuis negotiationId dans le use case
                senderId,
                request.message,
                request.negotiationId
            );

            // Execute use case
            const result = await this.sendConversationMessageUseCase.execute(command, logger);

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

    @Get('conversation/:conversationId')
    @ApiOperation({
        summary: 'Get messages for conversation',
        description: 'Retrieve paginated messages for a specific conversation (only for participants)'
    })
    @ApiParam({
        name: 'conversationId',
        description: 'ID of the conversation',
        example: 'conv_123'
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
        type: GetConversationMessagesResponse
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
        description: 'Conversation not found',
        type: ApiErrorResponse
    })
    async getConversationMessages(
        @Param('conversationId') conversationId: string,
        @CurrentUser() user: AuthPayload,
        @Req() req: any,
        @Query('limit') limit?: string,
        @Query('cursor') cursor?: string,
    ): Promise<GetConversationMessagesResponse> {
        try {
            const logger = req.logger || this.logger;
            const userId = String(user.id);

            // Parse et valider les paramètres
            const parsedLimit = limit ? parseInt(limit, 10) : 20;

            if (parsedLimit < 1 || parsedLimit > 50) {
                throw new HttpException('Limit must be between 1 and 50', HttpStatus.BAD_REQUEST);
            }

            logger.info('Get conversation messages request received', {
                conversationId,
                userId,
                limit: parsedLimit,
                cursor
            });

            // Validate parameters
            if (!conversationId || conversationId.trim().length === 0) {
                throw new HttpException('Conversation ID is required', HttpStatus.BAD_REQUEST);
            }

            // Create query with authenticated user ID
            const query = new GetConversationMessagesQuery(conversationId, userId, parsedLimit, cursor);

            // Execute use case
            const result = await this.getConversationMessagesUseCase.execute(query);

            if (result.isFailure) {
                logger.warn('Get conversation messages failed', {
                    error: typeof result.error === 'string' ? new Error(result.error) : result.error,
                    conversationId,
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

            logger.info('Conversation messages retrieved successfully', {
                conversationId,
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
            logger.error('Unexpected error in get conversation messages endpoint', error as Error, {
                conversationId,
                userId: String(user.id)
            });

            throw new HttpException(
                'An unexpected error occurred while retrieving conversation messages',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }
}