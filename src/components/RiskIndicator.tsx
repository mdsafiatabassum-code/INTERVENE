import { AlertTriangle, CheckCircle2, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { RiskLevel, SeverityLevel } from '../types.ts';

export function RiskIndicator({ level }: { level: RiskLevel }) {
  switch (level) {
    case 'CRITICAL':
      return (
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-red-400">
          <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Critical Risk</span>
        </span>
      );
    case 'HIGH':
      return (
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-amber-400">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>High Risk</span>
        </span>
      );
    case 'MEDIUM':
      return (
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-amber-300">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Moderate Caution</span>
        </span>
      );
    case 'LOW':
      return (
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#C8F135]">
          <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Low Risk</span>
        </span>
      );
  }
}

export function SeverityText({ severity }: { severity: SeverityLevel | 'NONE' }) {
  if (severity === 'HIGH') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-400">
        <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
        High Pressure
      </span>
    );
  }
  if (severity === 'MEDIUM') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400">
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
        Moderate Pressure
      </span>
    );
  }
  if (severity === 'LOW') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C8F135]">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        Mild Signal
      </span>
    );
  }
  return <span className="text-xs font-medium text-[#7C7E85]">Not Detected</span>;
}
