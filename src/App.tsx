import { useEffect, useState } from 'react';
import type {
  AppPage,
  InputSourceType,
  SavedIncident,
  ScamAnalysisResult,
} from './types.ts';
import {
  clearAllIncidents,
  deleteIncidentById,
  loadIncidents,
  loadPrivacyPrefs,
  saveIncident,
  savePrivacyPrefs,
  type PrivacyPrefs,
} from './services/storage.ts';
import {
  clearCloudAnalysesApi,
  deleteCloudAnalysisApi,
  fetchCloudAnalysesApi,
  saveCloudAnalysisApi,
  syncCloudProfileApi,
  updateCloudPreferencesApi,
} from './services/api.ts';
import {
  deleteIncidentFromFirestore,
  saveIncidentToFirestore,
  syncUserProfileToFirestore,
} from './lib/firebase.ts';
import { useAuth } from './contexts/AuthContext.tsx';
import { TopNav } from './components/TopNav.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { DashboardPage, type AnalyzeTabPreset } from './components/DashboardPage.tsx';
import { AnalysisWorkspace } from './components/AnalysisWorkspace.tsx';
import { InterventionCenter } from './components/InterventionCenter.tsx';
import { SimulatorPage } from './components/SimulatorPage.tsx';
import { HistoryPage } from './components/HistoryPage.tsx';
import { SafetyCenterPage } from './components/SafetyCenterPage.tsx';
import { PanicBreakOverlay } from './components/PanicBreakOverlay.tsx';

