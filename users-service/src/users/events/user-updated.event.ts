export interface UserUpdatedEvent {
  userId: number;
  username: string;
  email: string;
  profilePicture?: string;
  rate: number;
  rateCount: number;
  occurredAt: string;
}
