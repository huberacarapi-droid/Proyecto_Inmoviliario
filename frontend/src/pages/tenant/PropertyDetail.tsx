import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Box,
  CalendarPlus,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Flag,
  Heart,
  Images,
  Layers,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  PawPrint,
  Phone,
  Rotate3d,
  Ruler,
  Share2,
  Sofa,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AdBanner, UnlockModal } from '@/components/property/Ads';
import { BenefitsList } from '@/components/property/Benefits';
import { FloorPlan, Model3DViewer, Panorama360 } from '@/components/property/Immersive';
import { NeighborhoodMap } from '@/components/property/Maps';
import { VerifiedBadge } from '@/components/property/VerifiedBadge';
import { Avatar, Badge, Button, EmptyState, Img, Input, Modal, PageLoader, Select, Textarea } from '@/components/ui';
import { errorMessage } from '@/lib/api';
import { MODALITY_LABEL, PLAN_LABEL, STATUS_META, TYPE_LABEL } from '@/lib/constants';
import { date, fromNow, priceLabel } from '@/lib/format';
import { useFavorites } from '@/lib/hooks';
import { PropertiesApi, ReportsApi, VisitsApi } from '@/lib/services';
import { useAuth } from '@/store/auth';
import type { PropertyDetail as Detail } from '@/types';

type Tab = 'photos' | 'pano' | 'plan' | 'model';

