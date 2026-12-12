import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const grievances = pgTable('grievances', {
  id: serial('id').primaryKey(),
  trackingId: text('tracking_id').notNull().unique(),
  userId: integer('user_id').references(() => users.id),
  title: text('title').notNull(),
  description: text('description').notNull(),
  language: text('language').notNull().default('en'),
  wardZone: text('ward_zone').notNull(),
  citizenName: text('citizen_name').notNull(),
  citizenContact: text('citizen_contact'),
  isAssisted: boolean('is_assisted').notNull().default(false),
  assistantName: text('assistant_name'),
  assistantId: text('assistant_id'),
  consentMethod: text('consent_method').notNull().default('self'),
  consentTimestamp: timestamp('consent_timestamp').defaultNow().notNull(),
  aiDepartmentId: text('ai_department_id').notNull(),
  aiConfidence: integer('ai_confidence').notNull(),
  aiReason: text('ai_reason').notNull(),
  assignedDepartmentId: text('assigned_department_id').notNull(),
  humanTriageRequired: boolean('human_triage_required').notNull().default(false),
  status: text('status').notNull().default('Received'),
  resolutionNote: text('resolution_note'),
  resolvedByOfficer: text('resolved_by_officer'),
  resolvedAt: timestamp('resolved_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const citizenMessages = pgTable('citizen_messages', {
  id: serial('id').primaryKey(),
  grievanceId: integer('grievance_id')
    .references(() => grievances.id, { onDelete: 'cascade' })
    .notNull(),
  trackingId: text('tracking_id').notNull(),
  body: text('body').notNull(),
  approvedByOfficer: text('approved_by_officer').notNull(),
  approvedAt: timestamp('approved_at').defaultNow().notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  grievanceId: integer('grievance_id').references(() => grievances.id, {
    onDelete: 'cascade',
  }),
  trackingId: text('tracking_id'),
  actorType: text('actor_type').notNull(),
  actorName: text('actor_name').notNull(),
  action: text('action').notNull(),
  details: text('details').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  grievances: many(grievances),
}));

export const grievancesRelations = relations(grievances, ({ one, many }) => ({
  author: one(users, {
    fields: [grievances.userId],
    references: [users.id],
  }),
  messages: many(citizenMessages),
  auditEntries: many(auditLogs),
}));

export const citizenMessagesRelations = relations(
  citizenMessages,
  ({ one }) => ({
    grievance: one(grievances, {
      fields: [citizenMessages.grievanceId],
      references: [grievances.id],
    }),
  }),
);

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  grievance: one(grievances, {
    fields: [auditLogs.grievanceId],
    references: [grievances.id],
  }),
}));
