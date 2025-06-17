export interface AuthPayload {
  id: number;
  email: string;
  roles: string[];
  purpose: 'auth';
}
