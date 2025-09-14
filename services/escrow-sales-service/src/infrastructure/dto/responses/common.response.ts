import { ApiProperty, ApiResponse } from '@nestjs/swagger';

// ============================================
// LEGACY: Keep for backward compatibility if needed
// ============================================
export class ApiErrorResponse {
    @ApiProperty({
        description: 'HTTP status code',
        example: 400
    })
    statusCode: number;

    @ApiProperty({
        description: 'Error message',
        example: 'Announce not found'
    })
    message: string;

    @ApiProperty({
        description: 'Error details',
        example: 'ANNOUNCE_NOT_FOUND'
    })
    error: string;

    @ApiProperty({
        description: 'Request timestamp',
        example: '2025-01-01T10:00:00.000Z'
    })
    timestamp: string;

    @ApiProperty({
        description: 'Request path',
        example: '/carts/add'
    })
    path: string;
}

export class ApiSuccessResponse {
    @ApiProperty({
        description: 'Success message',
        example: 'Operation completed successfully'
    })
    message: string;

    @ApiProperty({
        description: 'Response timestamp',
        example: '2025-01-01T10:00:00.000Z'
    })
    timestamp: string;
}

// ============================================
// NEW FLEXIBLE ERROR DECORATORS - JSON SCHEMA APPROACH
// ============================================

/**
 * Simple error response with custom message
 * @param status HTTP status code
 * @param message Custom error message
 * @param description Optional description for Swagger docs
 */
export function ApiError(status: number, message: string, description?: string) {
    return ApiResponse({
        status,
        description: description || message,
        content: {
            'application/json': {
                schema: {
                    type: 'object',
                    properties: {
                        message: { type: 'string', example: message },
                        error: { type: 'string', example: getErrorName(status) },
                        statusCode: { type: 'number', example: status }
                    },
                    example: {
                        message: message,
                        error: getErrorName(status),
                        statusCode: status
                    }
                }
            }
        }
    });
}

/**
 * Validation errors with custom messages array
 * @param messages Array of validation error examples
 * @param description Optional description for Swagger docs
 */
export function ApiValidationErrors(messages: string[], description = 'Validation failed') {
    return ApiResponse({
        status: 400,
        description,
        content: {
            'application/json': {
                schema: {
                    type: 'object',
                    properties: {
                        message: { 
                            type: 'array', 
                            items: { type: 'string' },
                            example: messages 
                        },
                        error: { type: 'string', example: 'Bad Request' },
                        statusCode: { type: 'number', example: 400 }
                    },
                    example: {
                        message: messages,
                        error: 'Bad Request',
                        statusCode: 400
                    }
                }
            }
        }
    });
}

/**
 * Error with additional details/context
 * @param status HTTP status code
 * @param message Custom error message
 * @param details Example details object
 * @param description Optional description for Swagger docs
 */
export function ApiErrorWithDetails(status: number, message: string, details: any, description?: string) {
    return ApiResponse({
        status,
        description: description || message,
        content: {
            'application/json': {
                schema: {
                    type: 'object',
                    properties: {
                        message: { type: 'string', example: message },
                        error: { type: 'string', example: getErrorName(status) },
                        statusCode: { type: 'number', example: status },
                        details: { type: 'object', example: details }
                    },
                    example: {
                        message: message,
                        error: getErrorName(status),
                        statusCode: status,
                        details: details
                    }
                }
            }
        }
    });
}

/**
 * Standard errors: 401 (Unauthorized) and 500 (Internal Server Error)
 */
export function ApiStandardErrors() {
    return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
        ApiResponse({
            status: 401,
            description: 'Authentication required',
            content: {
                'application/json': {
                    schema: {
                        type: 'object',
                        properties: {
                            message: { type: 'string', example: 'Token invalide ou expiré' },
                            error: { type: 'string', example: 'Unauthorized' },
                            statusCode: { type: 'number', example: 401 }
                        },
                        example: {
                            message: 'Token invalide ou expiré',
                            error: 'Unauthorized',
                            statusCode: 401
                        }
                    }
                }
            }
        })(target, propertyKey, descriptor);

        ApiResponse({
            status: 500,
            description: 'Internal server error',
            content: {
                'application/json': {
                    schema: {
                        type: 'object',
                        properties: {
                            message: { type: 'string', example: 'An unexpected error occurred' },
                            error: { type: 'string', example: 'Internal Server Error' },
                            statusCode: { type: 'number', example: 500 }
                        },
                        example: {
                            message: 'An unexpected error occurred',
                            error: 'Internal Server Error',
                            statusCode: 500
                        }
                    }
                }
            }
        })(target, propertyKey, descriptor);
    };
}

function getErrorName(status: number): string {
    switch (status) {
        case 400: return 'Bad Request';
        case 401: return 'Unauthorized';
        case 403: return 'Forbidden';
        case 404: return 'Not Found';
        case 409: return 'Conflict';
        case 422: return 'Unprocessable Entity';
        case 500: return 'Internal Server Error';
        default: return 'Error';
    }
}