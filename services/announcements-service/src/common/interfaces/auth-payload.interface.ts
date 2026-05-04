import { AuthPayload as BaseAuthPayload } from '@lebonplan/shared-auth';

export interface AuthPayload extends BaseAuthPayload {
  rate?: number;
  rateCount?: number;
  profilePicture?: string | null;
}
