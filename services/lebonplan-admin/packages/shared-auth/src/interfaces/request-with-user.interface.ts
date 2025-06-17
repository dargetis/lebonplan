import { Request } from 'express';
import { AuthPayload } from './auth-payload.interface';

export interface RequestWithUser extends Request {
  user: AuthPayload;
}
