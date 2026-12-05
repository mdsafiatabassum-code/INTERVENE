import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { SavedIncident, TrustedContactItem } from '../types.ts';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const googleAuthProvider = new GoogleAuthProvider();

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

function sanitizeDocId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return SAFE_ID_REGEX.test(cleaned) && cleaned.length > 0 ? cleaned : `id-${Date.now()}`;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export async function syncUserProfileToFirestore(
  user: User,
  saveTranscriptText: boolean
): Promise<void> {
  if (!user.emailVerified) return;
  const uid = sanitizeDocId(user.uid);
  const path = `users/${uid}`;
  try {
    const existing = await getDocFromServer(doc(db, 'users', uid)).catch(() => null);
    if (existing && existing.exists()) {
      await setDoc(
        doc(db, 'users', uid),
        {
          uid,
          email: (user.email || `${uid}@firebase.local`).slice(0, 200),
          displayName: (user.displayName || 'INTERVENE User').slice(0, 120),
          saveTranscriptText: Boolean(saveTranscriptText),
          createdAt: existing.data().createdAt ?? serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } else {
      await setDoc(doc(db, 'users', uid), {
        uid,
        email: (user.email || `${uid}@firebase.local`).slice(0, 200),
        displayName: (user.displayName || 'INTERVENE User').slice(0, 120),
        saveTranscriptText: Boolean(saveTranscriptText),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveIncidentToFirestore(
  user: User,
  incident: SavedIncident
): Promise<void> {
  if (!user.emailVerified) return;
  const uid = sanitizeDocId(user.uid);
  const incidentId = sanitizeDocId(incident.id);
  const path = `users/${uid}/incidents/${incidentId}`;

  const detectedTactics = incident.analysis.psychological_profile
    .filter((p) => p.detected)
    .map((p) => p.label.slice(0, 120))
    .slice(0, 6);

  const recommendedActions = incident.analysis.recommended_actions
    .map((a) => a.slice(0, 280))
    .slice(0, 8);

  try {
    await syncUserProfileToFirestore(user, true);
    await setDoc(doc(db, 'users', uid, 'incidents', incidentId), {
      id: incidentId,
      userId: uid,
      sourceType: incident.sourceType,
      scamCategory: incident.analysis.scam_category.slice(0, 200),
      riskLevel: incident.analysis.risk_level,
      riskScore: Math.max(0, Math.min(100, Math.round(incident.analysis.risk_score))),
      summary: incident.analysis.summary.slice(0, 1200),
      transcriptSnippet: incident.transcriptSnippet.slice(0, 300),
      requestedAction: incident.analysis.requested_action.slice(0, 400),
      safeResponse: incident.analysis.safe_response.slice(0, 500),
      recommendedActions,
      detectedTactics,
      isDemo: Boolean(incident.isDemo),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteIncidentFromFirestore(user: User, id: string): Promise<void> {
  if (!user.emailVerified) return;
  const uid = sanitizeDocId(user.uid);
  const incidentId = sanitizeDocId(id);
  const path = `users/${uid}/incidents/${incidentId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'incidents', incidentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadTrustedContactsFromFirestore(
  user: User
): Promise<TrustedContactItem[]> {
  if (!user.emailVerified) return [];
  const uid = sanitizeDocId(user.uid);
  const path = `users/${uid}/trustedContacts`;
  try {
    const q = query(
      collection(db, 'users', uid, 'trustedContacts'),
      where('userId', '==', uid),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        name: String(data.name || ''),
        relationship: String(data.relationship || 'Family'),
        preferredChannel:
          data.preferredChannel === 'whatsapp' ||
          data.preferredChannel === 'email' ||
          data.preferredChannel === 'call'
            ? data.preferredChannel
            : 'sms',
        note: String(data.note || ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveTrustedContactToFirestore(
  user: User,
  contact: TrustedContactItem
): Promise<void> {
  if (!user.emailVerified) return;
  const uid = sanitizeDocId(user.uid);
  const contactId = sanitizeDocId(contact.id);
  const path = `users/${uid}/trustedContacts/${contactId}`;
  try {
    await syncUserProfileToFirestore(user, true);
    await setDoc(doc(db, 'users', uid, 'trustedContacts', contactId), {
      id: contactId,
      userId: uid,
      name: contact.name.trim().slice(0, 100),
      relationship: (contact.relationship.trim() || 'Family').slice(0, 60),
      preferredChannel: contact.preferredChannel,
      note: contact.note.trim().slice(0, 240),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteTrustedContactFromFirestore(user: User, id: string): Promise<void> {
  if (!user.emailVerified) return;
  const uid = sanitizeDocId(user.uid);
  const contactId = sanitizeDocId(id);
  const path = `users/${uid}/trustedContacts/${contactId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'trustedContacts', contactId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
