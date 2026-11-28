import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import {
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  IdCard,
  Mail,
  MessageCircle,
  PartyPopper,
  Phone,
  Receipt,
  ShieldAlert,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useParams } from 'react-router-dom';
import { QrPaymentCard } from '@/components/QrPayment';
import { Avatar, Badge, Button, EmptyState, Img, Input, Modal, PageHeader, PageLoader, Select, Tabs, Textarea } from '@/components/ui';
import { errorMessage, uploadFile } from '@/lib/api';
import { PAYMENT_META, PLAN_LABEL, VISIT_META } from '@/lib/constants';
import { date, dateTime, money, priceLabel } from '@/lib/format';
import { AuthApi, PaymentsApi, PropertiesApi, VerificationApi, VisitsApi } from '@/lib/services';
import { useAuth } from '@/store/auth';
import type { Payment, Plan, Visit } from '@/types';

/* ───────────────────────── Publicar / renovar ───────────────────────── */
export function PublishPage() {
  const { id = '' } = useParams();
  const user = useAuth((s) => s.user);
  const qc = useQueryClient();
  const { data: p, isLoading } = useQuery({ queryKey: ['edit-property', id], queryFn: () => PropertiesApi.getForEdit(id) });
  const plans = useQuery({ queryKey: ['plans'], queryFn: PropertiesApi.plans });
  const [plan, setPlan] = useState<Plan | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);

  const create = useMutation({
    mutationFn: () => PaymentsApi.publication(id, plan ?? p!.plan),
    onSuccess: setPayment,
    onError: (e) => toast.error(errorMessage(e)),
  });

  if (isLoading || !p) return <PageLoader />;
  const selected = plan ?? p.plan;
  const panoramas = (p.media ?? []).filter((m) => m.type === 'PANORAMA').length;

  if (payment?.status === 'PAID') {
    return (
      <div className="mx-auto max-w-lg animate-fade-in text-center">
        <span className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-emerald-500 text-white"><PartyPopper className="h-10 w-10" /></span>
        <h1 className="mt-6 text-3xl font-extrabold">¡Tu inmueble está publicado!</h1>
        <p className="mt-2 text-slate-500">«{p.title}» ya aparece en el mapa y enviamos alertas a los clientes con búsquedas compatibles.</p>
        <div className="mt-8 flex flex-col justify-center gap-2 sm:flex-row">
          <Link to={`/app/inmueble/${p.id}`}><Button variant="outline">Ver publicación</Button></Link>
          <Link to="/owner/inmuebles"><Button>Ir a mis inmuebles</Button></Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl animate-fade-in">
      <PageHeader title={p.status === 'ACTIVE' ? 'Extender publicación' : p.status === 'EXPIRED' ? 'Renovar publicación' : 'Publicar inmueble'} subtitle={p.title} />
      {!user?.isVerified && (
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center">
          <ShieldAlert className="h-6 w-6 text-amber-600" />
          <p className="flex-1 text-sm text-amber-900">Necesitas el sello <b>Propietario Verificado</b> para publicar. Es rápido y protege a los inquilinos de estafas.</p>
          <Link to="/owner/verificacion"><Button size="sm" variant="navy">Verificarme</Button></Link>
        </div>
      )}
      {!payment ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-3">
            {plans.data?.map((pl) => {
              const blocked = panoramas > pl.maxPanoramas;
              return (
                <button key={pl.code} disabled={blocked} onClick={() => setPlan(pl.code)} className={clsx('card flex w-full items-start gap-4 p-5 text-left transition', selected === pl.code ? 'ring-2 ring-brand-500' : 'hover:shadow-lift', blocked && 'cursor-not-allowed opacity-50')}>
                  <span className={clsx('mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2', selected === pl.code ? 'border-brand-500 bg-brand-500' : 'border-slate-300')}>
                    {selected === pl.code && <Check className="h-3 w-3 text-white" />}
                  </span>
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold">{pl.name}</p>
                      <p className="text-xl font-extrabold">Bs {pl.price}<span className="text-xs font-medium text-slate-500"> / {pl.days} días</span></p>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{pl.features.join(' · ')}</p>
                    {blocked && <p className="mt-1 text-xs font-semibold text-red-600">Tienes {panoramas} fotos 360°; este plan no las admite.</p>}
                  </div>
                </button>
              );
            })}
          </div>
          <div className="card h-fit space-y-4 p-5">
            <Img src={p.coverUrl} className="h-36 w-full rounded-xl object-cover" />
            <div>
              <p className="font-bold">{p.title}</p>
              <p className="text-sm text-slate-500">{p.zone} · {priceLabel(p.price, p.currency, p.modality)}</p>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-4 text-sm"><span>Plan</span><b>{PLAN_LABEL[selected]}</b></div>
            <div className="flex justify-between text-sm"><span>Total</span><b className="text-lg">{money(plans.data?.find((x) => x.code === selected)?.price ?? 0, 'BOB')}</b></div>
            <Button block size="lg" loading={create.isPending} disabled={!user?.isVerified} onClick={() => create.mutate()}>Generar QR de pago</Button>
            <p className="text-center text-[11px] text-slate-400">Sin comisiones sobre el alquiler o anticrético.</p>
          </div>
        </div>
      ) : (
        <QrPaymentCard
          payment={payment}
          onDone={(pay) => {
            setPayment(pay);
            qc.invalidateQueries({ queryKey: ['my-properties'] });
            qc.invalidateQueries({ queryKey: ['owner-stats'] });
          }}
        />
      )}
    </div>
  );
}

