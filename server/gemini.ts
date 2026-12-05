import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  ConfidenceLevel,
  PsychologicalProfileItem,
  PsychologicalTacticKey,
  RiskLevel,
  ScamAnalysisResult,
  SeverityLevel,
} from '../src/types.ts';

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiConfigError(
      'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to enable AI analysis.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getTtsClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiConfigError(
      'GEMINI_API_KEY is not configured. Add it in Settings > Secrets to enable spoken guidance.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export class GeminiConfigError extends Error {
  status = 503;
  constructor(message: string) {
    super(message);
    this.name = 'GeminiConfigError';
  }
}

export class GeminiUpstreamError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.name = 'GeminiUpstreamError';
    this.status = status;
  }
}

const PSYCHOLOGICAL_TACTIC_LABELS: Record<PsychologicalTacticKey, string> = {
  FEAR: 'Fear & Intimidation',
  URGENCY: 'Artificial Urgency',
  AUTHORITY: 'Authority Impersonation',
  ISOLATION: 'Isolation & Secrecy',
  EMOTIONAL_COERCION: 'Emotional Coercion',
  FINANCIAL_PRESSURE: 'Financial & Credential Pressure',
};

const PSYCHOLOGICAL_ORDER: PsychologicalTacticKey[] = [
  'FEAR',
  'URGENCY',
  'AUTHORITY',
  'ISOLATION',
  'EMOTIONAL_COERCION',
  'FINANCIAL_PRESSURE',
];

