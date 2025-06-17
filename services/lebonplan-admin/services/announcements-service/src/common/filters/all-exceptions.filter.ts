import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const status: number =
      exception instanceof HttpException ? exception.getStatus() : 500;

    const responseMessage =
      exception instanceof HttpException
        ? exception.getResponse()
        : { message: 'Erreur interne du serveur' };

    const message =
      typeof responseMessage === 'string'
        ? responseMessage
        : (responseMessage as { message?: string }).message ||
          'Erreur interne du serveur';

    response.status(status).json({
      statusCode: status,
      message,
      date: new Date().toISOString(),
    });
  }
}
