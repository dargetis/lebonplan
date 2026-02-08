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
    const isProd = process.env.NODE_ENV === 'production';
    const status =
      exception instanceof HttpException ? exception.getStatus() : 500;

    this.logger.error(
      '[EXCEPTION FILTER]',
      exception instanceof Error ? exception.stack : JSON.stringify(exception),
    );

    let message: string | string[] = 'Erreur interne du serveur';

    if (exception instanceof HttpException) {
      const res = exception.getResponse();
      if (typeof res === 'string') {
        message = res;
      } else if (typeof res === 'object' && res !== null) {
        const resObj = res as { message?: string | string[] };
        message = resObj.message ?? message;
      }
    } else if (exception instanceof Error) {
      // Ne pas masquer la cause réelle : renvoyer le message (et stack en dev)
      message = exception.message || message;
    }

    const body: Record<string, unknown> = {
      statusCode: status,
      message,
      date: new Date().toISOString(),
    };

    if (!isProd && exception instanceof Error && exception.stack) {
      body.error = exception.stack;
    }

    response.status(status).json(body);
  }
}