const ANALYSIS_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    risk_level: {
      type: Type.STRING,
      description: 'One of LOW, MEDIUM, HIGH, CRITICAL',
    },
    risk_score: {
      type: Type.INTEGER,
      description:
        'Pattern intensity score from 0 to 100 reflecting how strongly manipulation signals appear (not a statistical probability).',
    },
    scam_category: {
      type: Type.STRING,
      description:
        'Plain-English category, e.g. Digital Arrest / Police Impersonation, Bank KYC Fraud, Courier Scam, Job Offer Scam, Investment Scam, Family Emergency Impersonation, Legitimate / Low-Risk Communication, or Ambiguous / Unclear.',
    },
    summary: {
      type: Type.STRING,
      description:
        '2-3 calm, plain-English sentences explaining what is happening in this conversation and why.',
    },
    evidence: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          quoted_text: {
            type: Type.STRING,
            description:
              'Exact verbatim quote copied directly from the input conversation. Never invent text.',
          },
          tactic: { type: Type.STRING },
          explanation: { type: Type.STRING },
          severity: {
            type: Type.STRING,
            description: 'LOW, MEDIUM, or HIGH',
          },
        },
        required: ['quoted_text', 'tactic', 'explanation', 'severity'],
      },
    },
    manipulation_tactics: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          description: { type: Type.STRING },
          intent: {
            type: Type.STRING,
            description: 'What the caller/sender wants the user to believe, feel, and do.',
          },
        },
        required: ['name', 'description', 'intent'],
      },
    },
    trust_gaps: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          claim: {
            type: Type.STRING,
            description: 'What the caller/sender is claiming.',
          },
          missing_verification: {
            type: Type.STRING,
            description: 'What the user is being asked to trust without independent proof.',
          },
          how_to_verify_safely: {
            type: Type.STRING,
            description:
              'Practical way to verify independently using an official or known channel.',
          },
        },
        required: ['claim', 'missing_verification', 'how_to_verify_safely'],
      },
    },
    requested_action: {
      type: Type.STRING,
      description: 'The main action the caller/sender is pushing the user to take.',
    },
    recommended_actions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    safe_response: {
      type: Type.STRING,
      description: 'Single best calm sentence the user can say or send right now.',
    },
    intervention_required: {
      type: Type.BOOLEAN,
      description:
        'True if risk_level is HIGH or CRITICAL or immediate financial/credential coercion is present.',
    },
    confidence: {
      type: Type.STRING,
      description: 'LOW, MEDIUM, or HIGH',
    },
    uncertainty_note: {
      type: Type.STRING,
      description:
        'Honest note explaining any uncertainty, missing context, or why urgency alone does not prove fraud.',
    },
    psychological_profile: {
      type: Type.ARRAY,
      description:
        'Evaluation of all 6 core psychological tactics: FEAR, URGENCY, AUTHORITY, ISOLATION, EMOTIONAL_COERCION, FINANCIAL_PRESSURE.',
      items: {
        type: Type.OBJECT,
        properties: {
          key: {
            type: Type.STRING,
            description:
              'One of FEAR, URGENCY, AUTHORITY, ISOLATION, EMOTIONAL_COERCION, FINANCIAL_PRESSURE',
          },
          detected: { type: Type.BOOLEAN },
          severity: {
            type: Type.STRING,
            description: 'NONE, LOW, MEDIUM, or HIGH',
          },
          evidence_quote: {
            type: Type.STRING,
            description: 'Exact verbatim quote from input if detected, otherwise empty string.',
          },
          what_it_is: { type: Type.STRING },
          scammer_goal: { type: Type.STRING },
          why_concerning: { type: Type.STRING },
        },
        required: [
          'key',
          'detected',
          'severity',
          'evidence_quote',
          'what_it_is',
          'scammer_goal',
          'why_concerning',
        ],
      },
    },
    timeline_events: {
      type: Type.ARRAY,
      description:
        'Chronological progression of segments from the conversation showing escalation of tactics.',
      items: {
        type: Type.OBJECT,
        properties: {
          order_label: {
            type: Type.STRING,
            description:
              'Use existing timestamps only if explicitly in the input text; otherwise use Step 1, Step 2, Step 3, etc.',
          },
          speaker: { type: Type.STRING },
          text_segment: {
            type: Type.STRING,
            description: 'Exact segment from the conversation.',
          },
          tactic: { type: Type.STRING },
          explanation: { type: Type.STRING },
          severity: {
            type: Type.STRING,
            description: 'LOW, MEDIUM, or HIGH',
          },
          recommended_response: { type: Type.STRING },
        },
        required: [
          'order_label',
          'speaker',
          'text_segment',
          'tactic',
          'explanation',
          'severity',
          'recommended_response',
        ],
      },
    },
    escape_plan: {
      type: Type.OBJECT,
      properties: {
        headline: {
          type: Type.STRING,
          description: 'Short protective action headline, e.g. STOP. DO NOT TRANSFER MONEY.',
        },
        steps: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
      required: ['headline', 'steps'],
    },
    safe_responses: {
      type: Type.OBJECT,
      properties: {
        calm: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        assertive: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
      required: ['calm', 'assertive'],
    },
    family_impersonation: {
      type: Type.OBJECT,
      properties: {
        detected: { type: Type.BOOLEAN },
        signals: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        verification_steps: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
      required: ['detected', 'signals', 'verification_steps'],
    },
  },
  required: [
    'risk_level',
    'risk_score',
    'scam_category',
    'summary',
    'evidence',
    'manipulation_tactics',
    'trust_gaps',
    'requested_action',
    'recommended_actions',
    'safe_response',
    'intervention_required',
    'confidence',
    'uncertainty_note',
    'psychological_profile',
    'timeline_events',
    'escape_plan',
    'safe_responses',
    'family_impersonation',
  ],
};

function sanitizeRiskLevel(val: unknown): RiskLevel {
  const upper = String(val || '').toUpperCase();
  if (upper === 'CRITICAL' || upper === 'HIGH' || upper === 'MEDIUM' || upper === 'LOW') {
    return upper;
  }
  return 'MEDIUM';
}

function sanitizeSeverity(val: unknown): SeverityLevel {
  const upper = String(val || '').toUpperCase();
  if (upper === 'HIGH' || upper === 'MEDIUM' || upper === 'LOW') {
    return upper;
  }
  return 'MEDIUM';
}

function sanitizeConfidence(val: unknown): ConfidenceLevel {
  const upper = String(val || '').toUpperCase();
  if (upper === 'HIGH' || upper === 'MEDIUM' || upper === 'LOW') {
    return upper;
  }
  return 'MEDIUM';
}

function findVerbatimMatch(quote: string, source: string): string {
  const trimmed = quote.trim();
  if (!trimmed) return '';
  if (source.includes(trimmed)) return trimmed;
  // Case-insensitive exact slice recovery so quotes remain strictly faithful to input text
  const lowerSource = source.toLowerCase();
  const lowerTrimmed = trimmed.toLowerCase();
  const idx = lowerSource.indexOf(lowerTrimmed);
  if (idx !== -1) {
    return source.slice(idx, idx + trimmed.length);
  }
  return '';
}

function validateAndNormalizeAnalysis(raw: Record<string, unknown>, transcript: string): ScamAnalysisResult {
  const risk_level = sanitizeRiskLevel(raw.risk_level);
  const rawScore = Number(raw.risk_score);
  const risk_score = Number.isFinite(rawScore)
    ? Math.max(0, Math.min(100, Math.round(rawScore)))
    : 50;

  const evidenceRaw = Array.isArray(raw.evidence) ? raw.evidence : [];
  const evidence = evidenceRaw
    .map((item: unknown) => {
      const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      const rawQuote = String(obj.quoted_text ?? '').trim();
      const matchedQuote = findVerbatimMatch(rawQuote, transcript);
      return {
        quoted_text: matchedQuote || rawQuote,
        tactic: String(obj.tactic ?? 'Suspicious Pattern').trim(),
        explanation: String(obj.explanation ?? '').trim(),
        severity: sanitizeSeverity(obj.severity),
        _verified: Boolean(matchedQuote),
      };
    })
    .filter((item) => item.quoted_text.length > 0 && item._verified)
    .map(({ _verified: _ignored, ...rest }) => rest);

  const tacticsRaw = Array.isArray(raw.manipulation_tactics) ? raw.manipulation_tactics : [];
  const manipulation_tactics = tacticsRaw
    .map((item: unknown) => {
      const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      return {
        name: String(obj.name ?? '').trim(),
        description: String(obj.description ?? '').trim(),
        intent: String(obj.intent ?? '').trim(),
      };
    })
    .filter((t) => t.name.length > 0);

  const trustGapsRaw = Array.isArray(raw.trust_gaps) ? raw.trust_gaps : [];
  const trust_gaps = trustGapsRaw
    .map((item: unknown) => {
      const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      return {
        claim: String(obj.claim ?? '').trim(),
        missing_verification: String(obj.missing_verification ?? '').trim(),
        how_to_verify_safely: String(obj.how_to_verify_safely ?? '').trim(),
      };
    })
    .filter((g) => g.claim.length > 0);

  const profileRaw = Array.isArray(raw.psychological_profile) ? raw.psychological_profile : [];
  const profileMap = new Map<PsychologicalTacticKey, PsychologicalProfileItem>();

  for (const item of profileRaw) {
    const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    const rawKey = String(obj.key ?? '').toUpperCase().trim() as PsychologicalTacticKey;
    if (!PSYCHOLOGICAL_ORDER.includes(rawKey)) continue;
    const rawQuote = String(obj.evidence_quote ?? '').trim();
    const verifiedQuote = findVerbatimMatch(rawQuote, transcript);
    const sevUpper = String(obj.severity ?? 'NONE').toUpperCase();
    const severity: PsychologicalProfileItem['severity'] =
      sevUpper === 'HIGH' || sevUpper === 'MEDIUM' || sevUpper === 'LOW' ? sevUpper : 'NONE';
    const detected = Boolean(obj.detected) && (verifiedQuote.length > 0 || severity !== 'NONE');

    profileMap.set(rawKey, {
      key: rawKey,
      label: PSYCHOLOGICAL_TACTIC_LABELS[rawKey],
      detected,
      severity: detected ? (severity === 'NONE' ? 'LOW' : severity) : 'NONE',
      evidence_quote: detected ? verifiedQuote : '',
      what_it_is: String(obj.what_it_is ?? '').trim(),
      scammer_goal: String(obj.scammer_goal ?? '').trim(),
      why_concerning: String(obj.why_concerning ?? '').trim(),
    });
  }

  const psychological_profile: PsychologicalProfileItem[] = PSYCHOLOGICAL_ORDER.map((key) => {
    const existing = profileMap.get(key);
    if (existing) return existing;
    return {
      key,
      label: PSYCHOLOGICAL_TACTIC_LABELS[key],
      detected: false,
      severity: 'NONE',
      evidence_quote: '',
      what_it_is: 'No clear indicator of this tactic was found in the provided text.',
      scammer_goal: 'Not observed in this excerpt.',
      why_concerning: 'Remain cautious if this pressure appears later in the conversation.',
    };
  });

  const timelineRaw = Array.isArray(raw.timeline_events) ? raw.timeline_events : [];
  const timeline_events = timelineRaw
    .map((item: unknown, idx: number) => {
      const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      const segmentRaw = String(obj.text_segment ?? '').trim();
      const verifiedSegment = findVerbatimMatch(segmentRaw, transcript) || segmentRaw;
      return {
        id: `evt-${idx + 1}`,
        order_label: String(obj.order_label ?? `Step ${idx + 1}`).trim(),
        speaker: String(obj.speaker ?? 'Caller / Sender').trim(),
        text_segment: verifiedSegment,
        tactic: String(obj.tactic ?? 'Conversation Segment').trim(),
        explanation: String(obj.explanation ?? '').trim(),
        severity: sanitizeSeverity(obj.severity),
        recommended_response: String(obj.recommended_response ?? '').trim(),
      };
    })
    .filter((e) => e.text_segment.length > 0);

  const escapeObj = (
    raw.escape_plan && typeof raw.escape_plan === 'object' ? raw.escape_plan : {}
  ) as Record<string, unknown>;
  const escapeSteps = Array.isArray(escapeObj.steps)
    ? escapeObj.steps.map((s) => String(s).trim()).filter(Boolean)
    : [];

  const responsesObj = (
    raw.safe_responses && typeof raw.safe_responses === 'object' ? raw.safe_responses : {}
  ) as Record<string, unknown>;
  const calmResponses = Array.isArray(responsesObj.calm)
    ? responsesObj.calm.map((s) => String(s).trim()).filter(Boolean)
    : [];
  const assertiveResponses = Array.isArray(responsesObj.assertive)
    ? responsesObj.assertive.map((s) => String(s).trim()).filter(Boolean)
    : [];

  const familyObj = (
    raw.family_impersonation && typeof raw.family_impersonation === 'object'
      ? raw.family_impersonation
      : {}
  ) as Record<string, unknown>;

  const recommended_actions = Array.isArray(raw.recommended_actions)
    ? raw.recommended_actions.map((a) => String(a).trim()).filter(Boolean)
    : [];

  const safe_response =
    String(raw.safe_response ?? '').trim() ||
    calmResponses[0] ||
    'I will verify this independently through an official channel before taking any action.';

  return {
    risk_level,
    risk_score,
    scam_category: String(raw.scam_category ?? 'Conversation Assessment').trim(),
    summary: String(raw.summary ?? 'Analysis completed.').trim(),
    evidence,
    manipulation_tactics,
    trust_gaps,
    requested_action: String(raw.requested_action ?? 'None clearly stated').trim(),
    recommended_actions:
      recommended_actions.length > 0
        ? recommended_actions
        : ['Pause before sharing any personal or financial details.', 'Verify independently using a trusted number.'],
    safe_response,
    intervention_required:
      typeof raw.intervention_required === 'boolean'
        ? raw.intervention_required
        : risk_level === 'HIGH' || risk_level === 'CRITICAL',
    confidence: sanitizeConfidence(raw.confidence),
    uncertainty_note:
      String(raw.uncertainty_note ?? '').trim() ||
      'AI assessment is an informational guide based solely on the provided text. Always verify independently.',
    psychological_profile,
    timeline_events,
    escape_plan: {
      headline:
        String(escapeObj.headline ?? '').trim() ||
        (risk_level === 'CRITICAL' || risk_level === 'HIGH'
          ? 'STOP. DO NOT SEND MONEY OR CODES.'
          : 'PAUSE AND VERIFY INDEPENDENTLY.'),
      steps:
        escapeSteps.length > 0
          ? escapeSteps
          : [
              'Pause any transfer or credential sharing immediately.',
              'Do not share OTPs, PINs, or remote-access permissions.',
              'End the conversation calmly if pressured or threatened.',
              'Verify the claim independently via an official number or trusted contact.',
            ],
    },
    safe_responses: {
      calm:
        calmResponses.length > 0
          ? calmResponses
          : [
              'I am going to pause here and verify this through an official number before doing anything.',
              'I do not handle urgent financial or identity requests over unexpected calls or messages.',
            ],
      assertive:
        assertiveResponses.length > 0
          ? assertiveResponses
          : [
              'I will not share OTPs, bank details, or transfer money. I am ending this conversation now.',
              'Do not contact me again with threats or demands. I will verify directly with the official organization.',
            ],
    },
    family_impersonation: {
      detected: Boolean(familyObj.detected),
      signals: Array.isArray(familyObj.signals)
        ? familyObj.signals.map((s) => String(s).trim()).filter(Boolean)
        : [],
      verification_steps: Array.isArray(familyObj.verification_steps)
        ? familyObj.verification_steps.map((s) => String(s).trim()).filter(Boolean)
        : [],
    },
  };
}

function formatGeminiError(err: unknown, fallbackMessage: string): { message: string; status: number } {
  const rawMsg = err instanceof Error ? err.message : fallbackMessage;
  if (rawMsg.includes('503') || rawMsg.includes('UNAVAILABLE') || rawMsg.includes('high demand')) {
    return {
      status: 503,
      message: 'The AI model is experiencing temporary high demand. Please try again in a few seconds.',
    };
  }
  if (rawMsg.includes('429') || rawMsg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'AI request rate limit reached. Please wait a moment and try again.',
    };
  }
  if (rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('403')) {
    return {
      status: 403,
      message: 'Please verify your Gemini API key in Settings > Secrets.',
    };
  }
  try {
    const parsed = JSON.parse(rawMsg) as { error?: { message?: string; code?: number } };
    if (parsed?.error?.message) {
      return {
        status: Number(parsed.error.code) || 502,
        message: parsed.error.message,
      };
    }
  } catch {
    // not JSON
  }
  return { status: 502, message: rawMsg || fallbackMessage };
}

