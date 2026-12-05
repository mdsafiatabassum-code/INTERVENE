import type {
  MapsGroundingResult,
  SavedIncident,
  ScamAnalysisResult,
  SearchVerificationResult,
  TrustedContactItem,
} from '../types.ts';

export class ApiRequestError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = code;
  }
}

async function parseErrorResponse(res: Response): Promise<ApiRequestError> {
  try {
    const data = (await res.json()) as { error?: string; code?: string };
    return new ApiRequestError(
      data.error || `Request failed (${res.status})`,
      res.status,
      data.code
    );
  } catch {
    return new ApiRequestError(`Request failed (${res.status})`, res.status);
  }
}

export async function checkHealth(): Promise<{ ok: boolean; geminiConfigured: boolean }> {
  const res = await fetch('/api/health');
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
  return res.json();
}

export async function analyzeConversationApi(
  transcript: string,
  modeHint?: string
): Promise<ScamAnalysisResult> {
  const res = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ transcript, modeHint }),
  });

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  const data = (await res.json()) as { analysis: ScamAnalysisResult };
  return data.analysis;
}

export async function transcribeAudioApi(
  audioBlob: Blob,
  filename = 'recording.webm'
): Promise<{ transcript: string; hasTimestamps: boolean }> {
  const formData = new FormData();
  formData.append('audio', audioBlob, filename);

  const res = await fetch('/api/transcribe', {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  return res.json();
}

export async function generateSafeResponsesApi(params: {
  tone: 'calm' | 'assertive';
  scamCategory: string;
  requestedAction: string;
  summary: string;
  existingResponses: string[];
}): Promise<string[]> {
  const res = await fetch('/api/safe-responses', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  const data = (await res.json()) as { phrases: string[] };
  return data.phrases;
}

export async function fetchGuidanceAudioApi(
  text: string
): Promise<{ audioBase64: string; mimeType: string }> {
  const res = await fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  return res.json();
}

export async function verifyClaimSearchApi(params: {
  query: string;
  context?: string;
}): Promise<SearchVerificationResult> {
  const res = await fetch('/api/verify-search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  return res.json();
}

export async function verifyPlacesMapsApi(params: {
  query: string;
  latitude?: number;
  longitude?: number;
}): Promise<MapsGroundingResult> {
  const res = await fetch('/api/verify-places', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  return res.json();
}

// Authenticated Cloud Persistence API helpers (Token kept strictly in memory)
export async function syncCloudProfileApi(token: string): Promise<{
  uid: string;
  email: string;
  displayName: string;
  saveTranscriptText: boolean;
}> {
  const res = await fetch('/api/cloud/me', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
  const data = (await res.json()) as {
    user: { uid: string; email: string; displayName: string; saveTranscriptText: boolean };
  };
  return data.user;
}

export async function updateCloudPreferencesApi(
  token: string,
  saveTranscriptText: boolean
): Promise<void> {
  const res = await fetch('/api/cloud/preferences', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ saveTranscriptText }),
  });
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
}

export async function fetchCloudAnalysesApi(token: string): Promise<SavedIncident[]> {
  const res = await fetch('/api/cloud/analyses', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
  const data = (await res.json()) as { incidents: SavedIncident[] };
  return data.incidents;
}

export async function saveCloudAnalysisApi(token: string, incident: SavedIncident): Promise<void> {
  const res = await fetch('/api/cloud/analyses', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(incident),
  });
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
}

export async function deleteCloudAnalysisApi(token: string, id: string): Promise<void> {
  const res = await fetch(`/api/cloud/analyses/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
}

export async function clearCloudAnalysesApi(token: string): Promise<void> {
  const res = await fetch('/api/cloud/analyses', {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
}

export async function fetchTrustedContactsApi(token: string): Promise<TrustedContactItem[]> {
  const res = await fetch('/api/cloud/contacts', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
  const data = (await res.json()) as { contacts: TrustedContactItem[] };
  return data.contacts;
}

export async function createTrustedContactApi(
  token: string,
  contact: TrustedContactItem
): Promise<TrustedContactItem> {
  const res = await fetch('/api/cloud/contacts', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(contact),
  });
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
  const data = (await res.json()) as { contact: TrustedContactItem };
  return data.contact;
}

export async function deleteTrustedContactApi(token: string, id: string): Promise<void> {
  const res = await fetch(`/api/cloud/contacts/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
}

export async function saveCloudVerificationApi(
  token: string,
  entry: SearchVerificationResult & { query: string }
): Promise<void> {
  const res = await fetch('/api/cloud/verifications', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(entry),
  });
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
}
