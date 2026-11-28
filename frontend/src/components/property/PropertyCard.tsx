import clsx from 'clsx';
import { Bath, BedDouble, Box, Car, Heart, MapPin, PawPrint, Rotate3d, Ruler } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Img } from '@/components/ui';
import { MODALITY_LABEL, PLACE_META, TYPE_LABEL } from '@/lib/constants';
import { priceLabel } from '@/lib/format';
import type { PropertyCard as Card } from '@/types';
import { VerifiedBadge } from './VerifiedBadge';

interface Props {
  property: Card;
  to?: string;
  favorite?: boolean;
  onToggleFavorite?: (id: string) => void;
  compact?: boolean;
  active?: boolean;
  onHover?: (id: string | null) => void;
}

export function PropertyCard({ property: p, to, favorite, onToggleFavorite, compact, active, onHover }: Props) {
  return (
    <article
      onMouseEnter={() => onHover?.(p.id)}
      onMouseLeave={() => onHover?.(null)}
      className={clsx(
        'group relative overflow-hidden rounded-2xl border bg-white shadow-card transition hover:-translate-y-0.5 hover:shadow-lift',
        active ? 'border-cyan-500 ring-4 ring-cyan-500/15' : 'border-slate-200/70',
        compact && 'flex',
      )}
    >
      <Link to={to ?? `/app/inmueble/${p.id}`} className={clsx('block', compact && 'flex w-full')}>
        <div className={clsx('relative overflow-hidden bg-slate-100', compact ? 'h-auto w-32 shrink-0 sm:w-40' : 'aspect-[4/3]')}>
          <Img src={p.coverUrl} alt={p.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
          {!compact && (
            <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
              <span className={clsx('rounded-full px-2.5 py-1 text-[11px] font-bold text-white shadow', p.modality === 'ANTICRETICO' ? 'bg-cyan-600' : 'bg-navy-800')}>
                {MODALITY_LABEL[p.modality]}
              </span>
              {p.plan === 'MODEL3D' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-500 px-2.5 py-1 text-[11px] font-bold text-white shadow">
                  <Box className="h-3 w-3" /> 3D
                </span>
              )}
              {p.plan === 'TOUR360' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-navy-800 shadow">
                  <Rotate3d className="h-3 w-3" /> 360°
                </span>
              )}
            </div>
          )}
          {!compact && p.distanceKm !== undefined && (
            <span className="absolute bottom-3 left-3 rounded-full bg-navy-900/80 px-2 py-0.5 text-[11px] font-semibold text-white">
              a {p.distanceKm} km
            </span>
          )}
        </div>
        <div className={clsx('min-w-0 flex-1', compact ? 'p-3' : 'p-4')}>
          <div className="flex items-start justify-between gap-2">
            <p className={clsx('font-extrabold text-navy-900', compact ? 'text-base' : 'text-lg')}>
              {priceLabel(p.price, p.currency, p.modality)}
            </p>
            {p.owner?.isVerified && <VerifiedBadge compact />}
          </div>
          <h3 className="mt-0.5 line-clamp-1 text-sm font-semibold text-navy-700">{p.title}</h3>
          <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {TYPE_LABEL[p.propertyType]} · {p.zone}, {p.city}
            </span>
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-600">
            <span className="inline-flex items-center gap-1"><BedDouble className="h-3.5 w-3.5" />{p.bedrooms}</span>
            <span className="inline-flex items-center gap-1"><Bath className="h-3.5 w-3.5" />{p.bathrooms}</span>
            {p.areaM2 ? <span className="inline-flex items-center gap-1"><Ruler className="h-3.5 w-3.5" />{p.areaM2} m²</span> : null}
            {p.hasGarage && <span className="inline-flex items-center gap-1 text-cyan-700"><Car className="h-3.5 w-3.5" />Garaje</span>}
            {p.petsAllowed && <span className="inline-flex items-center gap-1 text-brand-600"><PawPrint className="h-3.5 w-3.5" />Mascotas</span>}
          </div>
          {!compact && p.benefitCategories?.length > 0 && (
            <div className="mt-3 flex items-center gap-1.5 border-t border-slate-100 pt-3">
              {p.benefitCategories.slice(0, 6).map((c) => {
                const M = PLACE_META[c];
                return (
                  <span key={c} title={M.label} className="grid h-7 w-7 place-items-center rounded-lg" style={{ background: `${M.color}14`, color: M.color }}>
                    <M.icon className="h-3.5 w-3.5" />
                  </span>
                );
              })}
              <span className="ml-auto text-[11px] font-medium text-slate-400">Entorno IA</span>
            </div>
          )}
        </div>
      </Link>
      {onToggleFavorite && (
        <button
          onClick={() => onToggleFavorite(p.id)}
          aria-label="Favorito"
          className={clsx(
            'absolute grid h-9 w-9 place-items-center rounded-full bg-white/95 shadow transition hover:scale-110',
            compact ? 'right-2 top-2 h-8 w-8' : 'right-3 top-3',
          )}
        >
          <Heart className={clsx('h-4 w-4', favorite ? 'fill-brand-500 text-brand-500' : 'text-navy-700')} />
        </button>
      )}
    </article>
  );
}

export function PropertyCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white">
      <div className="aspect-[4/3] animate-pulse bg-slate-200" />
      <div className="space-y-2 p-4">
        <div className="h-5 w-1/2 animate-pulse rounded bg-slate-200" />
        <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
        <div className="h-3 w-1/3 animate-pulse rounded bg-slate-200" />
      </div>
    </div>
  );
}
