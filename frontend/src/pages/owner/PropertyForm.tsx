import { useMutation, useQuery } from '@tanstack/react-query';
import clsx from 'clsx';
import {
  ArrowLeft,
  ArrowRight,
  Bath,
  BedDouble,
  Box,
  Car,
  Check,
  ImagePlus,
  Layers,
  Loader2,
  MapPin,
  PawPrint,
  Rotate3d,
  Save,
  Sofa,
  Sparkles,
  Trash2,
  Wand2,
  Zap,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate, useParams } from 'react-router-dom';
import { BenefitsList } from '@/components/property/Benefits';
import { FloorPlan, Model3DViewer } from '@/components/property/Immersive';
import { LocationPicker } from '@/components/property/Maps';
import { Button, Img, Input, PageHeader, PageLoader, Select, Textarea, Toggle } from '@/components/ui';
import { errorMessage, uploadFile } from '@/lib/api';
import { AMENITIES, MEDIA_LABEL, TYPE_LABEL, ZONES } from '@/lib/constants';
import { money } from '@/lib/format';
import { AiApi, PlacesApi, PropertiesApi } from '@/lib/services';
import type { Benefit, Currency, MediaItem, MediaType, Modality, Plan, PlanInfo, PriceSuggestion, PropertyType } from '@/types';

interface FormState {
  title: string;
  description: string;
  modality: Modality;
  propertyType: PropertyType;
  price: string;
  currency: Currency;
  city: 'La Paz' | 'El Alto';
  zone: string;
  address: string;
  latitude: number;
  longitude: number;
  bedrooms: number;
  bathrooms: number;
  areaM2: string;
  floor: string;
  petsAllowed: boolean;
  hasGarage: boolean;
  furnished: boolean;
  servicesIncluded: boolean;
  amenities: string[];
  plan: Plan;
  media: MediaItem[];
}

const EMPTY: FormState = {
  title: '', description: '', modality: 'ALQUILER', propertyType: 'DEPARTAMENTO', price: '', currency: 'BOB',
  city: 'La Paz', zone: 'Sopocachi', address: '', latitude: -16.51, longitude: -68.127,
  bedrooms: 2, bathrooms: 1, areaM2: '', floor: '', petsAllowed: false, hasGarage: false, furnished: false,
  servicesIncluded: false, amenities: [], plan: 'SIMPLE', media: [],
};

const STEPS = [
  { title: 'Datos básicos', icon: Sparkles },
  { title: 'Ubicación', icon: MapPin },
  { title: 'Características', icon: BedDouble },
  { title: 'Fotos y visualización', icon: ImagePlus },
];

function Counter({ label, icon: Icon, value, onChange, min = 0, max = 10 }: { label: string; icon: typeof Bath; value: number; onChange: (v: number) => void; min?: number; max?: number }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3">
      <span className="flex items-center gap-2 text-sm font-semibold"><Icon className="h-4 w-4 text-cyan-600" />{label}</span>
      <span className="flex items-center gap-3">
        <button type="button" onClick={() => onChange(Math.max(min, value - 1))} className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 font-bold hover:bg-slate-50">−</button>
        <span className="w-5 text-center font-bold">{value}</span>
        <button type="button" onClick={() => onChange(Math.min(max, value + 1))} className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 font-bold hover:bg-slate-50">+</button>
      </span>
    </div>
  );
}