/* ───────────────────────── Visitas (propietario) ───────────────────────── */
export function OwnerVisitsPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['owner-visits'], queryFn: VisitsApi.owner });
  const [tab, setTab] = useState<'PENDING' | 'ACCEPTED' | 'ALL'>('PENDING');
  const [reply, setReply] = useState<{ visit: Visit; status: 'ACCEPTED' | 'REJECTED' } | null>(null);
  const [text, setText] = useState('');

  const update = useMutation({
    mutationFn: ({ id, status, msg }: { id: string; status: string; msg?: string }) => VisitsApi.update(id, status, msg),
    onSuccess: () => {
      toast.success('Respuesta enviada al cliente');
      setReply(null);
      setText('');
      qc.invalidateQueries({ queryKey: ['owner-visits'] });
      qc.invalidateQueries({ queryKey: ['owner-stats'] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  if (isLoading) return <PageLoader />;
  const list = (data ?? []).filter((v) => tab === 'ALL' || v.status === tab);
  return (
    <div className="animate-fade-in">
      <PageHeader title="Solicitudes de visita" subtitle="Responde rápido: los clientes valoran la atención oportuna" />
      <div className="mb-5">
        <Tabs value={tab} onChange={setTab} items={[
          { value: 'PENDING', label: 'Pendientes', count: data?.filter((v) => v.status === 'PENDING').length },
          { value: 'ACCEPTED', label: 'Confirmadas', count: data?.filter((v) => v.status === 'ACCEPTED').length },
          { value: 'ALL', label: 'Todas', count: data?.length },
        ]} />
      </div>
      {list.length ? (
        <div className="space-y-3">
          {list.map((v) => (
            <div key={v.id} className="card p-4">
              <div className="flex flex-col gap-4 md:flex-row md:items-center">
                <div className="flex flex-1 items-center gap-3">
                  <Avatar name={v.tenant?.fullName} size={44} />
                  <div className="min-w-0">
                    <p className="font-bold">{v.tenant?.fullName}</p>
                    <p className="truncate text-xs text-slate-500">para «{v.property.title}»</p>
                    <p className="mt-1 inline-flex items-center gap-1 text-sm font-semibold"><CalendarCheck className="h-4 w-4 text-cyan-600" />{dateTime(v.preferredDate)}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={VISIT_META[v.status].tone}>{VISIT_META[v.status].label}</Badge>
                  {v.status === 'PENDING' && (
                    <>
                      <Button size="sm" variant="outline" icon={X} onClick={() => setReply({ visit: v, status: 'REJECTED' })}>Rechazar</Button>
                      <Button size="sm" icon={Check} onClick={() => setReply({ visit: v, status: 'ACCEPTED' })}>Aceptar</Button>
                    </>
                  )}
                  {v.status === 'ACCEPTED' && <Button size="sm" variant="secondary" onClick={() => update.mutate({ id: v.id, status: 'COMPLETED' })}>Marcar realizada</Button>}
                </div>
              </div>
              {v.message && <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">“{v.message}”</p>}
              {v.status === 'ACCEPTED' && v.tenant && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {v.tenant.phone && <a href={`https://wa.me/${v.tenant.phone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer"><Button size="sm" variant="ghost" icon={MessageCircle}>WhatsApp</Button></a>}
                  {v.tenant.phone && <a href={`tel:${v.tenant.phone}`}><Button size="sm" variant="ghost" icon={Phone}>{v.tenant.phone}</Button></a>}
                  <a href={`mailto:${v.tenant.email}`}><Button size="sm" variant="ghost" icon={Mail}>{v.tenant.email}</Button></a>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <EmptyState icon={CalendarCheck} title="Sin solicitudes" description="Cuando un cliente solicite visitar tu inmueble aparecerá aquí." />
      )}
      <Modal
        open={!!reply}
        onClose={() => setReply(null)}
        size="sm"
        title={reply?.status === 'ACCEPTED' ? 'Confirmar visita' : 'Rechazar visita'}
        footer={<><Button variant="ghost" onClick={() => setReply(null)}>Cancelar</Button><Button variant={reply?.status === 'ACCEPTED' ? 'primary' : 'danger'} loading={update.isPending} onClick={() => reply && update.mutate({ id: reply.visit.id, status: reply.status, msg: text || undefined })}>Enviar</Button></>}
      >
        <Textarea label="Mensaje para el cliente (opcional)" value={text} onChange={(e) => setText(e.target.value)} placeholder={reply?.status === 'ACCEPTED' ? 'Te espero en la puerta del edificio. Toca el timbre 3B.' : 'Lo siento, ese horario no está disponible. ¿Podría ser otro día?'} />
      </Modal>
    </div>
  );
}

/* ───────────────────────── Pagos (propietario) ───────────────────────── */
export function OwnerPaymentsPage() {
  const { data, isLoading } = useQuery({ queryKey: ['my-payments'], queryFn: PaymentsApi.mine });
  if (isLoading) return <PageLoader />;
  const total = (data ?? []).filter((p) => p.status === 'PAID').reduce((a, p) => a + p.amount, 0);
  return (
    <div className="animate-fade-in">
      <PageHeader title="Pagos y facturación" subtitle={`Total invertido en publicaciones: ${money(total, 'BOB')}`} />
      {data?.length ? (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
                <tr><th className="px-4 py-3">Referencia</th><th className="px-4 py-3">Concepto</th><th className="px-4 py-3">Inmueble</th><th className="px-4 py-3">Fecha</th><th className="px-4 py-3 text-right">Monto</th><th className="px-4 py-3">Estado</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-mono text-xs font-bold">{p.reference}</td>
                    <td className="px-4 py-3">{p.planInfo?.name ?? 'Pase sin anuncios'}{p.concept === 'RENEWAL' && <Badge tone="cyan" className="ml-2">Renovación</Badge>}</td>
                    <td className="max-w-[220px] truncate px-4 py-3 text-slate-600">{p.property?.title ?? '—'}</td>
                    <td className="px-4 py-3 text-slate-500">{date(p.paidAt ?? p.createdAt)}</td>
                    <td className="px-4 py-3 text-right font-bold">{money(p.amount, 'BOB')}</td>
                    <td className="px-4 py-3"><Badge tone={PAYMENT_META[p.status].tone}>{PAYMENT_META[p.status].label}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <EmptyState icon={Receipt} title="Sin pagos registrados" description="Tus pagos de publicación aparecerán aquí." />
      )}
    </div>
  );
}

/* ───────────────────────── Verificación de identidad ───────────────────────── */
function DocUpload({ label, hint, value, onChange, icon: Icon }: { label: string; hint: string; value?: string; onChange: (k: string) => void; icon: typeof IdCard }) {
  const ref = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');
  return (
    <button type="button" onClick={() => ref.current?.click()} className={clsx('flex w-full items-center gap-3 rounded-2xl border-2 border-dashed p-4 text-left transition', value ? 'border-emerald-400 bg-emerald-50/50' : 'border-slate-300 hover:border-cyan-400')}>
      <span className={clsx('grid h-11 w-11 shrink-0 place-items-center rounded-xl', value ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-500')}>
        {value ? <CheckCircle2 className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold">{label}</span>
        <span className="block truncate text-xs text-slate-500">{value ? name || 'Archivo cargado' : hint}</span>
      </span>
      {loading ? <span className="text-xs text-slate-400">Subiendo…</span> : <Upload className="h-4 w-4 text-slate-400" />}
      <input
        ref={ref}
        type="file"
        accept="image/*,.pdf"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          setLoading(true);
          try {
            const r = await uploadFile(f, true);
            setName(f.name);
            onChange(r.key!);
          } catch (err) {
            toast.error(errorMessage(err));
          } finally {
            setLoading(false);
          }
        }}
      />
    </button>
  );
}

export function VerificationPage() {
  const qc = useQueryClient();
  const setUser = useAuth((s) => s.setUser);
  const { data, isLoading } = useQuery({
    queryKey: ['verification'],
    queryFn: async () => {
      const v = await VerificationApi.me();
      if (v.isVerified) setUser(await AuthApi.me());
      return v;
    },
  });
  const [form, setForm] = useState({ documentNumber: '', documentIssuer: 'LP', supportDocType: 'SERVICIO_BASICO', documentFrontKey: '', documentBackKey: '', supportDocKey: '', selfieKey: '' });
  const submit = useMutation({
    mutationFn: () => VerificationApi.submit({ ...form, selfieKey: form.selfieKey || undefined }),
    onSuccess: () => {
      toast.success('Documentos enviados. Te avisaremos cuando sean revisados.');
      qc.invalidateQueries({ queryKey: ['verification'] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  if (isLoading) return <PageLoader />;
  const req = data?.request;

  if (data?.isVerified) {
    return (
      <div className="mx-auto max-w-xl animate-fade-in text-center">
        <span className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-emerald-500 text-white"><ShieldCheck className="h-10 w-10" /></span>
        <h1 className="mt-6 text-3xl font-extrabold">Eres Propietario Verificado</h1>
        <p className="mt-2 text-slate-500">Tus publicaciones muestran el sello de confianza. {req?.reviewedAt && `Verificado el ${date(req.reviewedAt)}.`}</p>
        <Link to="/owner/inmuebles/nuevo"><Button className="mt-6">Publicar un inmueble</Button></Link>
      </div>
    );
  }
  if (req?.status === 'PENDING') {
    return (
      <div className="mx-auto max-w-xl animate-fade-in text-center">
        <span className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-amber-500 text-white"><Clock className="h-10 w-10" /></span>
        <h1 className="mt-6 text-3xl font-extrabold">Verificación en revisión</h1>
        <p className="mt-2 text-slate-500">Recibimos tus documentos el {dateTime(req.createdAt)}. Normalmente respondemos en menos de 24 horas.</p>
        <Link to="/owner/inmuebles/nuevo"><Button variant="outline" className="mt-6">Mientras tanto, registra tu inmueble</Button></Link>
      </div>
    );
  }

  const ready = form.documentNumber && form.documentFrontKey && form.documentBackKey && form.supportDocKey;
  return (
    <div className="mx-auto max-w-3xl animate-fade-in">
      <PageHeader title="Verificación de identidad" subtitle="Obtén el sello «Propietario Verificado» y genera confianza en los inquilinos" />
      {req?.status === 'REJECTED' && (
        <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <b>Tu solicitud anterior fue rechazada:</b> {req.reviewNotes ?? 'Documentos ilegibles'}. Vuelve a enviarlos.
        </div>
      )}
      <div className="card space-y-5 p-6">
        <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
          <Input label="Número de C.I." value={form.documentNumber} onChange={(e) => setForm({ ...form, documentNumber: e.target.value.toUpperCase() })} placeholder="1234567" />
          <Select label="Expedido en" value={form.documentIssuer} onChange={(e) => setForm({ ...form, documentIssuer: e.target.value })}>
            {['LP', 'CB', 'SC', 'OR', 'PT', 'CH', 'TJ', 'BE', 'PD'].map((d) => <option key={d}>{d}</option>)}
          </Select>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <DocUpload label="C.I. — anverso" hint="Foto nítida, sin reflejos" icon={IdCard} value={form.documentFrontKey} onChange={(k) => setForm({ ...form, documentFrontKey: k })} />
          <DocUpload label="C.I. — reverso" hint="Foto nítida, sin reflejos" icon={IdCard} value={form.documentBackKey} onChange={(k) => setForm({ ...form, documentBackKey: k })} />
        </div>
        <Select label="Respaldo del inmueble" value={form.supportDocType} onChange={(e) => setForm({ ...form, supportDocType: e.target.value })}>
          <option value="SERVICIO_BASICO">Factura de servicio básico (luz / agua)</option>
          <option value="FOLIO_REAL">Folio real / Derechos Reales</option>
          <option value="IMPUESTOS">Comprobante de impuestos municipales</option>
          <option value="OTRO">Otro documento del inmueble</option>
        </Select>
        <DocUpload label="Documento de respaldo" hint="Debe coincidir con tu nombre o la dirección del inmueble" icon={FileText} value={form.supportDocKey} onChange={(k) => setForm({ ...form, supportDocKey: k })} />
        <DocUpload label="Selfie con tu C.I. (opcional)" hint="Agiliza la revisión" icon={IdCard} value={form.selfieKey} onChange={(k) => setForm({ ...form, selfieKey: k })} />
        <div className="rounded-xl bg-navy-50 p-4 text-xs text-navy-700">
          🔒 Tus documentos se almacenan de forma privada y solo el equipo de verificación puede verlos. Nunca se muestran a otros usuarios.
        </div>
        <Button block size="lg" disabled={!ready} loading={submit.isPending} onClick={() => submit.mutate()}>Enviar para verificación</Button>
      </div>
    </div>
  );
}

