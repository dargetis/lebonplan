import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const status =
      exception instanceof HttpException ? exception.getStatus() : 500;

    // Log complet
    this.logger.error(
      '[EXCEPTION FILTER]',
      exception instanceof Error ? exception.stack : JSON.stringify(exception),
    );

    // Extraction du message
    let message: string | string[] = 'Erreur interne du serveur';

    if (exception instanceof HttpException) {
      const res = exception.getResponse();
      if (typeof res === 'string') {
        message = res;
      } else if (typeof res === 'object' && res !== null) {
        const resObj = res as { message?: string | string[] };
        message = resObj.message ?? message;
      }
    }

    response.status(status).json({
      statusCode: status,
      message,
      date: new Date().toISOString(),
    });
  }
}
