import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { Bell, CheckCheck, LogOut, User as UserIcon } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Avatar } from '@/components/ui';
import { fromNow } from '@/lib/format';
import { NotificationsApi } from '@/lib/services';
import { homeForRole, useAuth } from '@/store/auth';
import type { Role } from '@/types';

export function ProtectedRoute({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const { user, token } = useAuth();
  const location = useLocation();
  if (!token || !user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homeForRole(user.role)} replace />;
  return <>{children}</>;
}

function useClickOutside(onOut: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && onOut();
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [onOut]);
  return ref;
}

export function NotificationBell({ dark = false }: { dark?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useClickOutside(() => setOpen(false));
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data } = useQuery({ queryKey: ['notifications'], queryFn: NotificationsApi.list, refetchInterval: 45_000 });
  const readAll = useMutation({
    mutationFn: NotificationsApi.readAll,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });
  const unread = data?.unread ?? 0;

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className={clsx('relative grid h-10 w-10 place-items-center rounded-xl transition', dark ? 'text-white hover:bg-white/10' : 'text-navy-700 hover:bg-slate-100')}
        aria-label="Notificaciones"
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-brand-500 px-1 text-[10px] font-bold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-[1500] mt-2 w-[min(92vw,380px)] overflow-hidden rounded-2xl border border-slate-200 bg-white text-navy-800 shadow-lift animate-fade-in">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <p className="font-bold">Notificaciones</p>
            {unread > 0 && (
              <button onClick={() => readAll.mutate()} className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-600 hover:underline">
                <CheckCheck className="h-3.5 w-3.5" /> Marcar leídas
              </button>
            )}
          </div>
          <div className="max-h-96 overflow-y-auto">
            {!data?.items.length && <p className="p-6 text-center text-sm text-slate-500">No tienes notificaciones</p>}
            {data?.items.map((n) => (
              <button
                key={n.id}
                onClick={() => {
                  setOpen(false);
                  if (!n.read) NotificationsApi.read(n.id).then(() => qc.invalidateQueries({ queryKey: ['notifications'] }));
                  if (n.link) navigate(n.link);
                }}
                className={clsx('flex w-full gap-3 border-b border-slate-50 px-4 py-3 text-left transition hover:bg-slate-50', !n.read && 'bg-cyan-50/40')}
              >
                <span className={clsx('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-brand-500')} />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{n.title}</span>
                  {n.body && <span className="line-clamp-2 block text-xs text-slate-500">{n.body}</span>}
                  <span className="mt-0.5 block text-[11px] text-slate-400">{fromNow(n.createdAt)}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function UserMenu({ profilePath, dark = false }: { profilePath: string; dark?: boolean }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useClickOutside(() => setOpen(false));
  const navigate = useNavigate();
  const qc = useQueryClient();
  if (!user) return null;
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className={clsx('flex items-center gap-2 rounded-xl p-1 pr-2 transition', dark ? 'hover:bg-white/10' : 'hover:bg-slate-100')}>
        <Avatar name={user.fullName} url={user.avatarUrl} size={34} />
        <span className={clsx('hidden text-left text-sm leading-tight md:block', dark ? 'text-white' : 'text-navy-800')}>
          <span className="block max-w-[140px] truncate font-semibold">{user.fullName.split(' ')[0]}</span>
        </span>
      </button>
      {open && (
        <div className="absolute right-0 z-[1500] mt-2 w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white py-2 text-navy-800 shadow-lift animate-fade-in">
          <div className="border-b border-slate-100 px-4 pb-3 pt-1">
            <p className="truncate text-sm font-bold">{user.fullName}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
          </div>
          <Link to={profilePath} onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-slate-50">
            <UserIcon className="h-4 w-4" /> Mi perfil
          </Link>
          <button
            onClick={() => {
              logout();
              qc.clear();
              navigate('/');
            }}
            className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50"
          >
            <LogOut className="h-4 w-4" /> Cerrar sesión
          </button>
        </div>
      )}
    </div>
  );
}
