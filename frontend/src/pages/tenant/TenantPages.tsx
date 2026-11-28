import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, BellOff, Bot, CalendarCheck, CalendarX, Crown, Heart, Sparkles, Trash2, Zap } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { QrPaymentCard } from '@/components/QrPayment';
import { PropertyCard, PropertyCardSkeleton } from '@/components/property/PropertyCard';
import { Badge, Button, EmptyState, Img, PageHeader, PageLoader } from '@/components/ui';
import { errorMessage } from '@/lib/api';
import { MODALITY_LABEL, PLACE_META, TYPE_LABEL, VISIT_META } from '@/lib/constants';
import { date, dateTime, money } from '@/lib/format';
import { useFavorites } from '@/lib/hooks';
import { AlertsApi, AuthApi, FavoritesApi, PaymentsApi, VisitsApi } from '@/lib/services';
import { useAuth } from '@/store/auth';
import type { Payment } from '@/types';

export function FavoritesPage() {
  const { data, isLoading } = useQuery({ queryKey: ['favorites'], queryFn: FavoritesApi.list });
  const fav = useFavorites();
  return (
    <div className="animate-fade-in">
      <PageHeader title="Mis favoritos" subtitle="Inmuebles que guardaste para revisar después" />
      {isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <PropertyCardSkeleton key={i} />)}</div>
      ) : data?.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {data.filter((p) => fav.isFavorite(p.id)).map((p) => <PropertyCard key={p.id} property={p} favorite onToggleFavorite={fav.toggle} />)}
        </div>
      ) : (
        <EmptyState icon={Heart} title="Aún no tienes favoritos" description="Toca el corazón en cualquier inmueble para guardarlo aquí." action={<Link to="/app/explorar"><Button>Explorar inmuebles</Button></Link>} />
      )}
    </div>
  );
}

