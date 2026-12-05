export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type SeverityLevel = 'LOW' | 'MEDIUM' | 'HIGH';
export type ConfidenceLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export type PsychologicalTacticKey =
  | 'FEAR'
  | 'URGENCY'
  | 'AUTHORITY'
  | 'ISOLATION'
  | 'EMOTIONAL_COERCION'
  | 'FINANCIAL_PRESSURE';

export interface EvidenceItem {
  quoted_text: string;
  tactic: string;
  explanation: string;
  severity: SeverityLevel;
}

export interface ManipulationTactic {
  name: string;
  description: string;
  intent: string;
}

export interface TrustGapItem {
  claim: string;
  missing_verification: string;
  how_to_verify_safely: string;
}

export interface PsychologicalProfileItem {
  key: PsychologicalTacticKey;
  label: string;
  detected: boolean;
  severity: 'NONE' | SeverityLevel;
  evidence_quote: string;
  what_it_is: string;
  scammer_goal: string;
  why_concerning: string;
}

export interface TimelineEventItem {
  id: string;
  order_label: string;
  speaker: string;
  text_segment: string;
  tactic: string;
  explanation: string;
  severity: SeverityLevel;
  recommended_response: string;
}

export interface EscapePlan {
  headline: string;
  steps: string[];
}

export interface SafeResponses {
  calm: string[];
  assertive: string[];
}

export interface FamilyImpersonationAnalysis {
  detected: boolean;
  signals: string[];
  verification_steps: string[];
}

export interface ScamAnalysisResult {
  risk_level: RiskLevel;
  risk_score: number;
  scam_category: string;
  summary: string;
  evidence: EvidenceItem[];
  manipulation_tactics: ManipulationTactic[];
  trust_gaps: TrustGapItem[];
  requested_action: string;
  recommended_actions: string[];
  safe_response: string;
  intervention_required: boolean;
  confidence: ConfidenceLevel;
  uncertainty_note: string;
  psychological_profile: PsychologicalProfileItem[];
  timeline_events: TimelineEventItem[];
  escape_plan: EscapePlan;
  safe_responses: SafeResponses;
  family_impersonation: FamilyImpersonationAnalysis;
}

export type InputSourceType = 'transcript' | 'audio_upload' | 'microphone' | 'demo' | 'family_check';

export interface SavedIncident {
  id: string;
  createdAt: string;
  sourceType: InputSourceType;
  transcriptSnippet: string;
  fullTranscript: string;
  isDemo: boolean;
  analysis: ScamAnalysisResult;
}

export interface SimulatorScenario {
  id: string;
  category: string;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  channel: string;
  fictionalCaller: string;
  setup: string;
  messages: {
    id: string;
    speaker: string;
    text: string;
    isSuspicious: boolean;
    tactic?: string;
    explanation?: string;
  }[];
  question: string;
  options: {
    id: string;
    label: string;
    isCorrect: boolean;
  }[];
  correctInterpretation: string;
  psychologicalTactic: string;
  redFlags: string[];
  safeResponse: string;
  explanation: string;
}

export interface GroundedWebSource {
  title: string;
  uri: string;
}

export interface SearchVerificationResult {
  answer: string;
  sources: GroundedWebSource[];
}

export interface GroundedMapsPlace {
  title: string;
  uri: string;
  reviewSnippets: string[];
}

export interface MapsGroundingResult {
  answerMarkdown: string;
  places: GroundedMapsPlace[];
}

export interface TrustedContactItem {
  id: string;
  name: string;
  relationship: string;
  preferredChannel: 'sms' | 'whatsapp' | 'email' | 'call';
  note: string;
}

export type AppPage =
  | 'landing'
  | 'dashboard'
  | 'analyze'
  | 'intervention'
  | 'simulator'
  | 'history'
  | 'safety';
