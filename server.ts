import 'dotenv/config';
import http from 'http';
import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { attachLiveAdvisorWebSocket } from './server/live.ts';
import {
  analyzeConversation,
  findVerifiedPlacesWithMapsGrounding,
  GeminiConfigError,
  GeminiUpstreamError,
  generateAlternativeSafeResponses,
  generateGuidanceAudio,
  transcribeAudioFile,
  verifyClaimWithGoogleSearch,
} from './server/gemini.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  clearUserAnalyses,
  createTrustedContact,
  deleteTrustedContact,
  deleteUserAnalysis,
  getOrCreateUser,
  listTrustedContacts,
  listUserAnalyses,
  listVerificationChecks,
  saveUserAnalysis,
  saveVerificationCheck,
  updateUserPrivacyPref,
} from './src/db/repository.ts';
import type { ScamAnalysisResult } from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/x-m4a',
  'audio/m4a',
  'audio/aac',
  'audio/flac',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024, // 20 MB cap
  },
  fileFilter: (_req, file, cb) => {
    const mime = (file.mimetype || '').split(';')[0].trim().toLowerCase();
    if (ALLOWED_AUDIO_MIMES.has(mime) || mime.startsWith('audio/')) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file format. Please upload an MP3, WAV, M4A, OGG, or WebM audio file.'));
    }
  },
});

function handleApiError(res: express.Response, err: unknown) {
  if (err instanceof GeminiConfigError) {
    return res.status(503).json({ error: err.message, code: 'GEMINI_NOT_CONFIGURED' });
  }
  if (err instanceof GeminiUpstreamError) {
    return res.status(err.status).json({ error: err.message, code: 'GEMINI_ERROR' });
  }
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: 'Audio file exceeds the 20 MB limit.' });
    }
    return res.status(400).json({ error: err.message });
  }
  const message = err instanceof Error ? err.message : 'An unexpected server error occurred.';
  return res.status(500).json({ error: message });
}