export function AlertsPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['alerts'], queryFn: AlertsApi.list });
  const update = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => AlertsApi.update(id, { active }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['alerts'] }),
  });
  const remove = useMutation({
    mutationFn: AlertsApi.remove,
    onSuccess: () => {
      toast.success('Alerta eliminada');
      qc.invalidateQueries({ queryKey: ['alerts'] });
    },
  });
  if (isLoading) return <PageLoader />;
  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Alertas inteligentes"
        subtitle="Te notificamos apenas se publique un inmueble compatible con tu búsqueda"
        actions={<Link to="/app/asistente"><Button icon={Bot}>Crear con el asistente</Button></Link>}
      />
      {data?.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {data.map((a) => {
            const f = a.filters;
            const chips = [
              f.modality && MODALITY_LABEL[f.modality],
              f.propertyType && TYPE_LABEL[f.propertyType],
              f.zone ?? f.city,
              f.maxPrice && `≤ ${money(f.maxPrice, f.currency ?? 'BOB')}`,
              f.bedrooms && `${f.bedrooms}+ dorm.`,
              f.petsAllowed && 'Mascotas',
              f.hasGarage && 'Garaje',
              f.nearCategory && PLACE_META[f.nearCategory].label,
            ].filter(Boolean) as string[];
            return (
              <div key={a.id} className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className={`grid h-11 w-11 place-items-center rounded-xl ${a.active ? 'bg-brand-500 text-white' : 'bg-slate-100 text-slate-400'}`}>
                      {a.active ? <Bell className="h-5 w-5" /> : <BellOff className="h-5 w-5" />}
                    </span>
                    <div>
                      <p className="font-bold">{a.name}</p>
                      <p className="text-xs text-slate-500">{a.matchesCount} coincidencias · creada {date(a.createdAt)}</p>
                    </div>
                  </div>
                  <Badge tone={a.active ? 'green' : 'slate'}>{a.active ? 'Activa' : 'Pausada'}</Badge>
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">{chips.map((c) => <span key={c} className="rounded-full bg-navy-50 px-2.5 py-1 text-xs font-semibold text-navy-700">{c}</span>)}</div>
                <div className="mt-4 flex gap-2 border-t border-slate-100 pt-4">
                  <Button size="sm" variant="outline" onClick={() => update.mutate({ id: a.id, active: !a.active })}>{a.active ? 'Pausar' : 'Activar'}</Button>
                  <Link to={`/app/explorar?${new URLSearchParams(Object.entries(f).filter(([, v]) => v !== undefined && v !== null).map(([k, v]) => [k, String(v)])).toString()}`}>
                    <Button size="sm" variant="secondary">Ver resultados</Button>
                  </Link>
                  <Button size="sm" variant="ghost" icon={Trash2} className="ml-auto text-red-600" onClick={() => remove.mutate(a.id)} />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState icon={Bell} title="No tienes alertas" description="Conversa con el asistente IA y crea una alerta con tus criterios en un toque." action={<Link to="/app/asistente"><Button icon={Bot}>Ir al asistente</Button></Link>} />
      )}
    </div>
  );
}

export function VisitsPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['visits'], queryFn: VisitsApi.mine });
  const cancel = useMutation({
    mutationFn: (id: string) => VisitsApi.update(id, 'CANCELLED'),
    onSuccess: () => {
      toast.success('Visita cancelada');
      qc.invalidateQueries({ queryKey: ['visits'] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  if (isLoading) return <PageLoader />;
  return (
    <div className="animate-fade-in">
      <PageHeader title="Mis visitas" subtitle="Solicitudes enviadas a propietarios" />
      {data?.length ? (
        <div className="space-y-3">
          {data.map((v) => (
            <div key={v.id} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
              <Link to={`/app/inmueble/${v.property.id}`} className="flex flex-1 items-center gap-4">
                <Img src={v.property.coverUrl} className="h-20 w-28 shrink-0 rounded-xl object-cover" />
                <div className="min-w-0">
                  <p className="truncate font-bold">{v.property.title}</p>
                  <p className="text-sm text-slate-500">{v.property.zone}</p>
                  <p className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-navy-700"><CalendarCheck className="h-4 w-4 text-cyan-600" /> {dateTime(v.preferredDate)}</p>
                </div>
              </Link>
              <div className="flex items-center gap-3 sm:flex-col sm:items-end">
                <Badge tone={VISIT_META[v.status].tone}>{VISIT_META[v.status].label}</Badge>
                {v.ownerReply && <p className="max-w-xs text-xs italic text-slate-500">“{v.ownerReply}”</p>}
                {(v.status === 'PENDING' || v.status === 'ACCEPTED') && (
                  <Button size="sm" variant="ghost" icon={CalendarX} className="text-red-600" onClick={() => cancel.mutate(v.id)}>Cancelar</Button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState icon={CalendarCheck} title="Sin visitas programadas" description="Desde el detalle de un inmueble puedes solicitar una visita al propietario." action={<Link to="/app/explorar"><Button>Explorar</Button></Link>} />
      )}
    </div>
  );
}

export function AdFreePassPage() {
  const { user, setUser } = useAuth();
  const [payment, setPayment] = useState<Payment | null>(null);
  const { data: pricing } = useQuery({ queryKey: ['pricing'], queryFn: PaymentsApi.pricing });
  const create = useMutation({
    mutationFn: PaymentsApi.adFreePass,
    onSuccess: setPayment,
    onError: (e) => toast.error(errorMessage(e)),
  });
  const pass = pricing?.adFreePass;

  return (
    <div className="mx-auto max-w-3xl animate-fade-in">
      <div className="relative mb-6 overflow-hidden rounded-3xl bg-gradient-to-br from-brand-500 to-brand-700 p-8 text-white">
        <Crown className="h-10 w-10" />
        <h1 className="mt-3 text-3xl font-extrabold">Pase sin anuncios</h1>
        <p className="mt-2 max-w-lg text-brand-50">Desbloquea al instante contactos, direcciones exactas, recorridos 360° y modelos 3D de todos los inmuebles, sin ver anuncios.</p>
        <p className="mt-5 text-4xl font-extrabold">Bs {pass?.price ?? 10} <span className="text-base font-medium text-brand-100">/ {pass?.days ?? 7} días</span></p>
      </div>

      {user?.hasAdFreePass ? (
        <div className="card flex items-center gap-4 p-6">
          <Sparkles className="h-8 w-8 text-brand-500" />
          <div><p className="font-bold">Tu pase está activo</p><p className="text-sm text-slate-500">Vigente hasta el {dateTime(user.adFreeUntil)}. Puedes extenderlo cuando quieras.</p></div>
          <Button className="ml-auto" variant="outline" loading={create.isPending} onClick={() => create.mutate()}>Extender</Button>
        </div>
      ) : !payment ? (
        <div className="card p-6">
          <ul className="grid gap-3 sm:grid-cols-2">
            {['Sin banners ni anuncios', 'Contactos desbloqueados al instante', 'Recorridos 360°, planos y 3D', 'Pago único por QR, sin suscripción'].map((t) => (
              <li key={t} className="flex items-center gap-2 text-sm font-medium"><Zap className="h-4 w-4 text-brand-500" />{t}</li>
            ))}
          </ul>
          <Button size="lg" block className="mt-6" loading={create.isPending} onClick={() => create.mutate()}>Generar QR de pago</Button>
        </div>
      ) : null}

      {payment && (
        <div className="mt-6">
          <QrPaymentCard
            payment={payment}
            onDone={async (p) => {
              setPayment(p);
              if (p.status === 'PAID') setUser(await AuthApi.me());
            }}
          />
        </div>
      )}
    </div>
  );
}