function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('429') ||
    msg.includes('DEADLINE_EXCEEDED') ||
    msg.includes('ECONNRESET')
  );
}

async function withTransientRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (!isTransientError(err) || attempt === maxRetries) {
        throw err;
      }
      const delayMs = 650 * Math.pow(2, attempt) + Math.floor(Math.random() * 200);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastErr;
}

export async function analyzeConversation(
  transcript: string,
  modeHint?: string
): Promise<ScamAnalysisResult> {
  const ai = getClient();

  const systemInstruction = `You are INTERVENE, an ethical psychological fraud detection and victim-protection advisor.
Your job is to analyze suspicious conversations (call transcripts, WhatsApp chats, SMS, emails, or voice transcriptions) and help ordinary people—especially elderly people, students, and stressed users—understand manipulation tactics and protect themselves.

STRICT RULES:
1. EVIDENCE GROUNDING: Never invent or paraphrase quotes inside "quoted_text", "evidence_quote", or "text_segment". Every quote MUST be an exact verbatim substring copied from the user's provided text. If no clear quote exists for a tactic, leave "evidence_quote" empty and set "detected" to false.
2. NUANCE & CONTEXT: Never label a conversation fraudulent solely because it contains urgency (e.g., a coworker asking for slides before 4 PM, a legitimate doctor appointment reminder, or a genuine bank alert telling you NOT to share codes and to call the number on the back of your card). Weigh urgency alongside authority impersonation, secrecy/isolation, threats, unverified payment requests, OTP/remote-access demands, and trust gaps.
3. PLAIN ENGLISH: Write every explanation in calm, clear, jargon-free English. Explain what the tactic is, what the sender wants the person to believe/feel/do, and why it matters.
4. HONESTY & UNCERTAINTY: If the input is too short, missing context, or ambiguous, set confidence to LOW or MEDIUM and explain clearly in "uncertainty_note" what cannot be concluded from the text alone. Never present risk_score as a scientific probability.
5. REALISTIC CAPABILITIES: Never claim the website can terminate phone calls, verify a voice biometrically, or detect deepfakes definitively. Always recommend independent verification using an official website, app, or previously saved phone number.
6. TIMELINE SEGMENTS: Break the conversation into chronological segments. Only include clock timestamps (like "00:12") in "order_label" if explicit timestamps appear in the input text; otherwise use "Segment 1", "Segment 2", etc. Never fabricate timestamps.
7. PSYCHOLOGICAL PROFILE: Always return all 6 keys in "psychological_profile": FEAR, URGENCY, AUTHORITY, ISOLATION, EMOTIONAL_COERCION, FINANCIAL_PRESSURE.
8. FAMILY IMPERSONATION: Pay special attention if someone claims to be a relative/friend in an emergency asking for urgent money or secrecy. Set family_impersonation.detected = true when those signals appear.`;

  const userPrompt = modeHint
    ? `Context mode: ${modeHint}\n\nAnalyze the following conversation text:\n"""\n${transcript}\n"""`
    : `Analyze the following conversation text:\n"""\n${transcript}\n"""`;

  try {
    const response = await withTransientRetry(async () => {
      try {
        return await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: userPrompt,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: ANALYSIS_RESPONSE_SCHEMA,
            thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          },
        });
      } catch (primaryErr) {
        if (isTransientError(primaryErr)) {
          return await ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents: userPrompt,
            config: {
              systemInstruction,
              responseMimeType: 'application/json',
              responseSchema: ANALYSIS_RESPONSE_SCHEMA,
            },
          });
        }
        throw primaryErr;
      }
    });

    const rawText = response.text?.trim();
    if (!rawText) {
      throw new GeminiUpstreamError('Model returned an empty analysis response.');
    }

    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    return validateAndNormalizeAnalysis(parsed, transcript);
  } catch (err) {
    if (err instanceof GeminiConfigError || err instanceof GeminiUpstreamError) {
      throw err;
    }
    const { message, status } = formatGeminiError(err, 'Failed to analyze conversation.');
    throw new GeminiUpstreamError(message, status);
  }
}

