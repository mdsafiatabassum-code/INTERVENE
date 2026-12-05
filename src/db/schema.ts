import { relations } from 'drizzle-orm';
import { boolean, integer, jsonb, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';
import type { ScamAnalysisResult } from '../types.ts';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default(''),
  saveTranscriptText: boolean('save_transcript_text').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const scamAnalyses = pgTable('scam_analyses', {
  id: serial('id').primaryKey(),
  externalId: text('external_id').notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  sourceType: text('source_type').notNull(),
  riskLevel: text('risk_level').notNull(),
  riskScore: integer('risk_score').notNull(),
  scamCategory: text('scam_category').notNull(),
  summary: text('summary').notNull(),
  transcriptSnippet: text('transcript_snippet').notNull(),
  fullTranscript: text('full_transcript').notNull(),
  analysisJson: jsonb('analysis_json').$type<ScamAnalysisResult>().notNull(),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const trustedContacts = pgTable('trusted_contacts', {
  id: serial('id').primaryKey(),
  externalId: text('external_id').notNull(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  relationship: text('relationship').notNull(),
  preferredChannel: text('preferred_channel').notNull(),
  note: text('note').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const verificationChecks = pgTable('verification_checks', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  query: text('query').notNull(),
  answer: text('answer').notNull(),
  sourcesJson: jsonb('sources_json').$type<{ title: string; uri: string }[]>().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  scamAnalyses: many(scamAnalyses),
  trustedContacts: many(trustedContacts),
  verificationChecks: many(verificationChecks),
}));

export const scamAnalysesRelations = relations(scamAnalyses, ({ one }) => ({
  user: one(users, {
    fields: [scamAnalyses.userId],
    references: [users.id],
  }),
}));

export const trustedContactsRelations = relations(trustedContacts, ({ one }) => ({
  user: one(users, {
    fields: [trustedContacts.userId],
    references: [users.id],
  }),
}));

export const verificationChecksRelations = relations(verificationChecks, ({ one }) => ({
  user: one(users, {
    fields: [verificationChecks.userId],
    references: [users.id],
  }),
}));