export default function PropertyForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id;
  const [step, setStep] = useState(0);
  const [f, setF] = useState<FormState>(EMPTY);
  const [suggestion, setSuggestion] = useState<PriceSuggestion | null>(null);
  const [benefits, setBenefits] = useState<Benefit[]>([]);
  const [uploading, setUploading] = useState<MediaType | null>(null);
  const [preview3d, setPreview3d] = useState(false);
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const set = (patch: Partial<FormState>) => setF((s) => ({ ...s, ...patch }));

  const plans = useQuery({ queryKey: ['plans'], queryFn: PropertiesApi.plans });
  const existing = useQuery({ queryKey: ['edit-property', id], queryFn: () => PropertiesApi.getForEdit(id!), enabled: isEdit });

  useEffect(() => {
    const p = existing.data;
    if (!p) return;
    setF({
      title: p.title, description: p.description, modality: p.modality, propertyType: p.propertyType, price: String(p.price),
      currency: p.currency, city: p.city as 'La Paz' | 'El Alto', zone: p.zone, address: p.address, latitude: p.latitude,
      longitude: p.longitude, bedrooms: p.bedrooms, bathrooms: p.bathrooms, areaM2: p.areaM2 ? String(p.areaM2) : '',
      floor: p.floor != null ? String(p.floor) : '', petsAllowed: p.petsAllowed, hasGarage: p.hasGarage, furnished: p.furnished,
      servicesIncluded: p.servicesIncluded, amenities: p.amenities ?? [], plan: p.plan,
      media: (p.media ?? []).map((m) => ({ type: m.type, url: m.url, caption: m.caption })),
    });
    setBenefits(p.nearbyBenefits ?? []);
  }, [existing.data]);

  // Análisis de entorno al mover el pin
  useEffect(() => {
    if (step !== 1) return;
    const t = setTimeout(() => {
      PlacesApi.nearby(f.latitude, f.longitude).then(setBenefits).catch(() => undefined);
    }, 500);
    return () => clearTimeout(t);
  }, [f.latitude, f.longitude, step]);

  const priceMut = useMutation({
    mutationFn: () =>
      AiApi.price({
        zone: f.zone, modality: f.modality, propertyType: f.propertyType, bedrooms: f.bedrooms,
        areaM2: f.areaM2 ? Number(f.areaM2) : undefined, hasGarage: f.hasGarage, furnished: f.furnished, currency: f.currency,
      }),
    onSuccess: setSuggestion,
    onError: (e) => toast.error(errorMessage(e)),
  });

  const save = useMutation({
    mutationFn: () => {
      const body = {
        ...f,
        price: Number(f.price),
        areaM2: f.areaM2 ? Number(f.areaM2) : undefined,
        floor: f.floor !== '' ? Number(f.floor) : undefined,
      };
      return isEdit ? PropertiesApi.update(id!, body) : PropertiesApi.create(body);
    },
    onSuccess: (p) => {
      toast.success(isEdit ? 'Cambios guardados' : 'Inmueble registrado');
      navigate(p.status === 'ACTIVE' ? '/owner/inmuebles' : `/owner/inmuebles/${p.id}/publicar`);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const planInfo: PlanInfo | undefined = plans.data?.find((p) => p.code === f.plan);
  const count = (t: MediaType) => f.media.filter((m) => m.type === t).length;
  const limits: Record<MediaType, number> = {
    PHOTO: planInfo?.maxPhotos ?? 8,
    PANORAMA: planInfo?.maxPanoramas ?? 0,
    FLOOR_PLAN: planInfo?.floorPlan ? 1 : 0,
    MODEL_3D: planInfo?.model3d ? 1 : 0,
  };

  const validate = (s: number): string | null => {
    if (s === 0) {
      if (f.title.trim().length < 8) return 'El título debe tener al menos 8 caracteres';
      if (f.description.trim().length < 20) return 'Describe el inmueble con al menos 20 caracteres';
      if (!Number(f.price) || Number(f.price) <= 0) return 'Ingresa un precio válido';
    }
    if (s === 1 && f.address.trim().length < 4) return 'Ingresa la dirección del inmueble';
    if (s === 3 && count('PHOTO') === 0) return 'Sube al menos una foto';
    return null;
  };
  const next = () => {
    const err = validate(step);
    if (err) return toast.error(err);
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const onFiles = async (type: MediaType, files: FileList | null) => {
    if (!files?.length) return;
    const room = limits[type] - count(type);
    if (room <= 0) return toast.error(`Tu plan permite ${limits[type]} archivo(s) de tipo ${MEDIA_LABEL[type]}`);
    setUploading(type);
    try {
      const added: MediaItem[] = [];
      for (const file of Array.from(files).slice(0, room)) {
        const r = await uploadFile(file);
        if (r.url) added.push({ type, url: r.url, caption: type === 'PANORAMA' ? file.name.replace(/\.[^.]+$/, '') : undefined });
      }
      set({ media: [...f.media, ...added] });
      toast.success(`${added.length} archivo(s) subido(s)`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setUploading(null);
    }
  };

  if (isEdit && existing.isLoading) return <PageLoader />;

  const MediaBlock = ({ type, title, hint, accept, icon: Icon }: { type: MediaType; title: string; hint: string; accept: string; icon: typeof Rotate3d }) => {
    const disabled = limits[type] === 0;
    const items = f.media.filter((m) => m.type === type);
    return (
      <div className={clsx('rounded-2xl border p-4', disabled ? 'border-dashed border-slate-200 bg-slate-50' : 'border-slate-200 bg-white')}>
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Icon className={clsx('h-5 w-5', disabled ? 'text-slate-300' : 'text-cyan-600')} />
            <div>
              <p className="text-sm font-bold">{title} <span className="font-medium text-slate-400">({items.length}/{limits[type]})</span></p>
              <p className="text-xs text-slate-500">{disabled ? 'No incluido en tu plan actual' : hint}</p>
            </div>
          </div>
          {!disabled && (
            <>
              <input ref={(el) => { fileRefs.current[type] = el; }} type="file" accept={accept} multiple={type === 'PHOTO' || type === 'PANORAMA'} hidden onChange={(e) => { onFiles(type, e.target.files); e.target.value = ''; }} />
              <Button size="sm" variant="outline" icon={uploading === type ? Loader2 : ImagePlus} disabled={!!uploading || items.length >= limits[type]} onClick={() => fileRefs.current[type]?.click()}>
                Subir
              </Button>
            </>
          )}
        </div>
        {items.length > 0 && (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {items.map((m) => (
              <div key={m.url} className="group relative aspect-square overflow-hidden rounded-xl bg-slate-100">
                {type === 'MODEL_3D' ? (
                  <div className="grid h-full place-items-center text-xs font-semibold text-slate-500"><Box className="h-6 w-6" />.glb</div>
                ) : (
                  <Img src={m.url} className="h-full w-full object-cover" />
                )}
                {type === 'PHOTO' && f.media.find((x) => x.type === 'PHOTO')?.url === m.url && (
                  <span className="absolute left-1.5 top-1.5 rounded-full bg-brand-500 px-2 py-0.5 text-[10px] font-bold text-white">Portada</span>
                )}
                <button type="button" onClick={() => set({ media: f.media.filter((x) => x !== m) })} className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-white/95 text-red-600 opacity-100 shadow sm:opacity-0 sm:group-hover:opacity-100" aria-label="Quitar">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-5xl animate-fade-in">
      <PageHeader title={isEdit ? 'Editar inmueble' : 'Registrar inmueble'} subtitle="Completa los pasos; puedes guardar y publicar después" />

      {/* Stepper */}
      <ol className="mb-6 grid grid-cols-4 gap-2">
        {STEPS.map((s, i) => (
          <li key={s.title}>
            <button type="button" onClick={() => (i < step || !validate(step)) && setStep(i)} className="w-full text-left">
              <div className={clsx('h-1.5 rounded-full', i <= step ? 'bg-brand-500' : 'bg-slate-200')} />
              <p className={clsx('mt-2 hidden items-center gap-1.5 text-xs font-bold sm:flex', i <= step ? 'text-navy-800' : 'text-slate-400')}>
                {i < step ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <s.icon className="h-3.5 w-3.5" />} {s.title}
              </p>
            </button>
          </li>
        ))}
      </ol>
      <p className="mb-4 text-sm font-bold text-navy-700 sm:hidden">Paso {step + 1} de 4 · {STEPS[step].title}</p>

      <div className="card p-5 sm:p-7">
        {step === 0 && (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              {(['ALQUILER', 'ANTICRETICO'] as Modality[]).map((m) => (
                <button key={m} type="button" onClick={() => set({ modality: m, currency: m === 'ANTICRETICO' ? 'USD' : 'BOB' })} className={clsx('rounded-2xl border-2 p-4 text-left transition', f.modality === m ? 'border-brand-500 bg-brand-50/50' : 'border-slate-200')}>
                  <p className="font-bold">{m === 'ALQUILER' ? 'Alquiler' : 'Anticrético'}</p>
                  <p className="text-xs text-slate-500">{m === 'ALQUILER' ? 'Pago mensual' : 'Monto único devuelto al finalizar'}</p>
                </button>
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Select label="Tipo de inmueble" value={f.propertyType} onChange={(e) => set({ propertyType: e.target.value as PropertyType })}>
                {Object.entries(TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </Select>
              <div>
                <label className="label">Precio</label>
                <div className="flex gap-2">
                  <input className="input" type="number" min={1} value={f.price} onChange={(e) => set({ price: e.target.value })} placeholder={f.modality === 'ALQUILER' ? '2500' : '30000'} />
                  <select className="input w-24" value={f.currency} onChange={(e) => set({ currency: e.target.value as Currency })}>
                    <option value="BOB">Bs</option>
                    <option value="USD">$us</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-cyan-200 bg-gradient-to-r from-cyan-50 to-white p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <Wand2 className="h-6 w-6 text-cyan-600" />
                <div className="flex-1">
                  <p className="text-sm font-bold">Sugerencia de precio con IA</p>
                  <p className="text-xs text-slate-500">Basada en inmuebles comparables de {f.zone}. Ajusta zona y características para mayor precisión.</p>
                </div>
                <Button size="sm" variant="secondary" loading={priceMut.isPending} onClick={() => priceMut.mutate()}>Calcular</Button>
              </div>
              {suggestion && (
                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  {[['Mínimo', suggestion.min], ['Recomendado', suggestion.suggested], ['Máximo', suggestion.max]].map(([l, v], i) => (
                    <button key={l as string} type="button" onClick={() => set({ price: String(v), currency: suggestion.currency })} className={clsx('rounded-xl p-3 transition hover:ring-2 hover:ring-cyan-400', i === 1 ? 'bg-navy-800 text-white' : 'bg-white')}>
                      <p className={clsx('text-[11px] font-semibold', i === 1 ? 'text-cyan-200' : 'text-slate-500')}>{l}</p>
                      <p className="font-extrabold">{money(v as number, suggestion.currency)}</p>
                    </button>
                  ))}
                  <p className="col-span-3 mt-1 text-[11px] text-slate-500">{suggestion.explanation} Toca un valor para usarlo.</p>
                </div>
              )}
            </div>
            <Input label="Título del anuncio" value={f.title} maxLength={140} onChange={(e) => set({ title: e.target.value })} placeholder="Ej: Departamento luminoso a 2 cuadras de la Plaza Abaroa" />
            <Textarea label="Descripción" value={f.description} maxLength={4000} rows={6} onChange={(e) => set({ description: e.target.value })} placeholder="Describe ambientes, iluminación, servicios, reglas de convivencia, requisitos…" hint={`${f.description.length}/4000`} />
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <Select label="Ciudad" value={f.city} onChange={(e) => {
                const city = e.target.value as 'La Paz' | 'El Alto';
                const z = ZONES.find((x) => x.city === city)!;
                set({ city, zone: z.name, latitude: z.lat, longitude: z.lng });
              }}>
                <option>La Paz</option>
                <option>El Alto</option>
              </Select>
              <Select label="Zona" value={f.zone} onChange={(e) => {
                const z = ZONES.find((x) => x.name === e.target.value)!;
                set({ zone: z.name, latitude: z.lat, longitude: z.lng });
              }}>
                {ZONES.filter((z) => z.city === f.city).map((z) => <option key={z.name}>{z.name}</option>)}
              </Select>
              <Input label="Dirección" value={f.address} onChange={(e) => set({ address: e.target.value })} placeholder="Calle, número, referencia" />
            </div>
            <div>
              <p className="label">Ubica el inmueble en el mapa</p>
              <p className="mb-2 text-xs text-slate-500">Toca el mapa o arrastra el pin. La dirección exacta solo se muestra a usuarios que desbloquean el contacto.</p>
              <div className="overflow-hidden rounded-2xl border border-slate-200">
                <LocationPicker lat={f.latitude} lng={f.longitude} onChange={(lat, lng) => set({ latitude: lat, longitude: lng })} className="h-80 w-full" />
              </div>
            </div>
            <div>
              <p className="mb-3 flex items-center gap-2 text-sm font-bold"><Sparkles className="h-4 w-4 text-cyan-500" /> Beneficios del entorno detectados por la IA</p>
              <BenefitsList benefits={benefits} />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <Counter label="Dormitorios" icon={BedDouble} value={f.bedrooms} onChange={(v) => set({ bedrooms: v })} />
              <Counter label="Baños" icon={Bath} value={f.bathrooms} onChange={(v) => set({ bathrooms: v })} />
              <Input label="Superficie (m²)" type="number" min={1} value={f.areaM2} onChange={(e) => set({ areaM2: e.target.value })} placeholder="80" />
              <Input label="Piso" type="number" value={f.floor} onChange={(e) => set({ floor: e.target.value })} placeholder="3" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Toggle checked={f.petsAllowed} onChange={(v) => set({ petsAllowed: v })} label="Acepta mascotas" description="Filtro muy buscado por familias" icon={PawPrint} />
              <Toggle checked={f.hasGarage} onChange={(v) => set({ hasGarage: v })} label="Garaje / parqueo" icon={Car} />
              <Toggle checked={f.furnished} onChange={(v) => set({ furnished: v })} label="Amoblado" icon={Sofa} />
              <Toggle checked={f.servicesIncluded} onChange={(v) => set({ servicesIncluded: v })} label="Servicios incluidos" description="Agua, luz, gas, internet" icon={Zap} />
            </div>
            <div>
              <p className="label">Comodidades</p>
              <div className="flex flex-wrap gap-2">
                {AMENITIES.map((a) => (
                  <button key={a} type="button" onClick={() => set({ amenities: f.amenities.includes(a) ? f.amenities.filter((x) => x !== a) : [...f.amenities, a] })} className={clsx('chip', f.amenities.includes(a) && 'chip-active')}>
                    {f.amenities.includes(a) && <Check className="h-3.5 w-3.5" />} {a}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div>
              <p className="label">Plan de publicación</p>
              <div className="grid gap-3 md:grid-cols-3">
                {plans.data?.map((p) => (
                  <button key={p.code} type="button" onClick={() => set({ plan: p.code })} className={clsx('relative rounded-2xl border-2 p-4 text-left transition', f.plan === p.code ? 'border-brand-500 bg-brand-50/40' : 'border-slate-200 hover:border-slate-300')}>
                    {p.featured && <span className="absolute -top-2.5 right-3 rounded-full bg-brand-500 px-2 py-0.5 text-[10px] font-bold text-white">Destacado</span>}
                    <p className="font-bold">{p.name}</p>
                    <p className="text-xl font-extrabold text-navy-900">Bs {p.price} <span className="text-xs font-medium text-slate-500">/ {p.days} días</span></p>
                    <ul className="mt-2 space-y-1 text-xs text-slate-600">{p.features.slice(0, 3).map((x) => <li key={x} className="flex gap-1.5"><Check className="h-3.5 w-3.5 text-emerald-500" />{x}</li>)}</ul>
                  </button>
                ))}
              </div>
            </div>
            <MediaBlock type="PHOTO" title="Fotos" hint="JPG, PNG o WEBP. La primera será la portada." accept="image/*" icon={ImagePlus} />
            <MediaBlock type="PANORAMA" title="Fotos 360°" hint="Imágenes equirectangulares (2:1) tomadas con el modo panorámico/360° del celular." accept="image/*" icon={Rotate3d} />
            <MediaBlock type="FLOOR_PLAN" title="Plano del sitio" hint="Opcional: si no subes uno, generamos un plano esquemático automático." accept="image/*" icon={Layers} />
            <MediaBlock type="MODEL_3D" title="Modelo 3D" hint="Opcional: archivo .glb. Sin archivo generamos una maqueta 3D a partir del plano." accept=".glb,.gltf" icon={Box} />

            {(planInfo?.floorPlan || planInfo?.model3d) && (
              <div className="rounded-2xl border border-slate-200 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-sm font-bold">Vista previa generada automáticamente</p>
                  {planInfo?.model3d && <Button size="sm" variant="ghost" onClick={() => setPreview3d((v) => !v)}>{preview3d ? 'Ver plano 2D' : 'Ver modelo 3D'}</Button>}
                </div>
                {preview3d && planInfo?.model3d ? (
                  <Model3DViewer bedrooms={f.bedrooms} bathrooms={f.bathrooms} areaM2={Number(f.areaM2) || undefined} type={f.propertyType} modelUrl={f.media.find((m) => m.type === 'MODEL_3D')?.url} className="h-80" />
                ) : (
                  <FloorPlan bedrooms={f.bedrooms} bathrooms={f.bathrooms} areaM2={Number(f.areaM2) || undefined} type={f.propertyType} imageUrl={f.media.find((m) => m.type === 'FLOOR_PLAN')?.url} />
                )}
              </div>
            )}
          </div>
        )}

        <div className="mt-8 flex items-center justify-between gap-3 border-t border-slate-100 pt-5">
          <Button variant="ghost" icon={ArrowLeft} disabled={step === 0} onClick={() => setStep((s) => s - 1)}>Atrás</Button>
          <div className="flex gap-2">
            {isEdit && step < 3 && <Button variant="outline" icon={Save} loading={save.isPending} onClick={() => { const err = validate(0) ?? validate(1); if (err) return toast.error(err); save.mutate(); }}>Guardar</Button>}
            {step < 3 ? (
              <Button onClick={next}>Continuar <ArrowRight className="h-4 w-4" /></Button>
            ) : (
              <Button icon={Save} loading={save.isPending} onClick={() => { for (const s of [0, 1, 3]) { const err = validate(s); if (err) return toast.error(err); } save.mutate(); }}>
                {isEdit ? 'Guardar cambios' : 'Guardar y continuar'}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
