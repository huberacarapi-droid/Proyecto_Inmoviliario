import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Ban,
  Building2,
  Check,
  CircleDollarSign,
  Eye,
  Flag,
  IdCard,
  Search,
  ShieldCheck,
  Unlock,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Avatar, Badge, Button, EmptyState, Img, Modal, PageHeader, PageLoader, Pagination, Spinner, StatCard, Tabs, Textarea } from '@/components/ui';
import { errorMessage, privateFileUrl } from '@/lib/api';
import { MODALITY_LABEL, PAYMENT_META, PLAN_LABEL, STATUS_META } from '@/lib/constants';
import { date, dateTime, fromNow, money, priceLabel } from '@/lib/format';
import { AdminApi, PaymentsApi, PropertiesApi, ReportsApi, VerificationApi } from '@/lib/services';
import type { PropertyStatus, Role } from '@/types';

const PIE_COLORS = ['#0D2240', '#E86A17', '#1598B5', '#16A34A', '#F59E0B', '#94A3B8', '#DC2626'];

function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => onChange(v), 350);
    return () => clearTimeout(t);
  }, [v]); // eslint-disable-line
  return (
    <div className="relative w-full sm:w-72">
      <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} className="input pl-10" />
    </div>
  );
}

function TableCard({ children }: { children: ReactNode }) {
  return <div className="card overflow-hidden"><div className="overflow-x-auto">{children}</div></div>;
}
const th = 'px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500';
const td = 'px-4 py-3 align-middle';