export async function transcribeAudioFile(
  buffer: Buffer,
  mimeType: string
): Promise<{ transcript: string; hasTimestamps: boolean }> {
  const ai = getClient();
  const base64Audio = buffer.toString('base64');

  try {
    const response = await withTransientRetry(() =>
      ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: base64Audio,
              },
            },
            {
              text: 'Transcribe this audio recording verbatim into clear text. If distinct speakers are audible, prefix turns with "Caller:" or "Speaker 1:" / "Speaker 2:". Do not add commentary, analysis, or fabricated timestamps.',
            },
          ],
        },
      })
    );

    const transcript = (response.text ?? '').trim();
    if (!transcript) {
      throw new GeminiUpstreamError(
        'No speech could be transcribed from this audio file. Please check audio clarity or paste the transcript manually.',
        422
      );
    }

    return {
      transcript,
      hasTimestamps: false,
    };
  } catch (err) {
    if (err instanceof GeminiConfigError || err instanceof GeminiUpstreamError) {
      throw err;
    }
    const { message, status } = formatGeminiError(err, 'Audio transcription failed.');
    throw new GeminiUpstreamError(message, status);
  }
}

export async function generateAlternativeSafeResponses(params: {
  tone: 'calm' | 'assertive';
  scamCategory: string;
  requestedAction: string;
  summary: string;
  existingResponses: string[];
}): Promise<string[]> {
  const ai = getClient();

  const prompt = `Generate 3 fresh, distinct, ready-to-say phrases in a ${params.tone.toUpperCase()} tone for someone dealing with this situation:
Category: ${params.scamCategory}
What the caller is pushing for: ${params.requestedAction}
Summary: ${params.summary}

Avoid repeating these existing phrases:
${params.existingResponses.map((r) => `- ${r}`).join('\n')}

Requirements:
- Short, natural spoken sentences (1-2 sentences each) that a stressed or elderly person can easily read aloud or copy into chat.
- Firmly refuse sharing OTPs, PINs, remote access, or transferring money, and state intent to verify independently.
- If tone is "calm", keep it polite, steady, and de-escalating.
- If tone is "assertive", keep it clear, boundary-setting, and unambiguous about ending contact.`;

  try {
    const response = await withTransientRetry(async () => {
      try {
        return await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                phrases: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ['phrases'],
            },
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        });
      } catch (primaryErr) {
        if (isTransientError(primaryErr)) {
          return await ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents: prompt,
            config: {
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  phrases: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: ['phrases'],
              },
            },
          });
        }
        throw primaryErr;
      }
    });

    const parsed = JSON.parse((response.text ?? '{}').trim()) as { phrases?: unknown[] };
    const phrases = Array.isArray(parsed.phrases)
      ? parsed.phrases.map((p) => String(p).trim()).filter(Boolean)
      : [];

    if (phrases.length === 0) {
      throw new GeminiUpstreamError('Could not generate alternative phrases.');
    }
    return phrases;
  } catch (err) {
    if (err instanceof GeminiConfigError || err instanceof GeminiUpstreamError) {
      throw err;
    }
    const { message, status } = formatGeminiError(err, 'Safe response generation failed.');
    throw new GeminiUpstreamError(message, status);
  }
}

