import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ArrowRight, Building2, CalendarClock, Eye, Heart, Plus, ShieldCheck, Unlock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Badge, Button, Img, PageHeader, PageLoader, StatCard } from '@/components/ui';
import { STATUS_META } from '@/lib/constants';
import { daysLeft, priceLabel } from '@/lib/format';
import { PropertiesApi } from '@/lib/services';
import { useAuth } from '@/store/auth';

export default function OwnerDashboard() {
  const user = useAuth((s) => s.user);
  const stats = useQuery({ queryKey: ['owner-stats'], queryFn: PropertiesApi.stats });
  const mine = useQuery({ queryKey: ['my-properties'], queryFn: PropertiesApi.mine });

  if (stats.isLoading || mine.isLoading) return <PageLoader />;
  const s = stats.data ?? {};
  const props = mine.data ?? [];
  const expiring = props.filter((p) => p.status === 'ACTIVE' && daysLeft(p.expiresAt) <= 5);
  const pendingPay = props.filter((p) => p.status === 'DRAFT' || p.status === 'PENDING_PAYMENT' || p.status === 'EXPIRED');

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader
        title="Panel del propietario"
        subtitle="Resumen del rendimiento de tus publicaciones"
        actions={<Link to="/owner/inmuebles/nuevo"><Button icon={Plus}>Nuevo inmueble</Button></Link>}
      />

      {!user?.isVerified && (
        <div className="flex flex-col gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-amber-500 text-white"><ShieldCheck className="h-6 w-6" /></span>
          <div className="flex-1">
            <p className="font-bold text-amber-900">Completa tu verificación de identidad</p>
            <p className="text-sm text-amber-800">Para publicar necesitas el sello «Propietario Verificado». Sube tu C.I. y un respaldo del inmueble.</p>
          </div>
          <Link to="/owner/verificacion"><Button variant="navy">Verificarme</Button></Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Publicados" value={`${s.active ?? 0} / ${s.total ?? 0}`} icon={Building2} tone="navy" hint="Activos / total" />
        <StatCard label="Vistas totales" value={s.views ?? 0} icon={Eye} tone="cyan" />
        <StatCard label="Contactos desbloqueados" value={s.unlocks ?? 0} icon={Unlock} tone="orange" />
        <StatCard label="Visitas pendientes" value={s.pendingVisits ?? 0} icon={CalendarClock} tone="green" hint={`${s.favorites ?? 0} veces en favoritos`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold">Interés por inmueble</h2>
            <span className="text-xs text-slate-500">Vistas vs. contactos</span>
          </div>
          <div className="h-72">
            {s.top?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={s.top.map((t: any) => ({ name: t.title.length > 18 ? `${t.title.slice(0, 18)}…` : t.title, Vistas: t.viewsCount, Contactos: t.unlocksCount }))}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-12} textAnchor="end" height={50} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip cursor={{ fill: '#F1F5F9' }} />
                  <Bar dataKey="Vistas" fill="#0D2240" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Contactos" fill="#E86A17" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="grid h-full place-items-center text-sm text-slate-500">Publica tu primer inmueble para ver estadísticas.</div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="card p-5">
            <h2 className="mb-3 flex items-center gap-2 font-bold"><AlertTriangle className="h-4 w-4 text-amber-500" /> Requieren atención</h2>
            {[...expiring, ...pendingPay].length === 0 && <p className="text-sm text-slate-500">Todo en orden ✨</p>}
            <div className="space-y-2">
              {expiring.map((p) => (
                <Link key={p.id} to={`/owner/inmuebles/${p.id}/publicar`} className="flex items-center justify-between rounded-xl bg-amber-50 p-3 text-sm">
                  <span className="truncate font-semibold">{p.title}</span>
                  <Badge tone="amber">Vence en {daysLeft(p.expiresAt)} d</Badge>
                </Link>
              ))}
              {pendingPay.map((p) => (
                <Link key={p.id} to={`/owner/inmuebles/${p.id}/publicar`} className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-sm">
                  <span className="truncate font-semibold">{p.title}</span>
                  <Badge tone={STATUS_META[p.status].tone}>{STATUS_META[p.status].label}</Badge>
                </Link>
              ))}
            </div>
          </div>
          <Link to="/owner/visitas" className="card flex items-center gap-3 p-5 transition hover:shadow-lift">
            <Heart className="h-5 w-5 text-brand-500" />
            <span className="flex-1 text-sm font-semibold">Gestionar solicitudes de visita</span>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </Link>
        </div>
      </div>

      <div className="card p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-bold">Mis inmuebles recientes</h2>
          <Link to="/owner/inmuebles" className="text-sm font-bold text-brand-600">Ver todos</Link>
        </div>
        <div className="divide-y divide-slate-100">
          {props.slice(0, 5).map((p) => (
            <Link key={p.id} to={`/owner/inmuebles/${p.id}/editar`} className="flex items-center gap-4 py-3">
              <Img src={p.coverUrl} className="h-14 w-20 shrink-0 rounded-xl object-cover" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{p.title}</p>
                <p className="text-xs text-slate-500">{p.zone} · {priceLabel(p.price, p.currency, p.modality)}</p>
              </div>
              <div className="hidden text-right text-xs text-slate-500 sm:block">
                <p><Eye className="mr-1 inline h-3.5 w-3.5" />{p.viewsCount}</p>
              </div>
              <Badge tone={STATUS_META[p.status].tone}>{STATUS_META[p.status].label}</Badge>
            </Link>
          ))}
          {!props.length && <p className="py-6 text-center text-sm text-slate-500">Aún no registraste inmuebles.</p>}
        </div>
      </div>
    </div>
  );
}
