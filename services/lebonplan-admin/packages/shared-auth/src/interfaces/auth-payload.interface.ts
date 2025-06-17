export interface AuthPayload {
  id: number;
  username: string;
  email: string;
  roles: string[];
  purpose: 'auth';
}
