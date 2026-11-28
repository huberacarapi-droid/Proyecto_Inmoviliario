import { keepPreviousData, useQuery } from '@tanstack/react-query';
import clsx from 'clsx';
import { List, Map as MapIcon, Search, SlidersHorizontal, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiltersPanel } from '@/components/property/Filters';
import { PropertiesMap } from '@/components/property/Maps';
import { PropertyCard, PropertyCardSkeleton } from '@/components/property/PropertyCard';
import { AdBanner } from '@/components/property/Ads';
import { Button, EmptyState, Modal, Pagination } from '@/components/ui';
import { useFavorites } from '@/lib/hooks';
import { PropertiesApi } from '@/lib/services';
import type { SearchFilters } from '@/types';

const BOOL_KEYS = ['petsAllowed', 'hasGarage', 'furnished', 'verifiedOnly'];
const NUM_KEYS = ['minPrice', 'maxPrice', 'bedrooms', 'page'];

function parseParams(sp: URLSearchParams): SearchFilters {
  const f: Record<string, unknown> = {};
  sp.forEach((v, k) => {
    if (BOOL_KEYS.includes(k)) f[k] = v === 'true';
    else if (NUM_KEYS.includes(k)) f[k] = Number(v);
    else f[k] = v;
  });
  return f as SearchFilters;
}

export default function Explore() {
  const [sp, setSp] = useSearchParams();
  const filters = useMemo(() => parseParams(sp), [sp]);
  const [view, setView] = useState<'list' | 'map'>('list');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [q, setQ] = useState(filters.q ?? '');
  const fav = useFavorites();

  const setFilters = (f: SearchFilters) => {
    const next = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== false && v !== null) next.set(k, String(v));
    });
    setSp(next, { replace: true });
  };

  const list = useQuery({
    queryKey: ['search', filters],
    queryFn: () => PropertiesApi.search({ ...filters, limit: 12 }),
    placeholderData: keepPreviousData,
  });
  const pins = useQuery({
    queryKey: ['pins', { ...filters, page: undefined }],
    queryFn: () => PropertiesApi.map({ ...filters, page: undefined }),
    placeholderData: keepPreviousData,
  });

  const activeCount = Object.keys(filters).filter((k) => !['page', 'sort', 'q'].includes(k)).length;

  return (
    <div className="flex h-[calc(100dvh-8rem)] flex-col lg:h-[calc(100dvh-4rem)] lg:flex-row">
      {/* Panel lateral (escritorio) */}
      <aside className="hidden w-80 shrink-0 overflow-y-auto border-r border-slate-200 bg-white p-5 xl:block">
        <h2 className="mb-4 text-lg font-extrabold">Filtros</h2>
        <FiltersPanel value={filters} onChange={setFilters} onReset={() => setFilters({})} />
      </aside>

      {/* Lista */}
      <section className={clsx('flex min-h-0 flex-1 flex-col lg:max-w-[640px] 2xl:max-w-[760px]', view === 'map' && 'hidden lg:flex')}>
        <div className="space-y-3 border-b border-slate-200 bg-white p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setFilters({ ...filters, q: q || undefined, page: 1 });
            }}
            className="flex gap-2"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} className="input pl-10" placeholder="Buscar por zona, calle o palabra clave" />
            </div>
            <Button type="button" variant="outline" icon={SlidersHorizontal} className="xl:hidden" onClick={() => setFiltersOpen(true)}>
              {activeCount > 0 && <span className="rounded-full bg-brand-500 px-1.5 text-[10px] text-white">{activeCount}</span>}
            </Button>
          </form>
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-slate-500">
              <b className="text-navy-800">{list.data?.total ?? 0}</b> inmuebles encontrados
            </p>
            <select className="input w-auto py-1.5 text-xs" value={filters.sort ?? ''} onChange={(e) => setFilters({ ...filters, sort: e.target.value || undefined })}>
              <option value="">Destacados</option>
              <option value="recent">Más recientes</option>
              <option value="price_asc">Menor precio</option>
              <option value="price_desc">Mayor precio</option>
            </select>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          {list.isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2">{Array.from({ length: 6 }).map((_, i) => <PropertyCardSkeleton key={i} />)}</div>
          ) : list.data?.items.length ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                {list.data.items.map((p, i) => (
                  <div key={p.id} className="contents">
                    <PropertyCard property={p} active={activeId === p.id} onHover={setActiveId} favorite={fav.isFavorite(p.id)} onToggleFavorite={fav.toggle} />
                    {i === 3 && <AdBanner className="sm:col-span-2" />}
                  </div>
                ))}
              </div>
              <Pagination page={list.data.page} pages={list.data.pages} onChange={(page) => setFilters({ ...filters, page })} />
            </>
          ) : (
            <EmptyState icon={Search} title="Sin resultados" description="Prueba ampliar el presupuesto, quitar filtros o pregúntale al asistente IA." action={<Button variant="outline" onClick={() => setFilters({})}>Limpiar filtros</Button>} />
          )}
        </div>
      </section>

      {/* Mapa */}
      <section className={clsx('relative min-h-0 flex-1 p-0 lg:p-3', view === 'list' && 'hidden lg:block')}>
        <PropertiesMap pins={pins.data ?? []} activeId={activeId} onSelect={setActiveId} className="h-full w-full lg:rounded-2xl" />
      </section>

      {/* Conmutador móvil */}
      <button
        onClick={() => setView(view === 'list' ? 'map' : 'list')}
        className="fixed bottom-20 left-1/2 z-[1050] inline-flex -translate-x-1/2 items-center gap-2 rounded-full bg-navy-800 px-5 py-3 text-sm font-bold text-white shadow-lift lg:hidden"
      >
        {view === 'list' ? <><MapIcon className="h-4 w-4" /> Ver mapa</> : <><List className="h-4 w-4" /> Ver lista</>}
      </button>

      <Modal open={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filtros" footer={<Button onClick={() => setFiltersOpen(false)} icon={X}>Ver resultados</Button>}>
        <FiltersPanel value={filters} onChange={setFilters} onReset={() => setFilters({})} />
      </Modal>
    </div>
  );
}
