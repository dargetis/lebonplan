export interface AuthPayload {
  id: number;
  username: string;
  email: string;
  rate: number;
  rateCount: number;
  profilePicture: string;
  roles: string[];
  purpose: 'auth';
}