export async function generateGuidanceAudio(text: string): Promise<string> {
  const ttsAi = getTtsClient();

  try {
    const response = await withTransientRetry(() =>
      ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text,
                speechMetadata: {
                  style: 'Calm, steady, reassuring personal safety advisor speaking clearly at a gentle pace',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      })
    );

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new GeminiUpstreamError('No audio was returned by the speech synthesizer.');
    }
    return base64Audio;
  } catch (err) {
    if (err instanceof GeminiConfigError || err instanceof GeminiUpstreamError) {
      throw err;
    }
    const { message, status } = formatGeminiError(err, 'Spoken guidance synthesis failed.');
    throw new GeminiUpstreamError(message, status);
  }
}

export async function verifyClaimWithGoogleSearch(params: {
  query: string;
  context?: string;
}): Promise<{
  answer: string;
  sources: { title: string; uri: string }[];
}> {
  const ai = getClient();

  const prompt = params.context
    ? `Verify the following claim, official helpline, organization identity, or scam advisory using live Google Search results. Give a calm, factual, plain-English verification guide (do not invent unverified phone numbers).\n\nConversation context: ${params.context}\n\nVerification query: ${params.query}`
    : `Verify the following claim, official helpline, organization identity, or scam advisory using live Google Search results. Give a calm, factual, plain-English verification guide (do not invent unverified phone numbers).\n\nVerification query: ${params.query}`;

  try {
    const response = await withTransientRetry(async () => {
      try {
        return await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction:
              'You are INTERVENE Web Verification Advisor. Use Google Search results to help users check official contact numbers, government portals, RBI/bank advisories, and known scam patterns. Be clear, objective, and note if results are inconclusive.',
            tools: [{ googleSearch: {} }],
          },
        });
      } catch (primaryErr) {
        if (isTransientError(primaryErr)) {
          return await ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents: prompt,
            config: {
              systemInstruction:
                'You are INTERVENE Web Verification Advisor. Use Google Search results to help users check official contact numbers, government portals, RBI/bank advisories, and known scam patterns. Be clear, objective, and note if results are inconclusive.',
              tools: [{ googleSearch: {} }],
            },
          });
        }
        throw primaryErr;
      }
    });

    const answer =
      response.text?.trim() ||
      'No conclusive web summary was returned. Check the official source links directly.';

    const rawChunks = (response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? []) as Array<{
      web?: { uri?: string; title?: string };
    }>;

    const seen = new Set<string>();
    const sources: { title: string; uri: string }[] = [];
    for (const chunk of rawChunks) {
      const uri = chunk?.web?.uri?.trim();
      if (!uri || seen.has(uri)) continue;
      seen.add(uri);
      sources.push({
        title: chunk.web?.title?.trim() || uri,
        uri,
      });
    }

    return { answer, sources };
  } catch (err) {
    if (err instanceof GeminiConfigError || err instanceof GeminiUpstreamError) {
      throw err;
    }
    const { message, status } = formatGeminiError(err, 'Live web verification failed.');
    throw new GeminiUpstreamError(message, status);
  }
}