function mergeIncidents(localList: SavedIncident[], cloudList: SavedIncident[]): SavedIncident[] {
  const seen: Record<string, SavedIncident> = {};
  for (const item of cloudList) {
    seen[item.id] = item;
  }
  for (const item of localList) {
    if (!seen[item.id]) {
      seen[item.id] = item;
    }
  }
  return Object.values(seen).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export default function App() {
  const { user, authReady, getIdToken } = useAuth();
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  const [currentPage, setCurrentPage] = useState<AppPage>('landing');
  const [analyzePreset, setAnalyzePreset] = useState<AnalyzeTabPreset>('text');
  const [autoTriggerDemo, setAutoTriggerDemo] = useState(false);

  const [currentTranscript, setCurrentTranscript] = useState('');
  const [currentAnalysis, setCurrentAnalysis] = useState<ScamAnalysisResult | null>(null);
  const [isCurrentDemo, setIsCurrentDemo] = useState(false);

  const [incidents, setIncidents] = useState<SavedIncident[]>([]);
  const [privacyPrefs, setPrivacyPrefs] = useState<PrivacyPrefs>(() => loadPrivacyPrefs());
  const [panicBreakOpen, setPanicBreakOpen] = useState(false);

  // Listen for Google Maps Platform Case A quota error event at top level
  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  // Load local incidents + merge signed-in account history
  useEffect(() => {
    let active = true;
    async function hydrate() {
      const localItems = await loadIncidents().catch(() => [] as SavedIncident[]);
      if (!active) return;

      if (!authReady || !user) {
        setIncidents(localItems);
        return;
      }

      try {
        const token = await getIdToken();
        if (!token || !active) {
          setIncidents(localItems);
          return;
        }
        const [profile, cloudItems] = await Promise.all([
          syncCloudProfileApi(token),
          fetchCloudAnalysesApi(token),
        ]);
        if (!active) return;
        const nextPref: PrivacyPrefs = { saveTranscriptText: profile.saveTranscriptText };
        setPrivacyPrefs(nextPref);
        savePrivacyPrefs(nextPref);
        setIncidents(mergeIncidents(localItems, cloudItems));
      } catch {
        if (active) {
          setIncidents(localItems);
        }
      }
    }

    void hydrate();
    return () => {
      active = false;
    };
  }, [authReady, user, getIdToken]);

  function navigateTo(page: AppPage) {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleStartAnalyze(preset: AnalyzeTabPreset) {
    setAnalyzePreset(preset);
    navigateTo('analyze');
  }

  function handleLaunchDemoAnalysis() {
    setAnalyzePreset('text');
    setAutoTriggerDemo(true);
    navigateTo('analyze');
  }

  async function handleAnalysisComplete(params: {
    transcript: string;
    analysis: ScamAnalysisResult;
    sourceType: InputSourceType;
    isDemo: boolean;
  }) {
    setCurrentTranscript(params.transcript);
    setCurrentAnalysis(params.analysis);
    setIsCurrentDemo(params.isDemo);

    const storedText = privacyPrefs.saveTranscriptText
      ? params.transcript
      : '[Transcript not saved per privacy preference]';

    const incident: SavedIncident = {
      id: `inc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      sourceType: params.sourceType,
      transcriptSnippet: storedText.slice(0, 180),
      fullTranscript: storedText,
      isDemo: params.isDemo,
      analysis: params.analysis,
    };

    await saveIncident(incident);
    setIncidents((prev) => mergeIncidents([incident, ...prev], []));

    if (user) {
      try {
        const token = await getIdToken();
        if (token) {
          await saveCloudAnalysisApi(token, incident);
        }
        await saveIncidentToFirestore(user, incident);
      } catch {
        // Keep local report intact even if account sync has a transient error
      }
    }
  }

  function handleViewIncident(incident: SavedIncident) {
    setCurrentTranscript(incident.fullTranscript);
    setCurrentAnalysis(incident.analysis);
    setIsCurrentDemo(incident.isDemo);
    setAnalyzePreset('text');
    navigateTo('analyze');
  }

  async function handleDeleteIncident(id: string) {
    await deleteIncidentById(id);
    setIncidents((prev) => prev.filter((item) => item.id !== id));

    if (user) {
      try {
        const token = await getIdToken();
        if (token) {
          await deleteCloudAnalysisApi(token, id);
        }
        await deleteIncidentFromFirestore(user, id);
      } catch {
        // Ignore transient background delete errors
      }
    }
  }

  async function handleClearAllIncidents() {
    const existingIds = incidents.map((i) => i.id);
    await clearAllIncidents();
    setIncidents([]);

    if (user) {
      try {
        const token = await getIdToken();
        if (token) {
          await clearCloudAnalysesApi(token);
        }
        await Promise.all(existingIds.map((id) => deleteIncidentFromFirestore(user, id)));
      } catch {
        // Ignore transient background clear errors
      }
    }
  }

  async function handleUpdatePrivacyPrefs(next: PrivacyPrefs) {
    setPrivacyPrefs(next);
    savePrivacyPrefs(next);

    if (user) {
      try {
        const token = await getIdToken();
        if (token) {
          await updateCloudPreferencesApi(token, next.saveTranscriptText);
        }
        await syncUserProfileToFirestore(user, next.saveTranscriptText);
      } catch {
        // Keep local preference updated
      }
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#0A0B0D] text-[#F4F3EE]">
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <TopNav
        currentPage={currentPage}
        onNavigate={navigateTo}
        onOpenPanicBreak={() => setPanicBreakOpen(true)}
      />

      <main className="flex-1">
        {currentPage === 'landing' && (
          <LandingPage
            onNavigate={navigateTo}
            onLaunchDemoAnalysis={handleLaunchDemoAnalysis}
            onOpenPanicBreak={() => setPanicBreakOpen(true)}
          />
        )}

        {currentPage === 'dashboard' && (
          <DashboardPage
            incidents={incidents}
            onStartAnalyze={handleStartAnalyze}
            onNavigate={navigateTo}
            onSelectIncident={handleViewIncident}
            onOpenPanicBreak={() => setPanicBreakOpen(true)}
          />
        )}

        {currentPage === 'analyze' && (
          <AnalysisWorkspace
            initialPreset={analyzePreset}
            currentTranscript={currentTranscript}
            currentAnalysis={currentAnalysis}
            isCurrentDemo={isCurrentDemo}
            autoTriggerDemo={autoTriggerDemo}
            onClearAutoTrigger={() => setAutoTriggerDemo(false)}
            onAnalysisComplete={handleAnalysisComplete}
            onOpenPanicBreak={() => setPanicBreakOpen(true)}
            onOpenInterventionCenter={() => navigateTo('intervention')}
          />
        )}

        {currentPage === 'intervention' && (
          <InterventionCenter
            analysis={currentAnalysis}
            onOpenPanicBreak={() => setPanicBreakOpen(true)}
          />
        )}

        {currentPage === 'simulator' && <SimulatorPage />}

        {currentPage === 'history' && (
          <HistoryPage
            incidents={incidents}
            privacyPrefs={privacyPrefs}
            onUpdatePrivacyPrefs={handleUpdatePrivacyPrefs}
            onViewIncident={handleViewIncident}
            onDeleteIncident={handleDeleteIncident}
            onClearAll={handleClearAllIncidents}
            onStartAnalyze={() => handleStartAnalyze('text')}
          />
        )}

        {currentPage === 'safety' && <SafetyCenterPage />}
      </main>

      <footer className="border-t border-white/10 bg-[#0A0B0D] py-8">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-4 text-xs text-[#8E9199] sm:flex-row sm:items-center sm:px-6">
          <div>
            <span className="font-display font-semibold text-[#F4F3EE]">INTERVENE</span>
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span>
              Detect manipulation. Break the pressure. Informational safety guidance—always verify
              independently.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => navigateTo('analyze')}
              className="hover:text-[#F4F3EE]"
            >
              Analyze
            </button>
            <button
              type="button"
              onClick={() => navigateTo('intervention')}
              className="hover:text-[#F4F3EE]"
            >
              Intervention
            </button>
            <button
              type="button"
              onClick={() => navigateTo('simulator')}
              className="hover:text-[#F4F3EE]"
            >
              Simulator
            </button>
            <button
              type="button"
              onClick={() => navigateTo('safety')}
              className="hover:text-[#F4F3EE]"
            >
              Safety Center (1930)
            </button>
          </div>
        </div>
      </footer>

      <PanicBreakOverlay
        isOpen={panicBreakOpen}
        analysis={currentAnalysis}
        onClose={() => setPanicBreakOpen(false)}
        onOpenTrustedContact={() => navigateTo('intervention')}
        onOpenSafetyCenter={() => navigateTo('safety')}
      />
    </div>
  );
}
