import type { SavedIncident } from '../types.ts';

const DB_NAME = 'intervene_local_store';
const DB_VERSION = 1;
const STORE_INCIDENTS = 'incidents';
const LS_FALLBACK_KEY = 'intervene_incidents_v1';
const LS_SIMULATOR_KEY = 'intervene_simulator_progress_v1';
const LS_PRIVACY_KEY = 'intervene_privacy_prefs_v1';

export interface PrivacyPrefs {
  saveTranscriptText: boolean;
}

export interface SimulatorProgress {
  completedIds: string[];
  correctIds: string[];
  selectedAnswers: Record<string, string>;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_INCIDENTS)) {
        db.createObjectStore(STORE_INCIDENTS, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

export async function loadIncidents(): Promise<SavedIncident[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_INCIDENTS, 'readonly');
      const store = tx.objectStore(STORE_INCIDENTS);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as SavedIncident[]) || [];
        items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const raw = localStorage.getItem(LS_FALLBACK_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as SavedIncident[];
      return parsed.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    } catch {
      return [];
    }
  }
}

export async function saveIncident(incident: SavedIncident): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_INCIDENTS, 'readwrite');
      const store = tx.objectStore(STORE_INCIDENTS);
      store.put(incident);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const existing = await loadIncidents();
    const updated = [incident, ...existing.filter((item) => item.id !== incident.id)].slice(0, 50);
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(updated));
  }
}

export async function deleteIncidentById(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_INCIDENTS, 'readwrite');
      const store = tx.objectStore(STORE_INCIDENTS);
      store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const existing = await loadIncidents();
    const updated = existing.filter((item) => item.id !== id);
    localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(updated));
  }
}

export async function clearAllIncidents(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_INCIDENTS, 'readwrite');
      const store = tx.objectStore(STORE_INCIDENTS);
      store.clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    localStorage.removeItem(LS_FALLBACK_KEY);
  }
}

export function loadPrivacyPrefs(): PrivacyPrefs {
  try {
    const raw = localStorage.getItem(LS_PRIVACY_KEY);
    if (!raw) return { saveTranscriptText: true };
    const parsed = JSON.parse(raw) as Partial<PrivacyPrefs>;
    return {
      saveTranscriptText:
        typeof parsed.saveTranscriptText === 'boolean' ? parsed.saveTranscriptText : true,
    };
  } catch {
    return { saveTranscriptText: true };
  }
}

export function savePrivacyPrefs(prefs: PrivacyPrefs): void {
  try {
    localStorage.setItem(LS_PRIVACY_KEY, JSON.stringify(prefs));
  } catch {
    // ignore quota issues
  }
}

export function loadSimulatorProgress(): SimulatorProgress {
  try {
    const raw = localStorage.getItem(LS_SIMULATOR_KEY);
    if (!raw) {
      return { completedIds: [], correctIds: [], selectedAnswers: {} };
    }
    const parsed = JSON.parse(raw) as Partial<SimulatorProgress>;
    return {
      completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds : [],
      correctIds: Array.isArray(parsed.correctIds) ? parsed.correctIds : [],
      selectedAnswers:
        parsed.selectedAnswers && typeof parsed.selectedAnswers === 'object'
          ? parsed.selectedAnswers
          : {},
    };
  } catch {
    return { completedIds: [], correctIds: [], selectedAnswers: {} };
  }
}

export function saveSimulatorProgress(progress: SimulatorProgress): void {
  try {
    localStorage.setItem(LS_SIMULATOR_KEY, JSON.stringify(progress));
  } catch {
    // ignore quota issues
  }
}

export function resetSimulatorProgress(): SimulatorProgress {
  const empty: SimulatorProgress = { completedIds: [], correctIds: [], selectedAnswers: {} };
  try {
    localStorage.removeItem(LS_SIMULATOR_KEY);
  } catch {
    // ignore
  }
  return empty;
}
