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
    ApiBody
} from '@nestjs/swagger';
import { LoggerService } from '@lebonplan/shared-logging';

import { StartNegotiationUseCase } from '../../application/use-cases/commands/start-negotiation.usecase';
import { GetNegotiationUseCase } from '../../application/use-cases/queries/get-negotiation.usecase';
import { StartNegotiationCommand } from '../../application/use-cases/commands/start-negotiation.command';
import { GetNegotiationQuery } from '../../application/use-cases/queries/get-negotiation.query';

import { StartNegotiationRequest } from '../dto/requests/start-negotiation.request';
import {
    StartNegotiationResponse,
    NegotiationResponse
} from '../dto/responses/negotiation.response';
import { ApiErrorResponse } from '../dto/responses/common.response';

@ApiTags('Negotiations')
@Controller('api/v1/negotiations')
export class NegotiationController {
    constructor(
        private readonly startNegotiationUseCase: StartNegotiationUseCase,
        private readonly getNegotiationUseCase: GetNegotiationUseCase,
        private readonly logger: LoggerService
    ) { }

    @Post()
    @ApiOperation({
        summary: 'Start a new negotiation',
        description: 'Create a new price negotiation between buyer and seller for an announce'
    })
    @ApiBody({ type: StartNegotiationRequest })
    @ApiResponse({
        status: 201,
        description: 'Negotiation started successfully',
        type: StartNegotiationResponse
    })
    @ApiResponse({
        status: 400,
        description: 'Bad request - validation errors',
        type: ApiErrorResponse
    })
    @ApiResponse({
        status: 404,
        description: 'Announce not found or not available',
        type: ApiErrorResponse
    })
    @ApiResponse({
        status: 409,
        description: 'Active negotiation already exists or business rule violation',
        type: ApiErrorResponse
    })
    async startNegotiation(
        @Body() request: StartNegotiationRequest,
        @Req() req: any
    ): Promise<StartNegotiationResponse> {
        try {
            const logger = req.logger || this.logger;

            logger.info('Start negotiation request received', {
                buyerId: request.buyerId,
                announceId: request.announceId,
                proposedPrice: request.proposedPrice,
                proposedPriceInFCFA: request.proposedPrice / 100
            });

            // Create command from request
            const command = new StartNegotiationCommand(
                request.buyerId,
                request.announceId,
                request.proposedPrice
            );

            // Execute use case
            const result = await this.startNegotiationUseCase.execute(command, logger);

            if (result.isFailure) {
                logger.warn('Start negotiation failed', {
                    error: typeof result.error === 'string' ? new Error(result.error) : result.error,
                    buyerId: request.buyerId,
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

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in start negotiation endpoint', error as Error, {
                buyerId: request.buyerId,
                announceId: request.announceId
            });

            throw new HttpException(
                'An unexpected error occurred while starting negotiation',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    @Get(':negotiationId/user/:userId')
    @ApiOperation({
        summary: 'Get negotiation details',
        description: 'Retrieve negotiation details for a specific negotiation'
    })
    @ApiParam({
        name: 'negotiationId',
        description: 'ID of the negotiation',
        example: 'nego_123'
    })
    @ApiParam({
        name: 'userId',
        description: 'ID of the requesting user (must be participant)',
        example: 'user_456'
    })
    @ApiResponse({
        status: 200,
        description: 'Negotiation retrieved successfully',
        type: NegotiationResponse
    })
    @ApiResponse({
        status: 400,
        description: 'Invalid parameters',
        type: ApiErrorResponse
    })
    @ApiResponse({
        status: 403,
        description: 'User not authorized to view this negotiation',
        type: ApiErrorResponse
    })
    @ApiResponse({
        status: 404,
        description: 'Negotiation not found',
        type: ApiErrorResponse
    })
    async getNegotiation(
        @Param('negotiationId') negotiationId: string,
        @Param('userId') userId: string,
        @Req() req: any
    ): Promise<NegotiationResponse> {
        try {
            const logger = req.logger || this.logger;

            logger.info('Get negotiation request received', {
                negotiationId,
                userId
            });

            // Validate parameters
            if (!negotiationId || negotiationId.trim().length === 0) {
                throw new HttpException('Negotiation ID is required', HttpStatus.BAD_REQUEST);
            }

            if (!userId || userId.trim().length === 0) {
                throw new HttpException('User ID is required', HttpStatus.BAD_REQUEST);
            }

            // Create query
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

            const logger = req.logger || this.logger;
            logger.error('Unexpected error in get negotiation endpoint', error as Error, {
                negotiationId,
                userId
            });

            throw new HttpException(
                'An unexpected error occurred while retrieving negotiation',
                HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }
}