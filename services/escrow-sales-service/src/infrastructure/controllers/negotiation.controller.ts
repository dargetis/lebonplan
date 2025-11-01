import {
    Controller,
    Post,
    Get,
    Body,
    Param,
    HttpStatus,
    HttpException,
    Req
} from '@nestjs/common';
import {
    ApiTags,
    ApiOperation,
    ApiResponse,
    ApiParam,
    ApiBody,
    ApiBearerAuth
} from '@nestjs/swagger';
import { LoggerService } from '@lebonplan/shared-logging';
import { CurrentUser, AuthPayload, Roles } from '@lebonplan/shared-auth';
import { CommandValidationError, QueryValidationError } from '../../domain/errors/domain.error';

import { StartNegotiationUseCase } from '../../application/use-cases/negotiations/commands/start-negotiation.usecase';
import { GetNegotiationUseCase } from '../../application/use-cases/negotiations/queries/get-negotiation.usecase';
import { GetUserNegotiationsUseCase } from '../../application/use-cases/negotiations/queries/get-user-negotiations.usecase';
import { GetNegotiationStatusUseCase } from '../../application/use-cases/negotiations/queries/get-negotiation-status.usecase';
import { StartNegotiationCommand } from '../../application/use-cases/negotiations/commands/start-negotiation.command';
import { GetNegotiationQuery } from '../../application/use-cases/negotiations/queries/get-negotiation.query';
import { GetUserNegotiationsQuery } from '../../application/use-cases/negotiations/queries/get-user-negotiations.query';
import { GetNegotiationStatusQuery } from '../../application/use-cases/negotiations/queries/get-negotiation-status.query';

import { StartNegotiationRequest } from '../dto/requests/start-negotiation.request';
import {
    StartNegotiationResponse,
    NegotiationResponse
} from '../dto/responses/negotiation.response';
import {
    UserNegotiationResponse,
    NegotiationStatusResponse
} from '../dto/responses/user-negotiations.response';
import {
    ApiStandardErrors,
    ApiError,
    ApiValidationErrors,
    ApiErrorWithDetails
} from '../dto/responses/common.response';

@ApiTags('Negotiations')
@ApiBearerAuth('access-token')
@Controller('negotiations')
export class NegotiationController {
    constructor(
        private readonly startNegotiationUseCase: StartNegotiationUseCase,
        private readonly getNegotiationUseCase: GetNegotiationUseCase,
        private readonly getUserNegotiationsUseCase: GetUserNegotiationsUseCase,
        private readonly getNegotiationStatusUseCase: GetNegotiationStatusUseCase,
        private readonly logger: LoggerService
    ) { }

    @Post()
    @ApiOperation({
        summary: 'Start a new negotiation',
        description: 'Create a new price negotiation between authenticated buyer and seller for an announce'
    })
    @ApiBody({ type: StartNegotiationRequest })
    @ApiResponse({
        status: 201,
        description: 'Negotiation started successfully',
        type: StartNegotiationResponse
    })
    @ApiStandardErrors()
    @ApiValidationErrors([
        'announceId should not be empty',
        'proposedPrice must be a positive number'
    ])
    @ApiError(404, 'Announce not found or not available')
    @ApiError(409, 'Active negotiation already exists', 'Business rule violation')
    async startNegotiation(
        @Body() request: StartNegotiationRequest,
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ): Promise<StartNegotiationResponse> {
        try {
            const logger = req.logger || this.logger;
            const buyerId = String(user.id);

            logger.info('Start negotiation request received', {
                buyerId,
                announceId: request.announceId,
                proposedPrice: request.proposedPrice,
                proposedPriceInFCFA: request.proposedPrice / 100
            });

            // Create command from request with authenticated user ID
            const command = new StartNegotiationCommand(
                buyerId,
                request.announceId,
                request.proposedPrice
            );

            // Execute use case
            const result = await this.startNegotiationUseCase.execute(command, logger);

            if (result.isFailure) {
                logger.warn('Start negotiation failed', {
                    error: typeof result.error === 'string' ? new Error(result.error) : result.error,
                    buyerId,
                    announceId: request.announceId
                });

                // Map business errors to appropriate HTTP status
                if (result.error.includes('not found')) {
                    throw new HttpException(result.error, HttpStatus.NOT_FOUND);
                }
                if (result.error.includes('already exists') || result.error.includes('cannot')) {
                    throw new HttpException(result.error, HttpStatus.CONFLICT);
                }
                throw new HttpException(result.error, HttpStatus.BAD_REQUEST);
            }

            logger.info('Negotiation started successfully', {
                negotiationId: result.value.negotiationId,
                buyerId: result.value.buyerId,
                sellerId: result.value.sellerId,
                status: result.value.status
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
                    announceId: request.announceId
                });
                throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in start negotiation endpoint', error as Error, {
                buyerId: String(user.id),
                announceId: request.announceId
            });