async function createServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  app.post('/api/analyze', async (req, res) => {
    try {
      const { transcript, modeHint } = req.body as {
        transcript?: unknown;
        modeHint?: unknown;
      };

      if (typeof transcript !== 'string') {
        return res.status(400).json({ error: 'Conversation text must be a string.' });
      }
      const trimmed = transcript.trim();
      if (trimmed.length < 10) {
        return res.status(400).json({
          error: 'Please enter at least 10 characters of conversation text to analyze.',
        });
      }
      if (trimmed.length > 25000) {
        return res.status(400).json({
          error: 'Conversation text is too long (maximum 25,000 characters).',
        });
      }

      const hint = typeof modeHint === 'string' ? modeHint.slice(0, 120) : undefined;
      const analysis = await analyzeConversation(trimmed, hint);
      return res.json({ analysis });
    } catch (err) {
      return handleApiError(res, err);
    }
  });

  app.post('/api/transcribe', (req, res) => {
    upload.single('audio')(req, res, async (uploadErr) => {
      if (uploadErr) {
        return handleApiError(res, uploadErr);
      }
      try {
        if (!req.file || !req.file.buffer || req.file.buffer.length === 0) {
          return res.status(400).json({ error: 'No audio file was received.' });
        }
        const rawMime = (req.file.mimetype || 'audio/webm').split(';')[0].trim().toLowerCase();
        const mimeType = rawMime === 'audio/wave' || rawMime === 'audio/x-wav' ? 'audio/wav' : rawMime;
        const result = await transcribeAudioFile(req.file.buffer, mimeType);
        return res.json(result);
      } catch (err) {
        return handleApiError(res, err);
      }
    });
  });

  app.post('/api/safe-responses', async (req, res) => {
    try {
      const { tone, scamCategory, requestedAction, summary, existingResponses } = req.body as {
        tone?: unknown;
        scamCategory?: unknown;
        requestedAction?: unknown;
        summary?: unknown;
        existingResponses?: unknown;
      };

      if (tone !== 'calm' && tone !== 'assertive') {
        return res.status(400).json({ error: 'Tone must be calm or assertive.' });
      }
      const phrases = await generateAlternativeSafeResponses({
        tone,
        scamCategory: typeof scamCategory === 'string' ? scamCategory.slice(0, 200) : 'Suspicious Contact',
        requestedAction: typeof requestedAction === 'string' ? requestedAction.slice(0, 300) : 'Unverified request',
        summary: typeof summary === 'string' ? summary.slice(0, 800) : '',
        existingResponses: Array.isArray(existingResponses)
          ? existingResponses.map((x) => String(x).slice(0, 300)).slice(0, 10)
          : [],
      });

      return res.json({ phrases });
    } catch (err) {
      return handleApiError(res, err);
    }
  });

  app.post('/api/tts', async (req, res) => {
    try {
      const { text } = req.body as { text?: unknown };
      if (typeof text !== 'string' || text.trim().length < 3) {
        return res.status(400).json({ error: 'Text for spoken guidance is required.' });
      }
      const clipped = text.trim().slice(0, 1200);
      const base64Audio = await generateGuidanceAudio(clipped);
      return res.json({ audioBase64: base64Audio, mimeType: 'audio/wav' });
    } catch (err) {
      return handleApiError(res, err);
    }
  });

  // Live Google Search Grounding verification
  app.post('/api/verify-search', async (req, res) => {
    try {
      const { query, context } = req.body as { query?: unknown; context?: unknown };
      if (typeof query !== 'string' || query.trim().length < 4) {
        return res.status(400).json({ error: 'Please enter a claim or organization name to verify.' });
      }
      const result = await verifyClaimWithGoogleSearch({
        query: query.trim().slice(0, 400),
        context: typeof context === 'string' ? context.trim().slice(0, 600) : undefined,
      });
      return res.json(result);
    } catch (err) {
      return handleApiError(res, err);
    }
  });

  // Google Maps Grounding helper
  app.post('/api/verify-places', async (req, res) => {
    try {
      const { query, latitude, longitude } = req.body as {
        query?: unknown;
        latitude?: unknown;
        longitude?: unknown;
      };
      if (typeof query !== 'string' || query.trim().length < 4) {
        return res.status(400).json({ error: 'Please enter a place search query (e.g. nearby police stations).' });
      }
      const result = await findVerifiedPlacesWithMapsGrounding({
        query: query.trim().slice(0, 300),
        latitude: typeof latitude === 'number' ? latitude : undefined,
        longitude: typeof longitude === 'number' ? longitude : undefined,
      });
      return res.json(result);
    } catch (err) {
      return handleApiError(res, err);
    }
  });

  // Authenticated Cloud SQL Persistence Endpoints
  app.get('/api/cloud/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || `${uid}@firebase.local`;
      const displayName = typeof req.user!.name === 'string' ? req.user!.name : '';
      const user = await getOrCreateUser(uid, email, displayName);
      return res.json({
        user: {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          saveTranscriptText: user.saveTranscriptText,
        },
      });
    } catch (err) {
      return handleApiError(res, err);
    }
  });

  app.patch('/api/cloud/preferences', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || `${uid}@firebase.local`;
      const displayName = typeof req.user!.name === 'string' ? req.user!.name : '';
      const { saveTranscriptText } = req.body as { saveTranscriptText?: unknown };
      if (typeof saveTranscriptText !== 'boolean') {
        return res.status(400).json({ error: 'saveTranscriptText boolean is required.' });
      }
      await getOrCreateUser(uid, email, displayName);
      const updated = await updateUserPrivacyPref(uid, saveTranscriptText);
      return res.json({ saveTranscriptText: updated?.saveTranscriptText ?? saveTranscriptText });
    } catch (err) {
      return handleApiError(res, err);
    }
  });

  app.get('/api/cloud/analyses', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const incidents = await listUserAnalyses(uid);
      return res.json({ incidents });
    } catch (err) {
      return handleApiError(res, err);
    }
  });

  app.post('/api/cloud/analyses', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || `${uid}@firebase.local`;
      const displayName = typeof req.user!.name === 'string' ? req.user!.name : '';
      const body = req.body as {
        id?: unknown;
        sourceType?: unknown;
        transcriptSnippet?: unknown;
        fullTranscript?: unknown;
        isDemo?: unknown;
        analysis?: unknown;
      };

      if (typeof body.id !== 'string' || !body.id.trim() || !body.analysis || typeof body.analysis !== 'object') {
        return res.status(400).json({ error: 'Valid incident payload is required.' });
      }

      await saveUserAnalysis(uid, email, displayName, {
        externalId: body.id.trim().slice(0, 128),
        sourceType: typeof body.sourceType === 'string' ? body.sourceType.slice(0, 32) : 'transcript',
        transcriptSnippet:
          typeof body.transcriptSnippet === 'string' ? body.transcriptSnippet.slice(0, 300) : '',
        fullTranscript: typeof body.fullTranscript === 'string' ? body.fullTranscript.slice(0, 25000) : '',
        isDemo: Boolean(body.isDemo),
        analysis: body.analysis as ScamAnalysisResult,
      });

      return res.status(201).json({ ok: true });
    } catch (err) {
      return handleApiError(res, err);
    }
  });

  app.delete('/api/cloud/analyses/:externalId', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const externalId = String(req.params.externalId || '').slice(0, 128);
      if (!externalId) {
        return res.status(400).json({ error: 'Analysis ID is required.' });
      }
      await deleteUserAnalysis(uid, externalId);
      return res.json({ ok: true });
    } catch (err) {
      return handleApiError(res, err);
    }
  });

  app.delete('/api/cloud/analyses', requireAuth, async (req: AuthRequest, res) => {
    try {
      await clearUserAnalyses(req.user!.uid);
      return res.json({ ok: true });
    } catch (err) {
      return handleApiError(res, err);
    }
  });

  app.get('/api/cloud/contacts', requireAuth, async (req: AuthRequest, res) => {
    try {
      const contacts = await listTrustedContacts(req.user!.uid);
      return res.json({ contacts });
    } catch (err) {
      return handleApiError(res, err);
    }
  });

  app.post('/api/cloud/contacts', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || `${uid}@firebase.local`;
      const displayName = typeof req.user!.name === 'string' ? req.user!.name : '';
      const { id, name, relationship, preferredChannel, note } = req.body as {
        id?: unknown;
        name?: unknown;
        relationship?: unknown;
        preferredChannel?: unknown;
        note?: unknown;
      };

      if (typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({ error: 'Trusted contact name is required.' });
      }
      const externalId =
        typeof id === 'string' && id.trim() ? id.trim().slice(0, 128) : `tc-${Date.now()}`;

      const saved = await createTrustedContact(uid, email, displayName, {
        externalId,
        name: name.trim().slice(0, 100),
        relationship: typeof relationship === 'string' && relationship.trim() ? relationship.trim().slice(0, 60) : 'Family',
        preferredChannel:
          preferredChannel === 'whatsapp' || preferredChannel === 'email' || preferredChannel === 'call'
            ? preferredChannel
            : 'sms',
        note: typeof note === 'string' ? note.trim().slice(0, 240) : '',
      });

      return res.status(201).json({ contact: saved });
    } catch (err) {
      return handleApiError(res, err);
    }
  });

  app.delete('/api/cloud/contacts/:externalId', requireAuth, async (req: AuthRequest, res) => {
    try {
      const externalId = String(req.params.externalId || '').slice(0, 128);
      if (!externalId) {
        return res.status(400).json({ error: 'Contact ID is required.' });
      }
      await deleteTrustedContact(req.user!.uid, externalId);
      return res.json({ ok: true });
    } catch (err) {
      return handleApiError(res, err);
    }
  });

  app.get('/api/cloud/verifications', requireAuth, async (req: AuthRequest, res) => {
    try {
      const checks = await listVerificationChecks(req.user!.uid);
      return res.json({ checks });
    } catch (err) {
      return handleApiError(res, err);
    }
  });

  app.post('/api/cloud/verifications', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || `${uid}@firebase.local`;
      const displayName = typeof req.user!.name === 'string' ? req.user!.name : '';
      const { query, answer, sources } = req.body as {
        query?: unknown;
        answer?: unknown;
        sources?: unknown;
      };
      if (typeof query !== 'string' || typeof answer !== 'string') {
        return res.status(400).json({ error: 'Query and answer are required.' });
      }
      const cleanSources = Array.isArray(sources)
        ? sources
            .map((s) => {
              const obj = (s && typeof s === 'object' ? s : {}) as { title?: unknown; uri?: unknown };
              return {
                title: String(obj.title ?? '').slice(0, 200),
                uri: String(obj.uri ?? '').slice(0, 500),
              };
            })
            .filter((s) => s.uri.startsWith('http'))
            .slice(0, 10)
        : [];

      const saved = await saveVerificationCheck(uid, email, displayName, {
        query: query.slice(0, 500),
        answer: answer.slice(0, 4000),
        sources: cleanSources,
      });

      return res.status(201).json({ verification: saved });
    } catch (err) {
      return handleApiError(res, err);
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  const httpServer = http.createServer(app);
  attachLiveAdvisorWebSocket(httpServer);

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`INTERVENE server running on http://0.0.0.0:${port}`);
  });
}

createServer();
