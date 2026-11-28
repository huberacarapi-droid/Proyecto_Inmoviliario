import clsx from 'clsx';
import { Car, PawPrint, RotateCcw, ShieldCheck, Sofa } from 'lucide-react';
import { Button, Select } from '@/components/ui';
import { MODALITY_LABEL, PLACE_META, TYPE_LABEL, ZONES } from '@/lib/constants';
import type { Modality, PlaceCategory, PropertyType, SearchFilters } from '@/types';

export function FiltersPanel({
  value,
  onChange,
  onReset,
}: {
  value: SearchFilters;
  onChange: (f: SearchFilters) => void;
  onReset: () => void;
}) {
  const set = (patch: Partial<SearchFilters>) => onChange({ ...value, ...patch, page: 1 });
  const toggles: { key: keyof SearchFilters; label: string; icon: typeof Car }[] = [
    { key: 'petsAllowed', label: 'Acepta mascotas', icon: PawPrint },
    { key: 'hasGarage', label: 'Con garaje', icon: Car },
    { key: 'furnished', label: 'Amoblado', icon: Sofa },
    { key: 'verifiedOnly', label: 'Solo verificados', icon: ShieldCheck },
  ];
  return (
    <div className="space-y-5">
      <div>
        <p className="label">Modalidad</p>
        <div className="grid grid-cols-3 gap-2">
          {[undefined, 'ALQUILER', 'ANTICRETICO'].map((m) => (
            <button
              key={m ?? 'all'}
              onClick={() => set({ modality: m as Modality | undefined, currency: m === 'ANTICRETICO' ? 'USD' : m === 'ALQUILER' ? 'BOB' : undefined })}
              className={clsx('chip justify-center py-2', value.modality === m && 'chip-active')}
            >
              {m ? MODALITY_LABEL[m as Modality] : 'Todas'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Select label="Tipo" value={value.propertyType ?? ''} onChange={(e) => set({ propertyType: (e.target.value || undefined) as PropertyType })}>
          <option value="">Todos</option>
          {Object.entries(TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
        <Select label="Dormitorios" value={value.bedrooms ?? ''} onChange={(e) => set({ bedrooms: e.target.value ? Number(e.target.value) : undefined })}>
          <option value="">Cualquiera</option>
          {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}+</option>)}
        </Select>
      </div>

      <Select label="Zona" value={value.zone ?? ''} onChange={(e) => set({ zone: e.target.value || undefined })}>
        <option value="">Todas las zonas</option>
        <option value="Zona Sur">Zona Sur (todas)</option>
        <optgroup label="La Paz">
          {ZONES.filter((z) => z.city === 'La Paz').map((z) => <option key={z.name}>{z.name}</option>)}
        </optgroup>
        <optgroup label="El Alto">
          {ZONES.filter((z) => z.city === 'El Alto').map((z) => <option key={z.name}>{z.name}</option>)}
        </optgroup>
      </Select>

      <div>
        <p className="label">Presupuesto {value.currency === 'USD' ? '($us)' : '(Bs)'}</p>
        <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
          <input className="input" type="number" min={0} placeholder="Mín." value={value.minPrice ?? ''} onChange={(e) => set({ minPrice: e.target.value ? Number(e.target.value) : undefined })} />
          <input className="input" type="number" min={0} placeholder="Máx." value={value.maxPrice ?? ''} onChange={(e) => set({ maxPrice: e.target.value ? Number(e.target.value) : undefined })} />
          <select className="input w-20" value={value.currency ?? 'BOB'} onChange={(e) => set({ currency: e.target.value as 'BOB' | 'USD' })}>
            <option value="BOB">Bs</option>
            <option value="USD">$us</option>
          </select>
        </div>
      </div>

      <div>
        <p className="label">Preferencias</p>
        <div className="grid grid-cols-2 gap-2">
          {toggles.map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => set({ [key]: !value[key] || undefined } as Partial<SearchFilters>)} className={clsx('chip justify-start py-2', value[key] && 'chip-active')}>
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="label">Cerca de</p>
        <div className="flex flex-wrap gap-2">
          {(['UNIVERSITY', 'SCHOOL', 'HEALTH', 'CABLE_CAR', 'TRANSPORT', 'MARKET'] as PlaceCategory[]).map((c) => {
            const M = PLACE_META[c];
            return (
              <button key={c} onClick={() => set({ nearCategory: value.nearCategory === c ? undefined : c })} className={clsx('chip', value.nearCategory === c && 'chip-active')}>
                <M.icon className="h-3.5 w-3.5" /> {M.label}
              </button>
            );
          })}
        </div>
      </div>

      <Button variant="ghost" size="sm" icon={RotateCcw} onClick={onReset}>
        Limpiar filtros
      </Button>
    </div>
  );
}
