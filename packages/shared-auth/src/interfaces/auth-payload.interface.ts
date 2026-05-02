export interface AuthPayload {
  sub?: string;
  id: number;
  username?: string | null;
  email: string;
  roles: string[];
  purpose: 'auth';
}
