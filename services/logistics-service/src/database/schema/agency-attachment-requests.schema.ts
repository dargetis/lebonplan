import { pgEnum, pgTable, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';

export const agencyAttachmentRequestActorTypeEnum = pgEnum('agency_attachment_request_actor_type', [
  'TRANSPORTER',
  'RELAY_POINT',
]);

export const agencyAttachmentRequestStatusEnum = pgEnum('agency_attachment_request_status', [
  'pending',
  'approved',
  'rejected',
  'cancelled',
]);

export const agencyAttachmentRequests = pgTable('agency_attachment_requests', {
  id: uuid('id').primaryKey().defaultRandom(),
  agencyId: uuid('agency_id').notNull(),
  actorType: agencyAttachmentRequestActorTypeEnum('actor_type').notNull(),
  actorId: uuid('actor_id').notNull(),
  requesterUserId: varchar('requester_user_id', { length: 255 }).notNull(),
  submittedCode: varchar('submitted_code', { length: 32 }).notNull(),
  status: agencyAttachmentRequestStatusEnum('status').notNull().default('pending'),
  rejectionReason: text('rejection_reason'),
  reviewedByUserId: varchar('reviewed_by_user_id', { length: 255 }),
  reviewedAt: timestamp('reviewed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type AgencyAttachmentRequest = typeof agencyAttachmentRequests.$inferSelect;
export type NewAgencyAttachmentRequest = typeof agencyAttachmentRequests.$inferInsert;
