export const OWNER_TYPES = [
  'SYSTEM',
  'USER',
  'TRANSPORTER',
  'AGENCY',
  'RELAY_POINT',
] as const;

export type OwnerType = (typeof OWNER_TYPES)[number];

export enum OwnerTypeEnum {
  SYSTEM = 'SYSTEM',
  USER = 'USER',
  TRANSPORTER = 'TRANSPORTER',
  AGENCY = 'AGENCY',
  RELAY_POINT = 'RELAY_POINT',
}