export default function PropertyDetail() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const user = useAuth((s) => s.user);
  const fav = useFavorites();
  const [tab, setTab] = useState<Tab>('photos');
  const [photoIdx, setPhotoIdx] = useState(0);
  const [panoIdx, setPanoIdx] = useState(0);
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [visitOpen, setVisitOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const { data: p, isLoading, error } = useQuery({ queryKey: ['property', id], queryFn: () => PropertiesApi.detail(id) });

  if (isLoading) return <PageLoader />;
  if (error || !p) {
    return <EmptyState icon={MapPin} title="Inmueble no disponible" description={errorMessage(error, 'Este inmueble ya no está publicado.')} action={<Link to="/app/explorar"><Button>Explorar otros</Button></Link>} />;
  }

  const setDetail = (d: Detail) => qc.setQueryData(['property', id], d);
  const photos = p.photos.length ? p.photos : [{ type: 'PHOTO' as const, url: p.coverUrl ?? '' }];
  const tabs: { v: Tab; label: string; icon: typeof Images; available: boolean }[] = [
    { v: 'photos', label: `Fotos (${photos.length})`, icon: Images, available: true },
    { v: 'pano', label: 'Recorrido 360°', icon: Rotate3d, available: p.immersive.hasPanoramas },
    { v: 'plan', label: 'Plano del sitio', icon: Layers, available: p.immersive.hasFloorPlan },
    { v: 'model', label: 'Modelo 3D', icon: Box, available: p.immersive.hasModel3d },
  ];
  const lockedTab = tab !== 'photos' && !p.unlocked;

  const share = async () => {
    const url = location.href;
    try {
      if (navigator.share) await navigator.share({ title: p.title, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success('Enlace copiado');
      }
    } catch {
      /* cancelado */
    }
  };

  const specs = [
    { icon: BedDouble, label: 'Dormitorios', value: p.bedrooms },
    { icon: Bath, label: 'Baños', value: p.bathrooms },
    { icon: Ruler, label: 'Superficie', value: p.areaM2 ? `${p.areaM2} m²` : '—' },
    { icon: Car, label: 'Garaje', value: p.hasGarage ? 'Sí' : 'No' },
    { icon: PawPrint, label: 'Mascotas', value: p.petsAllowed ? 'Aceptadas' : 'No' },
    { icon: Sofa, label: 'Amoblado', value: p.furnished ? 'Sí' : 'No' },
  ];

  return (
    <div className="animate-fade-in">
      <div className="mb-4 flex items-center justify-between">
        <button onClick={() => navigate(-1)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-700 hover:text-brand-600">
          <ArrowLeft className="h-4 w-4" /> Volver
        </button>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" icon={Share2} onClick={share}><span className="hidden sm:inline">Compartir</span></Button>
          {!p.isOwner && (
            <Button variant="outline" size="sm" onClick={() => fav.toggle(p.id)}>
              <Heart className={clsx('h-4 w-4', fav.isFavorite(p.id) && 'fill-brand-500 text-brand-500')} />
              <span className="hidden sm:inline">Guardar</span>
            </Button>
          )}
        </div>
      </div>

      {p.isOwner && p.status !== 'ACTIVE' && (
        <div className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
          Vista previa del propietario · Estado: <b>{STATUS_META[p.status].label}</b>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-8">
          {/* Visualización */}
          <section>
            <div className="scrollbar-none mb-3 flex gap-2 overflow-x-auto">
              {tabs.filter((t) => t.available).map((t) => (
                <button key={t.v} onClick={() => setTab(t.v)} className={clsx('chip shrink-0 py-2', tab === t.v && 'chip-active')}>
                  <t.icon className="h-4 w-4" /> {t.label}
                  {t.v !== 'photos' && !p.unlocked && <Lock className="h-3 w-3 opacity-60" />}
                </button>
              ))}
            </div>

            {tab === 'photos' && (
              <div className="relative overflow-hidden rounded-2xl bg-slate-100">
                <Img src={photos[photoIdx]?.url} alt={p.title} className="aspect-[16/10] w-full object-cover" />
                {photos.length > 1 && (
                  <>
                    <button onClick={() => setPhotoIdx((i) => (i - 1 + photos.length) % photos.length)} className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow hover:bg-white" aria-label="Anterior"><ChevronLeft className="h-5 w-5" /></button>
                    <button onClick={() => setPhotoIdx((i) => (i + 1) % photos.length)} className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow hover:bg-white" aria-label="Siguiente"><ChevronRight className="h-5 w-5" /></button>
                    <span className="absolute bottom-3 right-3 rounded-full bg-navy-900/75 px-2.5 py-1 text-xs font-semibold text-white">{photoIdx + 1} / {photos.length}</span>
                  </>
                )}
                {photos[photoIdx]?.caption && <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold">{photos[photoIdx].caption}</span>}
              </div>
            )}
            {tab === 'photos' && photos.length > 1 && (
              <div className="scrollbar-none mt-3 flex gap-2 overflow-x-auto">
                {photos.map((ph, i) => (
                  <button key={ph.url + i} onClick={() => setPhotoIdx(i)} className={clsx('h-16 w-24 shrink-0 overflow-hidden rounded-xl ring-2 transition', i === photoIdx ? 'ring-brand-500' : 'ring-transparent opacity-70 hover:opacity-100')}>
                    <Img src={ph.url} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            {lockedTab && (
              <div className="relative grid aspect-[16/10] place-items-center overflow-hidden rounded-2xl bg-navy-800 text-center text-white">
                <div className="absolute inset-0 opacity-30 [background:radial-gradient(60%_60%_at_50%_40%,#1598B5,transparent)]" />
                <div className="relative max-w-sm px-6">
                  <span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-white/10"><Lock className="h-7 w-7" /></span>
                  <h3 className="text-xl font-extrabold">Contenido inmersivo bloqueado</h3>
                  <p className="mt-2 text-sm text-navy-100">Mira un anuncio breve para acceder al recorrido 360°, plano, modelo 3D y contacto del propietario.</p>
                  <Button className="mt-5" icon={Zap} onClick={() => setUnlockOpen(true)}>Desbloquear ahora</Button>
                </div>
              </div>
            )}

            {tab === 'pano' && p.unlocked && p.immersive.panoramas.length > 0 && (
              <div className="space-y-3">
                <Panorama360 url={p.immersive.panoramas[panoIdx].url} className="aspect-[16/10] w-full" />
                <div className="flex flex-wrap gap-2">
                  {p.immersive.panoramas.map((pa, i) => (
                    <button key={pa.url + i} onClick={() => setPanoIdx(i)} className={clsx('chip', i === panoIdx && 'chip-active')}>{pa.caption ?? `Ambiente ${i + 1}`}</button>
                  ))}
                </div>
              </div>
            )}
            {tab === 'plan' && p.unlocked && (
              <FloorPlan bedrooms={p.bedrooms} bathrooms={p.bathrooms} areaM2={p.areaM2} type={p.propertyType} imageUrl={p.immersive.floorPlans[0]?.url} />
            )}
            {tab === 'model' && p.unlocked && (
              <Model3DViewer bedrooms={p.bedrooms} bathrooms={p.bathrooms} areaM2={p.areaM2} type={p.propertyType} modelUrl={p.immersive.models[0]?.url} className="aspect-[16/10] w-full" />
            )}
          </section>

          {/* Encabezado */}
          <section>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={p.modality === 'ANTICRETICO' ? 'cyan' : 'navy'}>{MODALITY_LABEL[p.modality]}</Badge>
              <Badge tone="slate">{TYPE_LABEL[p.propertyType]}</Badge>
              {p.plan !== 'SIMPLE' && <Badge tone="orange" icon={p.plan === 'MODEL3D' ? Box : Rotate3d}>{PLAN_LABEL[p.plan]}</Badge>}
              {p.owner?.isVerified && <VerifiedBadge />}
            </div>
            <h1 className="mt-3 text-2xl font-extrabold text-navy-900 sm:text-3xl">{p.title}</h1>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-500">
              <MapPin className="h-4 w-4" /> {p.address}
              {!p.unlocked && <span className="text-xs text-slate-400">(dirección exacta al desbloquear)</span>}
            </p>
            <p className="mt-1 flex items-center gap-3 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> {p.viewsCount} vistas</span>
              <span>Publicado {fromNow(p.publishedAt)}</span>
            </p>
          </section>

          <section className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {specs.map((s) => (
              <div key={s.label} className="card p-3 text-center">
                <s.icon className="mx-auto h-5 w-5 text-cyan-600" />
                <p className="mt-1.5 text-sm font-bold">{s.value}</p>
                <p className="text-[11px] text-slate-500">{s.label}</p>
              </div>
            ))}
          </section>

          <section>
            <h2 className="mb-3 text-lg font-extrabold">Descripción</h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">{p.description}</p>
            {(p.amenities.length > 0 || p.servicesIncluded) && (
              <div className="mt-4 flex flex-wrap gap-2">
                {p.servicesIncluded && <span className="chip border-emerald-200 bg-emerald-50 text-emerald-700"><Check className="h-3.5 w-3.5" /> Servicios incluidos</span>}
                {p.amenities.map((a) => <span key={a} className="chip"><Check className="h-3.5 w-3.5 text-cyan-600" /> {a}</span>)}
              </div>
            )}
          </section>

          <AdBanner />

          <section>
            <div className="mb-3 flex items-end justify-between">
              <div>
                <h2 className="text-lg font-extrabold">Beneficios del entorno</h2>
                <p className="text-xs text-slate-500">Analizados automáticamente por la IA en un radio de 1,2 km</p>
              </div>
            </div>
            <div className="mb-4 overflow-hidden rounded-2xl border border-slate-200">
              <NeighborhoodMap lat={p.latitude} lng={p.longitude} benefits={p.nearbyBenefits} approximate={!p.unlocked} className="h-72 w-full sm:h-96" />
            </div>
            <BenefitsList benefits={p.nearbyBenefits} />
          </section>
        </div>

        {/* Tarjeta de contacto */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card space-y-5 p-6">
            <div>
              <p className="text-3xl font-extrabold text-navy-900">{priceLabel(p.price, p.currency, p.modality)}</p>
              <p className="text-sm text-slate-500">{p.modality === 'ANTICRETICO' ? 'Monto de anticrético (devuelto al finalizar el contrato)' : 'Alquiler mensual'}</p>
            </div>
            {p.owner && (
              <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
                <Avatar name={p.owner.fullName} size={44} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{p.unlocked ? p.contact?.fullName : `${p.owner.fullName.split(' ')[0]} ${p.owner.fullName.split(' ')[1]?.[0] ?? ''}.`}</p>
                  <p className="text-xs text-slate-500">{p.owner.isVerified ? 'Identidad verificada por InmoMind' : 'Propietario'}</p>
                </div>
              </div>
            )}

            {p.unlocked && p.contact ? (
              <div className="space-y-2">
                {p.contact.phone && (
                  <>
                    <a href={`https://wa.me/${p.contact.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Hola, vi tu inmueble "${p.title}" en InmoMind AI y me interesa.`)}`} target="_blank" rel="noreferrer">
                      <Button block icon={MessageCircle} className="bg-emerald-500 hover:bg-emerald-600">WhatsApp</Button>
                    </a>
                    <a href={`tel:${p.contact.phone}`}><Button block variant="outline" icon={Phone} className="mt-2">{p.contact.phone}</Button></a>
                  </>
                )}
                <a href={`mailto:${p.contact.email}`}><Button block variant="ghost" icon={Mail} className="mt-1">{p.contact.email}</Button></a>
              </div>
            ) : (
              <Button block size="lg" icon={Lock} onClick={() => setUnlockOpen(true)}>Ver contacto y detalles</Button>
            )}

            {!p.isOwner && (
              <Button
                block
                variant="navy"
                icon={CalendarPlus}
                onClick={() => {
                  if (!user) return navigate(`/login?next=/app/inmueble/${p.id}`);
                  if (user.role !== 'TENANT') return toast('Las visitas se solicitan desde una cuenta de inquilino');
                  setVisitOpen(true);
                }}
              >
                Solicitar visita
              </Button>
            )}

            <ul className="space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
              <li className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-emerald-500" /> Nunca entregues dinero antes de visitar el inmueble.</li>
              <li className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-emerald-500" /> En anticrético, verifica el folio real y firma ante notario.</li>
              <li className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-emerald-500" /> Publicación vigente hasta el {date(p.expiresAt)}.</li>
            </ul>
            {!p.isOwner && user && (
              <button onClick={() => setReportOpen(true)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-red-600">
                <Flag className="h-3.5 w-3.5" /> Reportar inmueble ocupado o sospechoso
              </button>
            )}
          </div>
        </aside>
      </div>

      <UnlockModal open={unlockOpen} onClose={() => setUnlockOpen(false)} property={p} onUnlocked={setDetail} />
      <VisitModal open={visitOpen} onClose={() => setVisitOpen(false)} propertyId={p.id} />
      <ReportModal open={reportOpen} onClose={() => setReportOpen(false)} propertyId={p.id} />
    </div>
  );
}

function VisitModal({ open, onClose, propertyId }: { open: boolean; onClose: () => void; propertyId: string }) {
  const tomorrow = new Date(Date.now() + 86_400_000);
  const [day, setDay] = useState(tomorrow.toISOString().slice(0, 10));
  const [time, setTime] = useState('10:00');
  const [message, setMessage] = useState('');
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: () => VisitsApi.create(propertyId, new Date(`${day}T${time}:00`).toISOString(), message || undefined),
    onSuccess: () => {
      toast.success('Solicitud enviada al propietario');
      qc.invalidateQueries({ queryKey: ['visits'] });
      onClose();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <Modal open={open} onClose={onClose} title="Solicitar visita" size="sm" footer={<><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button loading={m.isPending} onClick={() => m.mutate()}>Enviar solicitud</Button></>}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Input label="Fecha" type="date" min={tomorrow.toISOString().slice(0, 10)} value={day} onChange={(e) => setDay(e.target.value)} />
          <Input label="Hora" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </div>
        <Textarea label="Mensaje (opcional)" placeholder="Cuéntale al propietario quién eres y cuántas personas vivirían…" value={message} onChange={(e) => setMessage(e.target.value)} />
      </div>
    </Modal>
  );
}

function ReportModal({ open, onClose, propertyId }: { open: boolean; onClose: () => void; propertyId: string }) {
  const [reason, setReason] = useState('OCCUPIED');
  const [details, setDetails] = useState('');
  const m = useMutation({
    mutationFn: () => ReportsApi.create(propertyId, reason, details || undefined),
    onSuccess: () => {
      toast.success('Gracias, nuestro equipo revisará el reporte');
      onClose();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <Modal open={open} onClose={onClose} title="Reportar inmueble" size="sm" footer={<><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button variant="danger" loading={m.isPending} onClick={() => m.mutate()}>Enviar reporte</Button></>}>
      <div className="space-y-4">
        <Select label="Motivo" value={reason} onChange={(e) => setReason(e.target.value)}>
          <option value="OCCUPIED">Ya está ocupado / alquilado</option>
          <option value="SUSPICIOUS">Publicación sospechosa</option>
          <option value="SCAM">Posible estafa (piden dinero por adelantado)</option>
          <option value="WRONG_INFO">Información incorrecta</option>
          <option value="OTHER">Otro</option>
        </Select>
        <Textarea label="Detalles" value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Describe lo que ocurrió" />
      </div>
    </Modal>
  );
}
