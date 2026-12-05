import { and, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { scamAnalyses, trustedContacts, users, verificationChecks } from './schema.ts';
import type { SavedIncident, ScamAnalysisResult } from '../types.ts';

export async function getOrCreateUser(uid: string, email: string, displayName = '') {
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email: email || `${uid}@firebase.local`,
        displayName,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: email || `${uid}@firebase.local`,
          displayName,
          updatedAt: new Date(),
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database query failed in getOrCreateUser:', error);
    throw new Error('Unable to synchronize user profile.', { cause: error });
  }
}

export async function updateUserPrivacyPref(uid: string, saveTranscriptText: boolean) {
  try {
    const [updated] = await db
      .update(users)
      .set({ saveTranscriptText, updatedAt: new Date() })
      .where(eq(users.uid, uid))
      .returning();
    return updated ?? null;
  } catch (error) {
    console.error('Database query failed in updateUserPrivacyPref:', error);
    throw new Error('Unable to update privacy preference.', { cause: error });
  }
}

export async function listUserAnalyses(uid: string): Promise<SavedIncident[]> {
  try {
    const rows = await db
      .select({
        externalId: scamAnalyses.externalId,
        createdAt: scamAnalyses.createdAt,
        sourceType: scamAnalyses.sourceType,
        transcriptSnippet: scamAnalyses.transcriptSnippet,
        fullTranscript: scamAnalyses.fullTranscript,
        isDemo: scamAnalyses.isDemo,
        analysisJson: scamAnalyses.analysisJson,
      })
      .from(scamAnalyses)
      .innerJoin(users, eq(scamAnalyses.userId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(scamAnalyses.createdAt))
      .limit(50);

    return rows.map((row) => ({
      id: row.externalId,
      createdAt: row.createdAt.toISOString(),
      sourceType: row.sourceType as SavedIncident['sourceType'],
      transcriptSnippet: row.transcriptSnippet,
      fullTranscript: row.fullTranscript,
      isDemo: row.isDemo,
      analysis: row.analysisJson,
    }));
  } catch (error) {
    console.error('Database query failed in listUserAnalyses:', error);
    throw new Error('Unable to load saved analyses.', { cause: error });
  }
}

export async function saveUserAnalysis(
  uid: string,
  email: string,
  displayName: string,
  incident: {
    externalId: string;
    sourceType: string;
    transcriptSnippet: string;
    fullTranscript: string;
    isDemo: boolean;
    analysis: ScamAnalysisResult;
  }
) {
  try {
    const user = await getOrCreateUser(uid, email, displayName);
    const existing = await db
      .select({ id: scamAnalyses.id })
      .from(scamAnalyses)
      .where(and(eq(scamAnalyses.userId, user.id), eq(scamAnalyses.externalId, incident.externalId)))
      .limit(1);

    if (existing.length > 0) {
      return existing[0];
    }

    const [inserted] = await db
      .insert(scamAnalyses)
      .values({
        externalId: incident.externalId,
        userId: user.id,
        sourceType: incident.sourceType,
        riskLevel: incident.analysis.risk_level,
        riskScore: Math.max(0, Math.min(100, Math.round(incident.analysis.risk_score))),
        scamCategory: incident.analysis.scam_category.slice(0, 200),
        summary: incident.analysis.summary.slice(0, 2000),
        transcriptSnippet: incident.transcriptSnippet.slice(0, 300),
        fullTranscript: incident.fullTranscript.slice(0, 25000),
        analysisJson: incident.analysis,
        isDemo: Boolean(incident.isDemo),
      })
      .returning();

    return inserted;
  } catch (error) {
    console.error('Database query failed in saveUserAnalysis:', error);
    throw new Error('Unable to save analysis record.', { cause: error });
  }
}

export async function deleteUserAnalysis(uid: string, externalId: string) {
  try {
    const [user] = await db.select({ id: users.id }).from(users).where(eq(users.uid, uid)).limit(1);
    if (!user) return;
    await db
      .delete(scamAnalyses)
      .where(and(eq(scamAnalyses.userId, user.id), eq(scamAnalyses.externalId, externalId)));
  } catch (error) {
    console.error('Database query failed in deleteUserAnalysis:', error);
    throw new Error('Unable to delete analysis record.', { cause: error });
  }
}

export async function clearUserAnalyses(uid: string) {
  try {
    const [user] = await db.select({ id: users.id }).from(users).where(eq(users.uid, uid)).limit(1);
    if (!user) return;
    await db.delete(scamAnalyses).where(eq(scamAnalyses.userId, user.id));
  } catch (error) {
    console.error('Database query failed in clearUserAnalyses:', error);
    throw new Error('Unable to clear analysis history.', { cause: error });
  }
}

export async function listTrustedContacts(uid: string) {
  try {
    return await db
      .select({
        id: trustedContacts.externalId,
        name: trustedContacts.name,
        relationship: trustedContacts.relationship,
        preferredChannel: trustedContacts.preferredChannel,
        note: trustedContacts.note,
        createdAt: trustedContacts.createdAt,
      })
      .from(trustedContacts)
      .innerJoin(users, eq(trustedContacts.userId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(trustedContacts.createdAt))
      .limit(20);
  } catch (error) {
    console.error('Database query failed in listTrustedContacts:', error);
    throw new Error('Unable to load trusted contacts.', { cause: error });
  }
}

export async function createTrustedContact(
  uid: string,
  email: string,
  displayName: string,
  contact: {
    externalId: string;
    name: string;
    relationship: string;
    preferredChannel: string;
    note: string;
  }
) {
  try {
    const user = await getOrCreateUser(uid, email, displayName);
    const [inserted] = await db
      .insert(trustedContacts)
      .values({
        externalId: contact.externalId,
        userId: user.id,
        name: contact.name.slice(0, 100),
        relationship: contact.relationship.slice(0, 60),
        preferredChannel: contact.preferredChannel.slice(0, 20),
        note: contact.note.slice(0, 240),
      })
      .returning();

    return {
      id: inserted.externalId,
      name: inserted.name,
      relationship: inserted.relationship,
      preferredChannel: inserted.preferredChannel,
      note: inserted.note,
      createdAt: inserted.createdAt,
    };
  } catch (error) {
    console.error('Database query failed in createTrustedContact:', error);
    throw new Error('Unable to save trusted contact.', { cause: error });
  }
}

export async function deleteTrustedContact(uid: string, externalId: string) {
  try {
    const [user] = await db.select({ id: users.id }).from(users).where(eq(users.uid, uid)).limit(1);
    if (!user) return;
    await db
      .delete(trustedContacts)
      .where(and(eq(trustedContacts.userId, user.id), eq(trustedContacts.externalId, externalId)));
  } catch (error) {
    console.error('Database query failed in deleteTrustedContact:', error);
    throw new Error('Unable to remove trusted contact.', { cause: error });
  }
}

export async function listVerificationChecks(uid: string) {
  try {
    return await db
      .select({
        id: verificationChecks.id,
        query: verificationChecks.query,
        answer: verificationChecks.answer,
        sources: verificationChecks.sourcesJson,
        createdAt: verificationChecks.createdAt,
      })
      .from(verificationChecks)
      .innerJoin(users, eq(verificationChecks.userId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(verificationChecks.createdAt))
      .limit(20);
  } catch (error) {
    console.error('Database query failed in listVerificationChecks:', error);
    throw new Error('Unable to load verification history.', { cause: error });
  }
}

export async function saveVerificationCheck(
  uid: string,
  email: string,
  displayName: string,
  entry: {
    query: string;
    answer: string;
    sources: { title: string; uri: string }[];
  }
) {
  try {
    const user = await getOrCreateUser(uid, email, displayName);
    const [inserted] = await db
      .insert(verificationChecks)
      .values({
        userId: user.id,
        query: entry.query.slice(0, 500),
        answer: entry.answer.slice(0, 4000),
        sourcesJson: entry.sources.slice(0, 10),
      })
      .returning();

    return inserted;
  } catch (error) {
    console.error('Database query failed in saveVerificationCheck:', error);
    throw new Error('Unable to save verification check.', { cause: error });
  }
}
