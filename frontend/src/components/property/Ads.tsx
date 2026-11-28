import { useMutation } from '@tanstack/react-query';
import { Crown, Gift, Lock, Megaphone, PlayCircle, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { Button, Modal } from '@/components/ui';
import { errorMessage } from '@/lib/api';
import { PropertiesApi } from '@/lib/services';
import { useAuth } from '@/store/auth';
import type { PropertyDetail } from '@/types';

const BANNERS = [
  { brand: 'FibraNet Andina', text: 'Internet de fibra el mismo día de tu mudanza', bg: 'from-cyan-600 to-navy-800' },
  { brand: 'Mudanzas Illimani Express', text: 'Mudanzas seguras en La Paz y El Alto', bg: 'from-brand-500 to-brand-700' },
  { brand: 'Muebles Altiplano', text: '20% de descuento para usuarios InmoMind', bg: 'from-navy-700 to-navy-900' },
];

/** Banner publicitario (se oculta con el Pase sin anuncios). */
export function AdBanner({ className = '' }: { className?: string }) {
  const user = useAuth((s) => s.user);
  const [i] = useState(() => Math.floor(Math.random() * BANNERS.length));
  if (user?.hasAdFreePass) return null;
  const b = BANNERS[i];
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-r ${b.bg} p-4 text-white ${className}`}>
      <span className="absolute right-3 top-2 text-[10px] font-semibold uppercase tracking-wider text-white/60">Publicidad</span>
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/15">
          <Megaphone className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold">{b.brand}</p>
          <p className="truncate text-xs text-white/80">{b.text}</p>
        </div>
      </div>
    </div>
  );
}

/**
 * Modal de anuncio recompensado: el usuario ve un anuncio breve para
 * desbloquear detalles completos, recorrido 360°/3D y contacto del propietario.
 */
export function UnlockModal({
  open,
  onClose,
  property,
  onUnlocked,
}: {
  open: boolean;
  onClose: () => void;
  property: PropertyDetail;
  onUnlocked: (p: PropertyDetail) => void;
}) {
  const user = useAuth((s) => s.user);
  const [session, setSession] = useState<Awaited<ReturnType<typeof PropertiesApi.adSession>> | null>(null);
  const [left, setLeft] = useState(0);

  const start = useMutation({
    mutationFn: () => PropertiesApi.adSession(property.id),
    onSuccess: (s) => {
      setSession(s);
      setLeft(s.minSeconds);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const unlock = useMutation({
    mutationFn: () => PropertiesApi.unlock(property.id, session?.adToken),
    onSuccess: (p) => {
      toast.success('¡Detalles desbloqueados!');
      onUnlocked(p);
      onClose();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  useEffect(() => {
    if (!open) {
      setSession(null);
      setLeft(0);
    }
  }, [open]);

  useEffect(() => {
    if (!session || left <= 0) return;
    const t = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(t);
  }, [session, left]);

  if (!user) {
    return (
      <Modal open={open} onClose={onClose} title="Desbloquear contacto" size="sm">
        <div className="text-center">
          <span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-500">
            <Lock className="h-7 w-7" />
          </span>
          <p className="text-sm text-slate-600">Inicia sesión gratis para ver el contacto del propietario, la dirección exacta y el recorrido inmersivo.</p>
          <div className="mt-5 grid gap-2">
            <Link to={`/login?next=/app/inmueble/${property.id}`}><Button block>Iniciar sesión</Button></Link>
            <Link to="/register"><Button block variant="outline">Crear cuenta gratis</Button></Link>
          </div>
        </div>
      </Modal>
    );
  }

  const progress = session ? ((session.minSeconds - left) / session.minSeconds) * 100 : 0;

  return (
    <Modal open={open} onClose={onClose} title="Desbloquear detalles y contacto" size="sm">
      {!session ? (
        <div className="space-y-4">
          <ul className="space-y-2 text-sm text-slate-600">
            {['Teléfono y correo del propietario verificado', 'Dirección exacta en el mapa', 'Recorrido 360°, plano y modelo 3D (según plan)'].map((t) => (
              <li key={t} className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-cyan-500" />{t}</li>
            ))}
          </ul>
          <Button block icon={PlayCircle} loading={start.isPending} onClick={() => start.mutate()}>
            Ver anuncio breve y desbloquear
          </Button>
          <Link to="/app/pase" onClick={onClose} className="flex items-center justify-between rounded-xl border border-brand-200 bg-brand-50 p-3 text-sm">
            <span className="flex items-center gap-2 font-semibold text-brand-700"><Crown className="h-4 w-4" /> Pase sin anuncios</span>
            <span className="font-bold text-brand-700">Bs 10 / 7 días</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-2xl p-6 text-white" style={{ background: `linear-gradient(135deg, ${session.sponsor.color}, #0D2240)` }}>
            <span className="absolute right-3 top-3 rounded-full bg-black/25 px-2 py-0.5 text-[10px] font-bold uppercase">Anuncio · {left > 0 ? `${left}s` : 'listo'}</span>
            <Gift className="mb-3 h-8 w-8" />
            <p className="text-xl font-extrabold">{session.sponsor.brand}</p>
            <p className="mt-1 text-sm text-white/85">{session.sponsor.text}</p>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-brand-500 transition-all duration-1000" style={{ width: `${progress}%` }} />
          </div>
          <Button block disabled={left > 0} loading={unlock.isPending} onClick={() => unlock.mutate()}>
            {left > 0 ? `Espera ${left} segundos…` : 'Ver detalles completos'}
          </Button>
        </div>
      )}
    </Modal>
  );
}
