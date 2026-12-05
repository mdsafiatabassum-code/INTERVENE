import { useEffect, useRef, useState } from 'react';
import { Volume2, Square, Loader2 } from 'lucide-react';
import { fetchGuidanceAudioApi } from '../services/api.ts';

interface SpokenGuidanceButtonProps {
  text: string;
  label?: string;
  compact?: boolean;
}

export function SpokenGuidanceButton({
  text,
  label = 'Read Guidance Aloud',
  compact = false,
}: SpokenGuidanceButtonProps) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'playing'>('idle');
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      stopPlayback();
    };
  }, []);

  function stopPlayback() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setStatus('idle');
  }

  async function handleToggle() {
    if (status === 'playing' || status === 'loading') {
      stopPlayback();
      return;
    }

    setStatus('loading');
    try {
      const { audioBase64, mimeType } = await fetchGuidanceAudioApi(text);
      const audio = new Audio(`data:${mimeType};base64,${audioBase64}`);
      audioRef.current = audio;
      audio.onended = () => setStatus('idle');
      audio.onerror = () => {
        fallbackBrowserSpeech();
      };
      await audio.play();
      setStatus('playing');
    } catch {
      fallbackBrowserSpeech();
    }
  }

  function fallbackBrowserSpeech() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.92;
      utterance.pitch = 1.0;
      utterance.onend = () => setStatus('idle');
      utterance.onerror = () => setStatus('idle');
      setStatus('playing');
      window.speechSynthesis.speak(utterance);
    } else {
      setStatus('idle');
    }
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={status === 'playing' ? 'Stop spoken guidance' : label}
      className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/15 bg-white/5 text-sm font-medium text-[#F4F3EE] transition-colors hover:bg-white/10 whitespace-nowrap shrink-0 ${
        compact ? 'px-3.5 py-2' : 'px-4 py-2.5'
      }`}
    >
      {status === 'loading' ? (
        <Loader2 className="h-4 w-4 animate-spin text-[#C8F135]" aria-hidden="true" />
      ) : status === 'playing' ? (
        <Square className="h-4 w-4 text-[#C8F135]" aria-hidden="true" />
      ) : (
        <Volume2 className="h-4 w-4 text-[#C8F135]" aria-hidden="true" />
      )}
      <span>
        {status === 'loading' ? 'Preparing Audio...' : status === 'playing' ? 'Stop Audio' : label}
      </span>
    </button>
  );
}