            throw new HttpException(
                'An unexpected error occurred while starting negotiation',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    @Get(':negotiationId')
    @ApiOperation({
        summary: 'Get negotiation details',
        description: 'Retrieve negotiation details for a specific negotiation (only for participants)'
    })
    @ApiParam({
        name: 'negotiationId',
        description: 'ID of the negotiation',
        example: 'nego_123'
    })
    @ApiResponse({
        status: 200,
        description: 'Negotiation retrieved successfully',
        type: NegotiationResponse
    })
    @ApiStandardErrors()
    @ApiError(400, 'Negotiation ID is required', 'Invalid parameters')
    @ApiError(403, 'Not authorized to view this negotiation')
    @ApiError(404, 'Negotiation not found')
    async getNegotiation(
        @Param('negotiationId') negotiationId: string,
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ): Promise<NegotiationResponse> {
        try {
            const logger = req.logger || this.logger;
            const userId = String(user.id);

            logger.info('Get negotiation request received', {
                negotiationId,
                userId
            });

            // Validate parameters
            if (!negotiationId || negotiationId.trim().length === 0) {
                throw new HttpException('Negotiation ID is required', HttpStatus.BAD_REQUEST);
            }

            // Create query with authenticated user ID
            const query = new GetNegotiationQuery(negotiationId, userId);

            // Execute use case
            const result = await this.getNegotiationUseCase.execute(query);

            if (result.isFailure) {
                logger.warn('Get negotiation failed', {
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

            logger.info('Negotiation retrieved successfully', {
                negotiationId: result.value.negotiationId,
                userId,
                status: result.value.status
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
                    negotiationId,
                    userId: String(user.id)
                });
                throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in get negotiation endpoint', error as Error, {
                negotiationId,
                userId: String(user.id)
            });

            throw new HttpException(
                'An unexpected error occurred while retrieving negotiation',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    @Get('my/all')
    @ApiOperation({
        summary: 'Get my negotiations',
        description: 'Retrieve all negotiations for the authenticated user (as buyer or seller)'
    })
    @ApiResponse({
        status: 200,
        description: 'User negotiations retrieved successfully',
        type: [UserNegotiationResponse]
    })
    @ApiStandardErrors()
    async getMyNegotiations(
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ): Promise<UserNegotiationResponse[]> {
        try {
            const logger = req.logger || this.logger;
            const userId = String(user.id);

            logger.info('Get user negotiations request received', { userId });

            // Create query with authenticated user ID
            const query = new GetUserNegotiationsQuery(userId);

            // Execute use case
            const result = await this.getUserNegotiationsUseCase.execute(query);

            if (result.isFailure) {
                logger.warn('Get user negotiations failed', {
                    error: typeof result.error === 'string' ? new Error(result.error) : result.error,
                    userId
                });
                throw new HttpException(result.error, HttpStatus.BAD_REQUEST);
            }

            logger.info('User negotiations retrieved successfully', {
                userId,
                negotiationCount: result.value.length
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
                    userId: String(user.id)
                });
                throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in get user negotiations endpoint', error as Error, {
                userId: String(user.id)
            });

            throw new HttpException(
                'An unexpected error occurred while retrieving user negotiations',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    @Get('announce/:announceId/status')
    @ApiOperation({
        summary: 'Check my negotiation status for announce',
        description: 'Check if authenticated user has active negotiation for specific announce'
    })
    @ApiParam({
        name: 'announceId',
        description: 'ID of the announce',
        example: 'announce_456'
    })
    @ApiResponse({
        status: 200,
        description: 'Negotiation status retrieved successfully',
        type: NegotiationStatusResponse
    })
    @ApiStandardErrors()
    @ApiError(400, 'Announce ID is required', 'Invalid parameters')
    async getMyNegotiationStatus(
        @Param('announceId') announceId: string,
        @CurrentUser() user: AuthPayload,
        @Req() req: any
    ): Promise<NegotiationStatusResponse> {
        try {
            const logger = req.logger || this.logger;
            const buyerId = String(user.id);

            logger.info('Get negotiation status request received', {
                announceId,
                buyerId
            });

            // Validate parameters
            if (!announceId || announceId.trim().length === 0) {
                throw new HttpException('Announce ID is required', HttpStatus.BAD_REQUEST);
            }

            // Create query with authenticated user ID
            const query = new GetNegotiationStatusQuery(announceId, buyerId);

            // Execute use case
            const result = await this.getNegotiationStatusUseCase.execute(query);

            if (result.isFailure) {
                logger.warn('Get negotiation status failed', {
                    error: typeof result.error === 'string' ? new Error(result.error) : result.error,
                    announceId,
                    buyerId
                });
                throw new HttpException(result.error, HttpStatus.BAD_REQUEST);
            }

            logger.info('Negotiation status retrieved successfully', {
                announceId,
                buyerId,
                hasActiveNegotiation: result.value.hasActiveNegotiation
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
                    announceId,
                    buyerId: String(user.id)
                });
                throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
            }

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in get negotiation status endpoint', error as Error, {
                announceId,
                buyerId: String(user.id)
            });

            throw new HttpException(
                'An unexpected error occurred while checking negotiation status',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }
}