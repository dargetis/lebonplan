import { pgEnum, pgTable, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';

export const kycActorTypeEnum = pgEnum('kyc_actor_type', [
  'TRANSPORTER',
  'RELAY_POINT',
  'AGENCY',
]);

export const kycDocumentStatusEnum = pgEnum('kyc_document_status', [
  'pending',
  'approved',
  'rejected',
]);

export const kycDocumentTypeEnum = pgEnum('kyc_document_type', [
  'IDENTITY_FRONT',
  'IDENTITY_BACK',
  'SELFIE',
  'DRIVING_LICENSE',
  'VEHICLE_PHOTO',
  'SHOP_FRONT_PHOTO',
  'SHOP_INTERIOR_PHOTO',
  'SIGNED_CONTRACT',
]);

export const kycDocuments = pgTable('kyc_documents', {
  id: uuid('id').primaryKey().defaultRandom(),
  actorType: kycActorTypeEnum('actor_type').notNull(),
  actorId: uuid('actor_id').notNull(),
  documentType: kycDocumentTypeEnum('document_type').notNull(),
  storageRef: text('storage_ref').notNull(),
  originalFilename: varchar('original_filename', { length: 255 }).notNull(),
  mimeType: varchar('mime_type', { length: 255 }).notNull(),
  status: kycDocumentStatusEnum('status').notNull().default('pending'),
  rejectionReason: text('rejection_reason'),
  reviewedBy: varchar('reviewed_by', { length: 255 }),
  reviewedAt: timestamp('reviewed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type KycDocument = typeof kycDocuments.$inferSelect;
export type NewKycDocument = typeof kycDocuments.$inferInsert;
