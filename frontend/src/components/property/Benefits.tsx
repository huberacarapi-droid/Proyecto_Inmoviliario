import { Footprints } from 'lucide-react';
import { PLACE_META } from '@/lib/constants';
import { distance } from '@/lib/format';
import type { Benefit, PlaceCategory } from '@/types';

/** Beneficios del entorno agrupados por categoría (análisis automático de la IA). */
export function BenefitsList({ benefits }: { benefits: Benefit[] }) {
  if (!benefits.length) {
    return <p className="text-sm text-slate-500">No se detectaron lugares de interés en un radio de 1,2 km.</p>;
  }
  const groups = benefits.reduce<Record<string, Benefit[]>>((acc, b) => {
    (acc[b.category] ??= []).push(b);
    return acc;
  }, {});
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {(Object.keys(groups) as PlaceCategory[]).map((cat) => {
        const M = PLACE_META[cat];
        return (
          <div key={cat} className="rounded-2xl border border-slate-200/70 bg-white p-4">
            <div className="mb-2 flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-lg" style={{ background: `${M.color}18`, color: M.color }}>
                <M.icon className="h-4 w-4" />
              </span>
              <span className="text-sm font-bold">{M.label}</span>
            </div>
            <ul className="space-y-1.5">
              {groups[cat].map((b) => (
                <li key={b.name} className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate text-slate-700">{b.name}</span>
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-slate-500">
                    <Footprints className="h-3 w-3" /> {b.walkMin} min · {distance(b.distanceM)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
