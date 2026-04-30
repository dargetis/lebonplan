import {
    Controller,
    Post,
    Get,
    Put,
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
import { CurrentUser, AuthPayload, Roles } from '@lebonplan/shared-auth';
import { CommandValidationError, QueryValidationError } from '../../domain/errors/domain.error';

import { StartConversationUseCase } from '../../application/use-cases/conversations/commands/start-conversation.usecase';
import { GetConversationUseCase } from '../../application/use-cases/conversations/queries/get-conversation.usecase';
import { GetUserConversationsUseCase } from '../../application/use-cases/conversations/queries/get-user-conversations.usecase';
import { ArchiveConversationUseCase } from '../../application/use-cases/conversations/commands/archive-conversation.usecase';
import { MarkConversationReadUseCase } from '../../application/use-cases/conversations/commands/mark-conversation-read.usecase';

import { StartConversationCommand } from '../../application/use-cases/conversations/commands/start-conversation.command';
import { GetConversationQuery } from '../../application/use-cases/conversations/queries/get-conversation.query';
import { GetUserConversationsQuery } from '../../application/use-cases/conversations/queries/get-user-conversations.query';
import { ArchiveConversationCommand } from '../../application/use-cases/conversations/commands/archive-conversation.command';
import { MarkConversationReadCommand } from '../../application/use-cases/conversations/commands/mark-conversation-read.command';

import { StartConversationRequest } from '../dto/requests/start-conversation.request';
import { ArchiveConversationRequest } from '../dto/requests/archive-conversation.request';
import {
    StartConversationResponse,
    ConversationResponse,
    UserConversationsResponse,
    ArchiveConversationResponse
} from '../dto/responses/conversation.response';
import {
    ApiErrorResponse,
    ApiStandardErrors,
    ApiError,
    ApiValidationErrors,
    ApiErrorWithDetails
} from '../dto/responses/common.response';

@ApiTags('Conversations')
@ApiBearerAuth('access-token')
@Controller('conversations')
export class ConversationController {
    constructor(
        private readonly startConversationUseCase: StartConversationUseCase,
        private readonly getConversationUseCase: GetConversationUseCase,
        private readonly getUserConversationsUseCase: GetUserConversationsUseCase,
        private readonly archiveConversationUseCase: ArchiveConversationUseCase,
        private readonly markConversationReadUseCase: MarkConversationReadUseCase,
        private readonly logger: LoggerService
    ) { }

    @Post()
    @ApiOperation({
        summary: 'Start a new conversation',
        description: 'Create a new conversation between authenticated user and another user'
    })
    @ApiBody({ type: StartConversationRequest })
    @ApiResponse({
        status: 201,
        description: 'Conversation started successfully',
        type: StartConversationResponse
    })
    @ApiStandardErrors()
    @ApiValidationErrors([
        'sellerId should not be empty',
        'initialMessage should not be empty'
    ])
    @ApiError(409, 'Cannot start conversation with yourself', 'Self-conversation not allowed')
    async startConversation(
        @Body() request: StartConversationRequest,
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ): Promise<StartConversationResponse> {
        try {
            const logger = req.logger || this.logger;
            const buyerId = String(user.id);

            logger.info('Start conversation request received', {
                buyerId,
                sellerId: request.sellerId,
                hasInitialMessage: !!request.initialMessage
            });

            // Create command from request with authenticated user ID
            const command = new StartConversationCommand(
                buyerId,
                request.sellerId,
                request.initialMessage
            );

            // Execute use case
            const result = await this.startConversationUseCase.execute(command, logger);

            if (result.isFailure) {
                logger.warn('Start conversation failed', {
                    error: typeof result.error === 'string' ? new Error(result.error) : result.error,
                    buyerId,
                    sellerId: request.sellerId
                });

                if (result.error.includes('same person')) {
                    throw new HttpException(result.error, HttpStatus.CONFLICT);
                }
                throw new HttpException(result.error, HttpStatus.BAD_REQUEST);
            }

            logger.info('Conversation started successfully', {
                conversationId: result.value.conversationId,
                buyerId: result.value.buyerId,
                sellerId: result.value.sellerId,
                isExisting: result.value.isExisting
            });

            return result.value;

        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            }

            // Handle validation errors from command/query
            if (error instanceof CommandValidationError || error instanceof QueryValidationError) {
                const logger = req.logger || this.logger;
                logger.warn('Command/Query validation failed', {
                    error: error.message,
                    buyerId: String(user.id),
                    sellerId: request.sellerId
                });
                throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in start conversation endpoint', error as Error, {
                buyerId: String(user.id),
                sellerId: request.sellerId
            });

            throw new HttpException(
                'An unexpected error occurred while starting conversation',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    @Get(':conversationId')
    @ApiOperation({
        summary: 'Get conversation details',
        description: 'Retrieve conversation details with messages and negotiations (only for participants)'
    })
    @ApiParam({
        name: 'conversationId',
        description: 'ID of the conversation',
        example: 'conv_123'
    })
    @ApiResponse({
        status: 200,
        description: 'Conversation retrieved successfully',
        type: ConversationResponse
    })
    @ApiStandardErrors()
    @ApiValidationErrors([
        'Conversation ID is required'
    ])
    @ApiError(403, 'Not authorized to view this conversation')
    @ApiError(404, 'Conversation not found')
    async getConversation(
        @Param('conversationId') conversationId: string,
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ): Promise<ConversationResponse> {
        try {
            const logger = req.logger || this.logger;
            const userId = String(user.id);

            logger.info('Get conversation request received', {
                conversationId,
                userId
            });

            // Validate parameters
            if (!conversationId || conversationId.trim().length === 0) {
                throw new HttpException('Conversation ID is required', HttpStatus.BAD_REQUEST);
            }

            // Create query with authenticated user ID
            const query = new GetConversationQuery(conversationId, userId);

            // Execute use case
            const result = await this.getConversationUseCase.execute(query);

            if (result.isFailure) {
                logger.warn('Get conversation failed', {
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

            logger.info('Conversation retrieved successfully', {
                conversationId: result.value.conversationId,
                userId,
                messageCount: result.value.messageCount,
                negotiationCount: result.value.negotiationCount
            });

            // Map use case response to DTO
            const dto: ConversationResponse = {
                conversationId: result.value.conversationId,
                buyerId: result.value.buyerId,
                sellerId: result.value.sellerId,
                isArchivedByUser: result.value.isArchivedByUser,
                isArchivedByOther: result.value.isArchivedByOther,
                isArchivedByBoth: result.value.isArchivedByBoth,
                messageCount: result.value.messageCount,
                negotiationCount: result.value.negotiationCount,
                lastMessageAt: result.value.lastMessageAt,
                recentMessages: result.value.recentMessages?.map(msg => ({
                    messageId: msg.messageId,
                    conversationId: msg.conversationId,
                    senderId: msg.senderId,
                    message: msg.message,
                    type: msg.type,
                    isSystemMessage: msg.isSystemMessage,
                    negotiationId: msg.negotiationId,
                    messageCoupon: msg.messageCoupon ? {
                        couponId: msg.messageCoupon.couponId,
                        couponVersion: msg.messageCoupon.couponVersion,
                        isActionable: msg.messageCoupon.isActionable
                    } : undefined,
                    createdAt: msg.createdAt
                })) || [],
                negotiations: result.value.negotiations?.map(nego => ({
                    negotiationId: nego.negotiationId,
                    announceId: nego.announceId,
                    announceTitle: nego.announceTitle,
                    status: nego.status,
                    isActive: nego.isActive,
                    proposedPrice: nego.proposedPrice,
                    proposedPriceInFCFA: nego.proposedPriceInFCFA,
                    createdAt: nego.createdAt
                })) || [],
                createdAt: result.value.createdAt,
                updatedAt: result.value.updatedAt
            };

            return dto;

        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            }

            // Handle validation errors from command/query
            if (error instanceof CommandValidationError || error instanceof QueryValidationError) {
                const logger = req.logger || this.logger;
                logger.warn('Command/Query validation failed', {
                    error: error.message,
                    conversationId,
                    userId: String(user.id)
                });
                throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in get conversation endpoint', error as Error, {
                conversationId,
                userId: String(user.id)
            });

            throw new HttpException(
                'An unexpected error occurred while retrieving conversation',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    @Get()
    @ApiOperation({
        summary: 'Get my conversations',
        description: 'Retrieve all conversations for the authenticated user with pagination'
    })
    @ApiQuery({
        name: 'includeArchived',
        description: 'Include archived conversations',
        required: false,
        type: Boolean,
        example: false
    })
    @ApiQuery({
        name: 'limit',
        description: 'Number of conversations to return',
        required: false,
        type: Number,
        example: 20
    })
    @ApiQuery({
        name: 'offset',
        description: 'Number of conversations to skip',
        required: false,
        type: Number,
        example: 0
    })
    @ApiResponse({
        status: 200,
        description: 'User conversations retrieved successfully',
        type: UserConversationsResponse
    })
    @ApiStandardErrors()
    async getMyConversations(
        @Query('includeArchived') includeArchived: string = 'false',
        @Query('limit') limit: string = '20',
        @Query('offset') offset: string = '0',
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ): Promise<UserConversationsResponse> {
        try {
            const logger = req.logger || this.logger;
            const userId = String(user.id);

            // Parse query parameters
            const includeArchivedBool = includeArchived === 'true';
            const limitNum = Math.min(Math.max(parseInt(limit) || 20, 1), 100);
            const offsetNum = Math.max(parseInt(offset) || 0, 0);

            logger.info('Get user conversations request received', {
                userId,
                includeArchived: includeArchivedBool,
                limit: limitNum,
                offset: offsetNum
            });

            // Create query with authenticated user ID
            const query = new GetUserConversationsQuery(
                userId,
                includeArchivedBool,
                limitNum,
                offsetNum
            );

            // Execute use case
            const result = await this.getUserConversationsUseCase.execute(query);

            if (result.isFailure) {
                logger.warn('Get user conversations failed', {
                    error: typeof result.error === 'string' ? new Error(result.error) : result.error,
                    userId
                });
                throw new HttpException(result.error, HttpStatus.BAD_REQUEST);
            }

            logger.info('User conversations retrieved successfully', {
                userId,
                conversationCount: result.value.conversations.length,
                totalCount: result.value.totalCount
            });

            // Map use case response to DTO
            const dto: UserConversationsResponse = {
                conversations: result.value.conversations.map(conv => ({
                    conversationId: conv.conversationId,
                    buyerId: conv.buyerId, // ✅ Utiliser le vrai buyerId de la conversation
                    sellerId: conv.sellerId, // ✅ Utiliser le vrai sellerId de la conversation
                    otherParticipantId: conv.otherParticipantId,
                    isArchivedByUser: conv.isArchivedByUser,
                    isArchivedByBoth: conv.isArchivedByBoth,
                    lastMessage: conv.lastMessage?.content,
                    lastMessageAt: conv.lastMessage?.createdAt,
                    unreadCount: conv.unreadCount,
                    activeNegotiationsCount: conv.negotiationCount,
                    createdAt: conv.createdAt,
                    updatedAt: conv.lastActivityAt
                })),
                totalCount: result.value.totalCount,
                limit: limitNum,
                offset: offsetNum,
                includeArchived: includeArchivedBool
            };

            return dto;

        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            }

            // Handle validation errors from command/query
            if (error instanceof CommandValidationError || error instanceof QueryValidationError) {
                const logger = req.logger || this.logger;
                logger.warn('Command/Query validation failed', {
                    error: error.message,
                    userId: String(user.id)
                });
                throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in get user conversations endpoint', error as Error, {
                userId: String(user.id)
            });

            throw new HttpException(
                'An unexpected error occurred while retrieving user conversations',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    @Put(':conversationId/read')
    @ApiOperation({
        summary: 'Mark conversation as read',
        description: 'Update the authenticated participant read cursor for a conversation'
    })
    @ApiParam({
        name: 'conversationId',
        description: 'ID of the conversation to mark as read',
        example: 'conv_123'
    })
    @ApiResponse({
        status: 200,
        description: 'Conversation marked as read'
    })
    @ApiStandardErrors()
    @ApiError(403, 'Not authorized to mark this conversation as read')
    @ApiError(404, 'Conversation not found')
    async markConversationAsRead(
        @Param('conversationId') conversationId: string,
        @Body() body: { readAt?: string } | undefined,
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ): Promise<{ conversationId: string; readAt: Date; unreadCount: number; message: string }> {
        try {
            const logger = req.logger || this.logger;
            const userId = String(user.id);

            if (!conversationId || conversationId.trim().length === 0) {
                throw new HttpException('Conversation ID is required', HttpStatus.BAD_REQUEST);
            }

            const readAt = body?.readAt ? new Date(body.readAt) : new Date();
            if (Number.isNaN(readAt.getTime())) {
                throw new HttpException('readAt must be a valid ISO date', HttpStatus.BAD_REQUEST);
            }

            const command = new MarkConversationReadCommand(conversationId, userId, readAt);
            const result = await this.markConversationReadUseCase.execute(command);

            if (result.isFailure) {
                logger.warn('Mark conversation as read failed', {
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

            return result.value;
        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            }

            if (error instanceof CommandValidationError || error instanceof QueryValidationError) {
                throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in mark conversation as read endpoint', error as Error, {
                conversationId,
                userId: String(user.id)
            });

            throw new HttpException(
                'An unexpected error occurred while marking conversation as read',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    @Put(':conversationId/archive')
    @ApiOperation({
        summary: 'Archive conversation',
        description: 'Archive conversation for the authenticated user'
    })
    @ApiParam({
        name: 'conversationId',
        description: 'ID of the conversation to archive',
        example: 'conv_123'
    })
    @ApiResponse({
        status: 200,
        description: 'Conversation archived successfully',
        type: ArchiveConversationResponse
    })
    @ApiStandardErrors()
    @ApiValidationErrors([
        'Conversation ID is required'
    ])
    @ApiError(403, 'Not authorized to archive this conversation')
    @ApiError(404, 'Conversation not found')
    async archiveConversation(
        @Param('conversationId') conversationId: string,
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ): Promise<ArchiveConversationResponse> {
        try {
            const logger = req.logger || this.logger;
            const userId = String(user.id);

            logger.info('Archive conversation request received', {
                conversationId,
                userId
            });

            // Validate parameters
            if (!conversationId || conversationId.trim().length === 0) {
                throw new HttpException('Conversation ID is required', HttpStatus.BAD_REQUEST);
            }

            // Create command with authenticated user ID
            const command = new ArchiveConversationCommand(conversationId, userId);

            // Execute use case
            const result = await this.archiveConversationUseCase.execute(command, logger);

            if (result.isFailure) {
                logger.warn('Archive conversation failed', {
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

            logger.info('Conversation archived successfully', {
                conversationId: result.value.conversationId,
                userId,
                isArchivedByBoth: result.value.isArchivedByBoth
            });

            return result.value;

        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            }

            // Handle validation errors from command/query
            if (error instanceof CommandValidationError || error instanceof QueryValidationError) {
                const logger = req.logger || this.logger;
                logger.warn('Command/Query validation failed', {
                    error: error.message,
                    conversationId,
                    userId: String(user.id)
                });
                throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in archive conversation endpoint', error as Error, {
                conversationId,
                userId: String(user.id)
            });

            throw new HttpException(
                'An unexpected error occurred while archiving conversation',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }
}
