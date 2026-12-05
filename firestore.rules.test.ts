import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import fs from 'fs';
import { doc, getDoc, setDoc, updateDoc, collection, getDocs, query, where, serverTimestamp } from 'firebase/firestore';

describe('INTERVENE Firestore Security Rules - Dirty Dozen', () => {
  let testEnv: Awaited<ReturnType<typeof initializeTestEnvironment>>;

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'intervene-security-test',
      firestore: {
        rules: fs.readFileSync('firestore.rules', 'utf8'),
      },
    });
  });

  afterAll(async () => {
    await testEnv.cleanup();
  });

  it('1. Rejects unauthenticated writes to /users', async () => {
    const db = testEnv.unauthenticatedContext().firestore();
    await assertFails(
      setDoc(doc(db, 'users', 'alice'), {
        uid: 'alice',
        email: 'alice@example.com',
        displayName: 'Alice',
        saveTranscriptText: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  it('2. Rejects unverified email accounts', async () => {
    const db = testEnv.authenticatedContext('alice', { email: 'alice@example.com', email_verified: false }).firestore();
    await assertFails(
      setDoc(doc(db, 'users', 'alice'), {
        uid: 'alice',
        email: 'alice@example.com',
        displayName: 'Alice',
        saveTranscriptText: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  it('3. Rejects cross-user PII read and 4. global user listing', async () => {
    const bobDb = testEnv.authenticatedContext('bob', { email: 'bob@example.com', email_verified: true }).firestore();
    await assertFails(getDoc(doc(bobDb, 'users', 'alice')));
    await assertFails(getDocs(collection(bobDb, 'users')));
  });

  it('5. Rejects shadow/ghost fields on user creation', async () => {
    const aliceDb = testEnv.authenticatedContext('alice', { email: 'alice@example.com', email_verified: true }).firestore();
    await assertFails(
      setDoc(doc(aliceDb, 'users', 'alice'), {
        uid: 'alice',
        email: 'alice@example.com',
        displayName: 'Alice',
        saveTranscriptText: true,
        isAdmin: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  it('6. Rejects malformed ID poisoning and 7. orphaned subcollection writes', async () => {
    const aliceDb = testEnv.authenticatedContext('alice', { email: 'alice@example.com', email_verified: true }).firestore();
    await assertFails(
      setDoc(doc(aliceDb, 'users', 'alice', 'incidents', 'bad$id'), {
        id: 'bad$id',
        userId: 'alice',
        sourceType: 'transcript',
        scamCategory: 'Test',
        riskLevel: 'HIGH',
        riskScore: 80,
        summary: 'Test summary',
        transcriptSnippet: 'Test snippet',
        requestedAction: 'Send OTP',
        safeResponse: 'No',
        recommendedActions: ['Pause'],
        detectedTactics: ['Urgency'],
        isDemo: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    await assertFails(
      setDoc(doc(aliceDb, 'users', 'alice', 'incidents', 'inc-orphan'), {
        id: 'inc-orphan',
        userId: 'alice',
        sourceType: 'transcript',
        scamCategory: 'Test',
        riskLevel: 'HIGH',
        riskScore: 80,
        summary: 'Test summary',
        transcriptSnippet: 'Test snippet',
        requestedAction: 'Send OTP',
        safeResponse: 'No',
        recommendedActions: ['Pause'],
        detectedTactics: ['Urgency'],
        isDemo: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  });

  it('8-12. Enforces owner match, serverTimestamp, immutability, bounded lists, and scoped queries', async () => {
    const aliceDb = testEnv.authenticatedContext('alice', { email: 'alice@example.com', email_verified: true }).firestore();
    const bobDb = testEnv.authenticatedContext('bob', { email: 'bob@example.com', email_verified: true }).firestore();

    await assertSucceeds(
      setDoc(doc(aliceDb, 'users', 'alice'), {
        uid: 'alice',
        email: 'alice@example.com',
        displayName: 'Alice',
        saveTranscriptText: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    await assertFails(
      setDoc(doc(aliceDb, 'users', 'alice', 'incidents', 'inc-bad-ts'), {
        id: 'inc-bad-ts',
        userId: 'alice',
        sourceType: 'transcript',
        scamCategory: 'Bank Fraud',
        riskLevel: 'HIGH',
        riskScore: 85,
        summary: 'Summary',
        transcriptSnippet: 'Snippet',
        requestedAction: 'Share OTP',
        safeResponse: 'No',
        recommendedActions: new Array(20).fill('step'),
        detectedTactics: ['Fear'],
        isDemo: false,
        createdAt: new Date('2020-01-01T00:00:00Z'),
        updatedAt: serverTimestamp(),
      })
    );

    await assertSucceeds(
      setDoc(doc(aliceDb, 'users', 'alice', 'incidents', 'inc-valid-1'), {
        id: 'inc-valid-1',
        userId: 'alice',
        sourceType: 'transcript',
        scamCategory: 'Bank Fraud',
        riskLevel: 'HIGH',
        riskScore: 85,
        summary: 'Summary',
        transcriptSnippet: 'Snippet',
        requestedAction: 'Share OTP',
        safeResponse: 'I will verify independently.',
        recommendedActions: ['Pause immediately'],
        detectedTactics: ['Urgency'],
        isDemo: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    await assertFails(
      updateDoc(doc(aliceDb, 'users', 'alice', 'incidents', 'inc-valid-1'), {
        userId: 'bob',
        updatedAt: serverTimestamp(),
      })
    );

    await assertFails(
      getDocs(query(collection(bobDb, 'users', 'alice', 'incidents'), where('userId', '==', 'alice')))
    );
  });
});
