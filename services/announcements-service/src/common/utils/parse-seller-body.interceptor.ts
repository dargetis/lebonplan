import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  BadRequestException,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { Request } from 'express';

/**
 * Parse le champ `seller` du body (FormData) quand c'est une chaîne JSON.
 * Nécessaire car en multipart/form-data le champ est envoyé en string et doit être
 * désérialisé avant la validation du DTO pour que id, username, email soient bien présents.
 */
@Injectable()
export class ParseSellerBodyInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();
    const body = req.body as Record<string, unknown>;
    if (body?.seller != null && typeof body.seller === 'string') {
      try {
        body.seller = JSON.parse(body.seller) as unknown;
      } catch {
        throw new BadRequestException(
          "Le champ 'seller' doit être un JSON valide (objet avec id, username, email).",
        );
      }
    }
    return next.handle();
  }
}