export async function findVerifiedPlacesWithMapsGrounding(params: {
  query: string;
  latitude?: number;
  longitude?: number;
}): Promise<{
  answerMarkdown: string;
  places: { title: string; uri: string; reviewSnippets: string[] }[];
}> {
  const ai = getClient();

  const hasCoords =
    typeof params.latitude === 'number' &&
    Number.isFinite(params.latitude) &&
    typeof params.longitude === 'number' &&
    Number.isFinite(params.longitude);

  const mapsConfig = {
    systemInstruction:
      'You are INTERVENE Location Verification Helper. Help users locate official in-person places (police stations, cybercrime units, bank branches) using Google Maps grounding. Remind users that this is informational guidance and for active cyber financial fraud in India they should call 1930 or visit cybercrime.gov.in directly.',
    tools: [{ googleMaps: {} }],
    ...(hasCoords
      ? {
          toolConfig: {
            retrievalConfig: {
              latLng: {
                latitude: params.latitude as number,
                longitude: params.longitude as number,
              },
            },
          },
        }
      : {}),
  };

  try {
    const response = await withTransientRetry(async () => {
      try {
        return await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: params.query,
          config: mapsConfig,
        });
      } catch (primaryErr) {
        if (isTransientError(primaryErr)) {
          return await ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents: params.query,
            config: mapsConfig,
          });
        }
        throw primaryErr;
      }
    });

    const answerMarkdown =
      response.text?.trim() ||
      'Use the Google Maps links below to verify official branches or local stations.';

    const rawChunks = (response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? []) as Array<{
      maps?: {
        uri?: string;
        title?: string;
        placeAnswerSources?: {
          reviewSnippets?: Array<{ text?: string } | string>;
        };
      };
    }>;

    const seen = new Set<string>();
    const places: { title: string; uri: string; reviewSnippets: string[] }[] = [];

    for (const chunk of rawChunks) {
      const uri = chunk?.maps?.uri?.trim();
      if (!uri || seen.has(uri)) continue;
      seen.add(uri);
      const snippetsRaw = chunk.maps?.placeAnswerSources?.reviewSnippets ?? [];
      const reviewSnippets = snippetsRaw
        .map((s) => (typeof s === 'string' ? s : s?.text ?? ''))
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 3);

      places.push({
        title: chunk.maps?.title?.trim() || 'View on Google Maps',
        uri,
        reviewSnippets,
      });
    }

    return { answerMarkdown, places };
  } catch (err) {
    if (err instanceof GeminiConfigError || err instanceof GeminiUpstreamError) {
      throw err;
    }
    const { message, status } = formatGeminiError(err, 'Maps place grounding failed.');
    throw new GeminiUpstreamError(message, status);
  }
}