/* ───────────────────────── Dashboard ───────────────────────── */
export function AdminDashboard() {
  const { data: s, isLoading } = useQuery({ queryKey: ['admin-stats'], queryFn: AdminApi.stats });
  if (isLoading || !s) return <PageLoader />;
  const users = (s.users.TENANT ?? 0) + (s.users.OWNER ?? 0) + (s.users.ADMIN ?? 0);
  const statusData = Object.entries(s.properties as Record<string, number>).map(([k, v]) => ({ name: STATUS_META[k as PropertyStatus]?.label ?? k, value: v }));
  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader title="Panel de administración" subtitle="Indicadores clave de la plataforma InmoMind AI" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Usuarios" value={users} icon={Users} tone="navy" hint={`${s.users.TENANT ?? 0} inquilinos · ${s.users.OWNER ?? 0} propietarios`} />
        <StatCard label="Inmuebles activos" value={s.properties.ACTIVE ?? 0} icon={Building2} tone="cyan" />
        <StatCard label="Ingresos totales" value={money(s.revenue.total, 'BOB')} icon={CircleDollarSign} tone="orange" hint={`Pases: ${money(s.revenue.passes, 'BOB')}`} />
        <StatCard label="Contactos desbloqueados" value={s.unlocks} icon={Unlock} tone="green" />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { to: '/admin/verificaciones', label: 'Verificaciones pendientes', v: s.pending.verifications, icon: IdCard },
          { to: '/admin/pagos', label: 'Pagos por revisar', v: s.pending.payments, icon: CircleDollarSign },
          { to: '/admin/reportes', label: 'Reportes abiertos', v: s.pending.reports, icon: Flag },
        ].map((x) => (
          <Link key={x.to} to={x.to} className="card flex items-center gap-4 p-4 transition hover:shadow-lift">
            <span className={`grid h-11 w-11 place-items-center rounded-xl ${x.v ? 'bg-brand-50 text-brand-600' : 'bg-slate-100 text-slate-400'}`}><x.icon className="h-5 w-5" /></span>
            <span className="flex-1 text-sm font-semibold">{x.label}</span>
            <span className="text-2xl font-extrabold">{x.v}</span>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="card p-5">
          <h2 className="mb-4 font-bold">Ingresos de los últimos 6 meses (Bs)</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={s.monthly}>
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#E86A17" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#E86A17" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => money(Number(v), 'BOB')} />
                <Area type="monotone" dataKey="revenue" name="Ingresos" stroke="#E86A17" strokeWidth={2.5} fill="url(#rev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card p-5">
          <h2 className="mb-4 font-bold">Inmuebles por estado</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={60} outerRadius={95} paddingAngle={3}>
                  {statusData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-2">
            {statusData.map((d, i) => <span key={d.name} className="inline-flex items-center gap-1 text-xs"><span className="h-2.5 w-2.5 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />{d.name} ({d.value})</span>)}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-4 font-bold">Zonas con más publicaciones activas</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={s.zones} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                <YAxis type="category" dataKey="zone" tick={{ fontSize: 11 }} width={100} />
                <Tooltip />
                <Bar dataKey="count" name="Inmuebles" fill="#1598B5" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card p-5">
          <h2 className="mb-4 font-bold">Precio promedio por modalidad</h2>
          <div className="space-y-3">
            {s.modality.map((m: any) => (
              <div key={`${m.modality}-${m.currency}`} className="flex items-center justify-between rounded-xl bg-slate-50 p-4">
                <div><p className="font-bold">{MODALITY_LABEL[m.modality as 'ALQUILER']}</p><p className="text-xs text-slate-500">{m.count} inmuebles · {m.currency}</p></div>
                <p className="text-xl font-extrabold">{money(m.avgPrice, m.currency)}</p>
              </div>
            ))}
          </div>
          <h3 className="mb-2 mt-6 text-sm font-bold">Registros recientes</h3>
          <div className="divide-y divide-slate-100">
            {s.recentUsers.map((u: any) => (
              <div key={u.id} className="flex items-center gap-3 py-2">
                <Avatar name={u.fullName} size={32} />
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{u.fullName}</p><p className="truncate text-xs text-slate-500">{u.email}</p></div>
                <Badge tone={u.role === 'OWNER' ? 'orange' : u.role === 'ADMIN' ? 'navy' : 'cyan'}>{u.role}</Badge>
                <span className="hidden text-xs text-slate-400 sm:inline">{fromNow(u.createdAt)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── Verificaciones ───────────────────────── */
function PrivateDoc({ k, label }: { k?: string; label: string }) {
  const { data, isLoading, error } = useQuery({ queryKey: ['private', k], queryFn: () => privateFileUrl(k!), enabled: !!k, staleTime: Infinity });
  if (!k) return null;
  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold text-slate-500">{label}</p>
      <div className="grid aspect-[16/10] place-items-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
        {isLoading ? <Spinner /> : error ? <span className="text-xs text-red-600">No disponible</span> : (
          <a href={data} target="_blank" rel="noreferrer" className="h-full w-full">
            {k.endsWith('.pdf') ? <span className="grid h-full place-items-center text-sm font-semibold text-navy-700">Abrir PDF</span> : <img src={data} alt={label} className="h-full w-full object-contain" />}
          </a>
        )}
      </div>
    </div>
  );
}

export function AdminVerifications() {
  const qc = useQueryClient();
  const [status, setStatus] = useState('PENDING');
  const [page, setPage] = useState(1);
  const [sel, setSel] = useState<any | null>(null);
  const [notes, setNotes] = useState('');
  const { data, isLoading } = useQuery({ queryKey: ['admin-verif', status, page], queryFn: () => VerificationApi.list({ status, page }), placeholderData: keepPreviousData });
  const review = useMutation({
    mutationFn: (s: 'APPROVED' | 'REJECTED') => VerificationApi.review(sel.id, s, notes || undefined),
    onSuccess: (_d, s) => {
      toast.success(s === 'APPROVED' ? 'Propietario verificado' : 'Solicitud rechazada');
      setSel(null);
      setNotes('');
      qc.invalidateQueries({ queryKey: ['admin-verif'] });
      qc.invalidateQueries({ queryKey: ['admin-stats'] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const SUPPORT: Record<string, string> = { SERVICIO_BASICO: 'Servicio básico', FOLIO_REAL: 'Folio real', IMPUESTOS: 'Impuestos', OTRO: 'Otro' };

  return (
    <div className="animate-fade-in">
      <PageHeader title="Verificación de propietarios" subtitle="Revisa la identidad y el respaldo del inmueble antes de otorgar el sello" />
      <div className="mb-5"><Tabs value={status} onChange={(v) => { setStatus(v); setPage(1); }} items={[{ value: 'PENDING', label: 'Pendientes' }, { value: 'APPROVED', label: 'Aprobadas' }, { value: 'REJECTED', label: 'Rechazadas' }]} /></div>
      {isLoading ? <PageLoader /> : data?.items.length ? (
        <>
          <TableCard>
            <table className="w-full min-w-[720px] text-sm">
              <thead className="bg-slate-50"><tr><th className={th}>Propietario</th><th className={th}>C.I.</th><th className={th}>Respaldo</th><th className={th}>Enviado</th><th className={th}>Estado</th><th className={th}></th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((v: any) => (
                  <tr key={v.id} className="hover:bg-slate-50/60">
                    <td className={td}><div className="flex items-center gap-3"><Avatar name={v.user?.fullName} size={34} /><div><p className="font-semibold">{v.user?.fullName}</p><p className="text-xs text-slate-500">{v.user?.email}</p></div></div></td>
                    <td className={`${td} font-mono`}>{v.documentNumber} {v.documentIssuer}</td>
                    <td className={td}>{SUPPORT[v.supportDocType] ?? v.supportDocType}</td>
                    <td className={`${td} text-slate-500`}>{dateTime(v.createdAt)}</td>
                    <td className={td}><Badge tone={v.status === 'APPROVED' ? 'green' : v.status === 'REJECTED' ? 'red' : 'amber'}>{v.status === 'APPROVED' ? 'Aprobada' : v.status === 'REJECTED' ? 'Rechazada' : 'Pendiente'}</Badge></td>
                    <td className={`${td} text-right`}><Button size="sm" variant={v.status === 'PENDING' ? 'primary' : 'outline'} icon={Eye} onClick={() => setSel(v)}>{v.status === 'PENDING' ? 'Revisar' : 'Ver'}</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableCard>
          <Pagination page={data.page} pages={data.pages} onChange={setPage} />
        </>
      ) : <EmptyState icon={ShieldCheck} title="Nada por revisar" description="No hay solicitudes en este estado." />}

      <Modal
        open={!!sel}
        onClose={() => setSel(null)}
        size="xl"
        title={`Verificación · ${sel?.user?.fullName ?? ''}`}
        footer={sel?.status === 'PENDING' ? (
          <>
            <Button variant="outline" icon={X} loading={review.isPending} onClick={() => review.mutate('REJECTED')}>Rechazar</Button>
            <Button icon={Check} loading={review.isPending} onClick={() => review.mutate('APPROVED')}>Aprobar y otorgar sello</Button>
          </>
        ) : undefined}
      >
        {sel && (
          <div className="space-y-5">
            <div className="grid gap-3 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-4">
              <div><p className="text-xs text-slate-500">C.I.</p><p className="font-mono font-bold">{sel.documentNumber} {sel.documentIssuer}</p></div>
              <div><p className="text-xs text-slate-500">Teléfono</p><p className="font-semibold">{sel.user?.phone ?? '—'}</p></div>
              <div><p className="text-xs text-slate-500">Cuenta creada</p><p className="font-semibold">{date(sel.user?.createdAt)}</p></div>
              <div><p className="text-xs text-slate-500">Respaldo</p><p className="font-semibold">{SUPPORT[sel.supportDocType]}</p></div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <PrivateDoc k={sel.documentFrontKey} label="C.I. anverso" />
              <PrivateDoc k={sel.documentBackKey} label="C.I. reverso" />
              <PrivateDoc k={sel.supportDocKey} label="Documento de respaldo" />
              <PrivateDoc k={sel.selfieKey} label="Selfie con C.I." />
            </div>
            {sel.status === 'PENDING' ? (
              <Textarea label="Notas para el propietario (se envían si rechazas)" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ej: La foto del reverso está borrosa." />
            ) : sel.reviewNotes && <p className="rounded-xl bg-slate-50 p-3 text-sm"><b>Notas:</b> {sel.reviewNotes}</p>}
          </div>
        )}
      </Modal>
    </div>
  );
}

/* ───────────────────────── Moderación de inmuebles ───────────────────────── */
export function AdminProperties() {
  const qc = useQueryClient();
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const { data, isLoading } = useQuery({ queryKey: ['admin-props', status, q, page], queryFn: () => PropertiesApi.adminAll({ status, q, page }), placeholderData: keepPreviousData });
  const change = useMutation({
    mutationFn: ({ id, s }: { id: string; s: string }) => PropertiesApi.adminStatus(id, s, s === 'BLOCKED' ? 'Bloqueado por incumplir las políticas de publicación' : undefined),
    onSuccess: () => {
      toast.success('Estado actualizado');
      qc.invalidateQueries({ queryKey: ['admin-props'] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <div className="animate-fade-in">
      <PageHeader title="Inmuebles" subtitle="Moderación de publicaciones" actions={<SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Buscar título, zona o propietario" />} />
      <div className="mb-5"><Tabs value={status} onChange={(v) => { setStatus(v); setPage(1); }} items={[{ value: '', label: 'Todos' }, ...(['ACTIVE', 'DRAFT', 'PENDING_PAYMENT', 'PAUSED', 'EXPIRED', 'BLOCKED'] as PropertyStatus[]).map((s) => ({ value: s, label: STATUS_META[s].label }))]} /></div>
      {isLoading ? <PageLoader /> : data?.items.length ? (
        <>
          <TableCard>
            <table className="w-full min-w-[860px] text-sm">
              <thead className="bg-slate-50"><tr><th className={th}>Inmueble</th><th className={th}>Propietario</th><th className={th}>Precio</th><th className={th}>Plan</th><th className={th}>Estado</th><th className={th}>Vistas</th><th className={th}></th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60">
                    <td className={td}><Link to={`/app/inmueble/${p.id}`} className="flex items-center gap-3"><Img src={p.coverUrl} className="h-11 w-16 rounded-lg object-cover" /><div className="min-w-0"><p className="max-w-[240px] truncate font-semibold">{p.title}</p><p className="text-xs text-slate-500">{p.zone}, {p.city}</p></div></Link></td>
                    <td className={td}><p className="font-medium">{p.owner?.fullName}</p><p className="text-xs text-slate-500">{p.owner?.isVerified ? '✓ Verificado' : 'Sin verificar'}</p></td>
                    <td className={`${td} whitespace-nowrap font-semibold`}>{priceLabel(p.price, p.currency, p.modality)}</td>
                    <td className={td}>{PLAN_LABEL[p.plan]}</td>
                    <td className={td}><Badge tone={STATUS_META[p.status].tone}>{STATUS_META[p.status].label}</Badge></td>
                    <td className={td}>{p.viewsCount}</td>
                    <td className={`${td} text-right`}>
                      {p.status === 'BLOCKED' ? (
                        <Button size="sm" variant="outline" onClick={() => change.mutate({ id: p.id, s: 'PAUSED' })}>Desbloquear</Button>
                      ) : (
                        <Button size="sm" variant="ghost" icon={Ban} className="text-red-600" onClick={() => change.mutate({ id: p.id, s: 'BLOCKED' })}>Bloquear</Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableCard>
          <Pagination page={data.page} pages={data.pages} onChange={setPage} />
        </>
      ) : <EmptyState icon={Building2} title="Sin inmuebles" />}
    </div>
  );
}

/* ───────────────────────── Pagos ───────────────────────── */
export function AdminPayments() {
  const qc = useQueryClient();
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const { data, isLoading } = useQuery({ queryKey: ['admin-pay', status, q, page], queryFn: () => PaymentsApi.adminAll({ status, q, page }), placeholderData: keepPreviousData });
  const act = useMutation({
    mutationFn: ({ id, ok }: { id: string; ok: boolean }) => (ok ? PaymentsApi.approve(id) : PaymentsApi.reject(id, 'El comprobante no coincide con el monto o la referencia')),
    onSuccess: (_d, v) => {
      toast.success(v.ok ? 'Pago aprobado y publicación activada' : 'Pago rechazado');
      qc.invalidateQueries({ queryKey: ['admin-pay'] });
      qc.invalidateQueries({ queryKey: ['admin-stats'] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <div className="animate-fade-in">
      <PageHeader title="Pagos QR" subtitle="Conciliación de cobros por publicaciones y pases" actions={<SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Referencia, nombre o correo" />} />
      <div className="mb-5"><Tabs value={status} onChange={(v) => { setStatus(v); setPage(1); }} items={[{ value: '', label: 'Todos' }, { value: 'IN_REVIEW', label: 'En revisión' }, { value: 'PENDING', label: 'Pendientes' }, { value: 'PAID', label: 'Pagados' }, { value: 'REJECTED', label: 'Rechazados' }]} /></div>
      {isLoading ? <PageLoader /> : data?.items.length ? (
        <>
          <TableCard>
            <table className="w-full min-w-[860px] text-sm">
              <thead className="bg-slate-50"><tr><th className={th}>Referencia</th><th className={th}>Usuario</th><th className={th}>Concepto</th><th className={th}>Monto</th><th className={th}>Fecha</th><th className={th}>Estado</th><th className={th}></th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60">
                    <td className={`${td} font-mono text-xs font-bold`}>{p.reference}</td>
                    <td className={td}><p className="font-medium">{p.user?.fullName}</p><p className="text-xs text-slate-500">{p.user?.email}</p></td>
                    <td className={td}><p>{p.concept === 'AD_FREE_PASS' ? 'Pase sin anuncios' : `${p.concept === 'RENEWAL' ? 'Renovación' : 'Publicación'} · ${p.plan ? PLAN_LABEL[p.plan] : ''}`}</p>{p.property && <p className="max-w-[200px] truncate text-xs text-slate-500">{p.property.title}</p>}</td>
                    <td className={`${td} font-bold`}>{money(p.amount, 'BOB')}</td>
                    <td className={`${td} text-slate-500`}>{dateTime(p.paidAt ?? p.createdAt)}</td>
                    <td className={td}><Badge tone={PAYMENT_META[p.status].tone}>{PAYMENT_META[p.status].label}</Badge>{p.receiptKey && <a onClick={async () => window.open(await privateFileUrl(p.receiptKey!), '_blank')} className="ml-2 cursor-pointer text-xs font-semibold text-cyan-600 hover:underline">Comprobante</a>}</td>
                    <td className={`${td} whitespace-nowrap text-right`}>
                      {(p.status === 'IN_REVIEW' || p.status === 'PENDING') && (
                        <div className="flex justify-end gap-1">
                          <Button size="sm" variant="ghost" icon={X} className="text-red-600" onClick={() => act.mutate({ id: p.id, ok: false })} />
                          <Button size="sm" icon={Check} onClick={() => act.mutate({ id: p.id, ok: true })}>Aprobar</Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableCard>
          <Pagination page={data.page} pages={data.pages} onChange={setPage} />
        </>
      ) : <EmptyState icon={CircleDollarSign} title="Sin pagos" />}
    </div>
  );
}

/* ───────────────────────── Reportes ───────────────────────── */
const REASON: Record<string, string> = { OCCUPIED: 'Ya ocupado', SUSPICIOUS: 'Sospechoso', WRONG_INFO: 'Info incorrecta', SCAM: 'Posible estafa', OTHER: 'Otro' };

export function AdminReports() {
  const qc = useQueryClient();
  const [status, setStatus] = useState('OPEN');
  const [page, setPage] = useState(1);
  const { data, isLoading } = useQuery({ queryKey: ['admin-reports', status, page], queryFn: () => ReportsApi.list({ status, page }), placeholderData: keepPreviousData });
  const resolve = useMutation({
    mutationFn: ({ id, st, block }: { id: string; st: string; block?: boolean }) => ReportsApi.resolve(id, { status: st, blockProperty: block, resolution: block ? 'Inmueble bloqueado tras revisión' : st === 'DISMISSED' ? 'Reporte descartado' : 'Revisado' }),
    onSuccess: () => {
      toast.success('Reporte actualizado');
      qc.invalidateQueries({ queryKey: ['admin-reports'] });
      qc.invalidateQueries({ queryKey: ['admin-stats'] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <div className="animate-fade-in">
      <PageHeader title="Reportes comunitarios" subtitle="Inmuebles reportados como ocupados, sospechosos o fraudulentos" />
      <div className="mb-5"><Tabs value={status} onChange={(v) => { setStatus(v); setPage(1); }} items={[{ value: 'OPEN', label: 'Abiertos' }, { value: 'RESOLVED', label: 'Resueltos' }, { value: 'DISMISSED', label: 'Descartados' }]} /></div>
      {isLoading ? <PageLoader /> : data?.items.length ? (
        <div className="space-y-3">
          {data.items.map((r: any) => (
            <div key={r.id} className="card flex flex-col gap-4 p-4 md:flex-row md:items-center">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-red-50 text-red-600"><Flag className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={r.reason === 'SCAM' ? 'red' : 'amber'}>{REASON[r.reason]}</Badge>
                  <Link to={`/app/inmueble/${r.property?.id}`} className="truncate font-bold hover:underline">{r.property?.title}</Link>
                  {r.property && <Badge tone={STATUS_META[r.property.status as PropertyStatus]?.tone ?? 'slate'}>{STATUS_META[r.property.status as PropertyStatus]?.label}</Badge>}
                </div>
                {r.details && <p className="mt-1 text-sm text-slate-600">“{r.details}”</p>}
                <p className="mt-1 text-xs text-slate-400">Por {r.reporter?.fullName} · {fromNow(r.createdAt)}{r.resolution && ` · ${r.resolution}`}</p>
              </div>
              {r.status === 'OPEN' && (
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="ghost" onClick={() => resolve.mutate({ id: r.id, st: 'DISMISSED' })}>Descartar</Button>
                  <Button size="sm" variant="outline" icon={UserCheck} onClick={() => resolve.mutate({ id: r.id, st: 'RESOLVED' })}>Resuelto</Button>
                  <Button size="sm" variant="danger" icon={Ban} onClick={() => resolve.mutate({ id: r.id, st: 'RESOLVED', block: true })}>Bloquear inmueble</Button>
                </div>
              )}
            </div>
          ))}
          <Pagination page={data.page} pages={data.pages} onChange={setPage} />
        </div>
      ) : <EmptyState icon={Flag} title="Sin reportes" description="No hay reportes en este estado. ¡Buena señal!" />}
    </div>
  );
}

/* ───────────────────────── Usuarios ───────────────────────── */
export function AdminUsers() {
  const qc = useQueryClient();
  const [role, setRole] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const { data, isLoading } = useQuery({ queryKey: ['admin-users', role, q, page], queryFn: () => AdminApi.users({ role, q, page }), placeholderData: keepPreviousData });
  const update = useMutation({
    mutationFn: ({ id, body }: { id: string; body: any }) => AdminApi.updateUser(id, body),
    onSuccess: () => {
      toast.success('Usuario actualizado');
      qc.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const ROLE: Record<Role, string> = { TENANT: 'Inquilino', OWNER: 'Propietario', ADMIN: 'Admin' };
  return (
    <div className="animate-fade-in">
      <PageHeader title="Usuarios" subtitle="Gestión de cuentas y permisos" actions={<SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Nombre, correo o teléfono" />} />
      <div className="mb-5"><Tabs value={role} onChange={(v) => { setRole(v); setPage(1); }} items={[{ value: '', label: 'Todos' }, { value: 'TENANT', label: 'Inquilinos' }, { value: 'OWNER', label: 'Propietarios' }, { value: 'ADMIN', label: 'Administradores' }]} /></div>
      {isLoading ? <PageLoader /> : data?.items.length ? (
        <>
          <TableCard>
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-slate-50"><tr><th className={th}>Usuario</th><th className={th}>Rol</th><th className={th}>Teléfono</th><th className={th}>Registro</th><th className={th}>Estado</th><th className={th}></th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/60">
                    <td className={td}><div className="flex items-center gap-3"><Avatar name={u.fullName} url={u.avatarUrl} size={34} /><div><p className="font-semibold">{u.fullName}</p><p className="text-xs text-slate-500">{u.email}</p></div></div></td>
                    <td className={td}><div className="flex items-center gap-1.5"><Badge tone={u.role === 'OWNER' ? 'orange' : u.role === 'ADMIN' ? 'navy' : 'cyan'}>{ROLE[u.role]}</Badge>{u.role === 'OWNER' && u.isVerified && <ShieldCheck className="h-4 w-4 text-emerald-500" />}</div></td>
                    <td className={`${td} text-slate-600`}>{u.phone ?? '—'}</td>
                    <td className={`${td} text-slate-500`}>{date(u.createdAt)}</td>
                    <td className={td}><Badge tone={u.isActive ? 'green' : 'red'}>{u.isActive ? 'Activo' : 'Suspendido'}</Badge></td>
                    <td className={`${td} text-right`}>
                      {u.role !== 'ADMIN' && (
                        <Button size="sm" variant={u.isActive ? 'ghost' : 'outline'} className={u.isActive ? 'text-red-600' : ''} onClick={() => update.mutate({ id: u.id, body: { isActive: !u.isActive } })}>
                          {u.isActive ? 'Suspender' : 'Reactivar'}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableCard>
          <Pagination page={data.page} pages={data.pages} onChange={setPage} />
        </>
      ) : <EmptyState icon={Users} title="Sin usuarios" />}
    </div>
  );
}
