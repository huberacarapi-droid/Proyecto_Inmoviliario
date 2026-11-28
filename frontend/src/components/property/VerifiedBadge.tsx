import { ShieldCheck } from 'lucide-react';

export function VerifiedBadge({ compact }: { compact?: boolean }) {
  if (compact) {
    return (
      <span title="Propietario Verificado" className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
        <ShieldCheck className="h-3.5 w-3.5" /> Verificado
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
      <ShieldCheck className="h-4 w-4" /> Propietario Verificado
    </span>
  );
}
