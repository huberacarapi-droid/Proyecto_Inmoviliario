import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, CalendarClock, Edit3, Eye, Megaphone, MoreVertical, Pause, Play, Plus, Trash2, Unlock, UserCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { Badge, Button, EmptyState, Img, Modal, PageHeader, PageLoader, Tabs } from '@/components/ui';
import { errorMessage } from '@/lib/api';
import { MODALITY_LABEL, PLAN_LABEL, STATUS_META } from '@/lib/constants';
import { date, daysLeft, priceLabel } from '@/lib/format';
import { PropertiesApi } from '@/lib/services';
import type { PropertyCard } from '@/types';

type Filter = 'ALL' | 'ACTIVE' | 'DRAFT' | 'OTHER';

export default function OwnerProperties() {
  const qc = useQueryClient();
  const { data = [], isLoading } = useQuery({ queryKey: ['my-properties'], queryFn: PropertiesApi.mine });
  const [filter, setFilter] = useState<Filter>('ALL');
  const [menu, setMenu] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<PropertyCard | null>(null);

  const status = useMutation({
    mutationFn: ({ id, s }: { id: string; s: string }) => PropertiesApi.setStatus(id, s),
    onSuccess: () => {
      toast.success('Estado actualizado');
      qc.invalidateQueries({ queryKey: ['my-properties'] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const remove = useMutation({
    mutationFn: (id: string) => PropertiesApi.remove(id),
    onSuccess: () => {
      toast.success('Inmueble eliminado');
      setToDelete(null);
      qc.invalidateQueries({ queryKey: ['my-properties'] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const filtered = useMemo(
    () =>
      data.filter((p) =>
        filter === 'ALL' ? true : filter === 'ACTIVE' ? p.status === 'ACTIVE' : filter === 'DRAFT' ? ['DRAFT', 'PENDING_PAYMENT'].includes(p.status) : ['PAUSED', 'EXPIRED', 'RENTED', 'BLOCKED'].includes(p.status),
      ),
    [data, filter],
  );

  if (isLoading) return <PageLoader />;
  return (
    <div className="animate-fade-in">
      <PageHeader title="Mis inmuebles" subtitle="Administra tus publicaciones, planes y estados" actions={<Link to="/owner/inmuebles/nuevo"><Button icon={Plus}>Nuevo inmueble</Button></Link>} />
      <div className="mb-5">
        <Tabs
          value={filter}
          onChange={setFilter}
          items={[
            { value: 'ALL', label: 'Todos', count: data.length },
            { value: 'ACTIVE', label: 'Publicados', count: data.filter((p) => p.status === 'ACTIVE').length },
            { value: 'DRAFT', label: 'Borradores', count: data.filter((p) => ['DRAFT', 'PENDING_PAYMENT'].includes(p.status)).length },
            { value: 'OTHER', label: 'Pausados / vencidos', count: data.filter((p) => ['PAUSED', 'EXPIRED', 'RENTED', 'BLOCKED'].includes(p.status)).length },
          ]}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Building2} title="No hay inmuebles aquí" description="Registra tu inmueble en pocos pasos: datos, ubicación, fotos y plan." action={<Link to="/owner/inmuebles/nuevo"><Button icon={Plus}>Registrar inmueble</Button></Link>} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filtered.map((p) => {
            const meta = STATUS_META[p.status];
            const needsPublish = ['DRAFT', 'PENDING_PAYMENT', 'EXPIRED'].includes(p.status);
            return (
              <div key={p.id} className="card flex flex-col overflow-hidden sm:flex-row">
                <Img src={p.coverUrl} className="h-44 w-full object-cover sm:h-auto sm:w-48" />
                <div className="flex min-w-0 flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                      <Badge tone="slate">{PLAN_LABEL[p.plan]}</Badge>
                    </div>
                    <div className="relative">
                      <button onClick={() => setMenu(menu === p.id ? null : p.id)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100" aria-label="Acciones"><MoreVertical className="h-4 w-4" /></button>
                      {menu === p.id && (
                        <div className="absolute right-0 z-20 mt-1 w-48 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 text-sm shadow-lift" onMouseLeave={() => setMenu(null)}>
                          <Link to={`/app/inmueble/${p.id}`} className="flex items-center gap-2 px-3 py-2 hover:bg-slate-50"><Eye className="h-4 w-4" /> Vista previa</Link>
                          {p.status === 'ACTIVE' && <button onClick={() => status.mutate({ id: p.id, s: 'PAUSED' })} className="flex w-full items-center gap-2 px-3 py-2 hover:bg-slate-50"><Pause className="h-4 w-4" /> Pausar</button>}
                          {p.status === 'PAUSED' && <button onClick={() => status.mutate({ id: p.id, s: 'ACTIVE' })} className="flex w-full items-center gap-2 px-3 py-2 hover:bg-slate-50"><Play className="h-4 w-4" /> Reactivar</button>}
                          {['ACTIVE', 'PAUSED'].includes(p.status) && <button onClick={() => status.mutate({ id: p.id, s: 'RENTED' })} className="flex w-full items-center gap-2 px-3 py-2 hover:bg-slate-50"><UserCheck className="h-4 w-4" /> Marcar ocupado</button>}
                          <button onClick={() => setToDelete(p)} className="flex w-full items-center gap-2 px-3 py-2 text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /> Eliminar</button>
                        </div>
                      )}
                    </div>
                  </div>
                  <h3 className="mt-2 line-clamp-1 font-bold">{p.title}</h3>
                  <p className="text-sm text-slate-500">{MODALITY_LABEL[p.modality]} · {p.zone} · <b className="text-navy-800">{priceLabel(p.price, p.currency, p.modality)}</b></p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> {p.viewsCount} vistas</span>
                    <span className="inline-flex items-center gap-1"><Unlock className="h-3.5 w-3.5" /> {p.unlocksCount} contactos</span>
                    {p.status === 'ACTIVE' && <span className="inline-flex items-center gap-1"><CalendarClock className="h-3.5 w-3.5" /> vence {date(p.expiresAt)} ({daysLeft(p.expiresAt)} d)</span>}
                  </div>
                  <div className="mt-auto flex gap-2 pt-4">
                    <Link to={`/owner/inmuebles/${p.id}/editar`} className="flex-1"><Button variant="outline" size="sm" block icon={Edit3}>Editar</Button></Link>
                    {needsPublish ? (
                      <Link to={`/owner/inmuebles/${p.id}/publicar`} className="flex-1"><Button size="sm" block icon={Megaphone}>{p.status === 'EXPIRED' ? 'Renovar' : 'Publicar'}</Button></Link>
                    ) : p.status === 'ACTIVE' ? (
                      <Link to={`/owner/inmuebles/${p.id}/publicar`} className="flex-1"><Button size="sm" variant="secondary" block>Extender</Button></Link>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Eliminar inmueble"
        size="sm"
        footer={<><Button variant="ghost" onClick={() => setToDelete(null)}>Cancelar</Button><Button variant="danger" loading={remove.isPending} onClick={() => toDelete && remove.mutate(toDelete.id)}>Eliminar</Button></>}
      >
        <p className="text-sm text-slate-600">¿Seguro que deseas eliminar «{toDelete?.title}»? Esta acción no se puede deshacer.</p>
      </Modal>
    </div>
  );
}
