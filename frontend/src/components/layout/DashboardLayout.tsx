import clsx from 'clsx';
import { ExternalLink, Menu, X, type LucideIcon } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { useAuth } from '@/store/auth';
import { NotificationBell, UserMenu } from './Shared';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  badge?: number;
  mobile?: boolean;
}

/** Layout de panel (PROPIETARIO / ADMIN): barra lateral en escritorio, cajón + barra inferior en móvil. */
export function DashboardLayout({
  items,
  title,
  profilePath,
  footer,
}: {
  items: NavItem[];
  title: string;
  profilePath: string;
  footer?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const user = useAuth((s) => s.user);
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const nav = (
    <nav className="flex flex-1 flex-col gap-1 px-3">
      {items.map((it) => (
        <NavLink
          key={it.to}
          to={it.to}
          end={it.end}
          className={({ isActive }) =>
            clsx(
              'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition',
              isActive ? 'bg-white/10 text-white shadow-inner' : 'text-navy-200 hover:bg-white/5 hover:text-white',
            )
          }
        >
          <it.icon className="h-[18px] w-[18px]" />
          <span className="flex-1">{it.label}</span>
          {!!it.badge && <span className="rounded-full bg-brand-500 px-2 py-0.5 text-[10px] font-bold text-white">{it.badge}</span>}
        </NavLink>
      ))}
    </nav>
  );

  const sidebar = (
    <div className="flex h-full flex-col bg-navy-800 py-5">
      <div className="mb-6 px-5">
        <Logo light size={36} />
        <p className="mt-4 rounded-lg bg-white/5 px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest text-cyan-300">{title}</p>
      </div>
      {nav}
      <div className="mt-4 space-y-3 px-5">
        {footer}
        <Link to="/app" className="flex items-center gap-2 text-xs font-semibold text-navy-200 hover:text-white">
          <ExternalLink className="h-3.5 w-3.5" /> Ver portal de búsqueda
        </Link>
      </div>
    </div>
  );

  const mobileItems = items.filter((i) => i.mobile).slice(0, 5);

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">{sidebar}</aside>

      {open && (
        <div className="fixed inset-0 z-[1600] lg:hidden">
          <div className="absolute inset-0 bg-navy-950/60" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 animate-fade-in">
            {sidebar}
            <button onClick={() => setOpen(false)} className="absolute right-3 top-4 rounded-lg p-2 text-white/70 hover:bg-white/10" aria-label="Cerrar">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200/70 bg-white/90 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-2">
            <button onClick={() => setOpen(true)} className="rounded-xl p-2 text-navy-700 hover:bg-slate-100 lg:hidden" aria-label="Menú">
              <Menu className="h-5 w-5" />
            </button>
            <div className="lg:hidden"><Logo size={30} /></div>
            <p className="hidden text-sm text-slate-500 lg:block">
              Hola, <span className="font-bold text-navy-800">{user?.fullName.split(' ')[0]}</span> 👋
            </p>
          </div>
          <div className="flex items-center gap-1">
            <NotificationBell />
            <UserMenu profilePath={profilePath} />
          </div>
        </header>
        <main className={clsx('mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8', mobileItems.length && 'pb-24 lg:pb-8')}>
          <Outlet />
        </main>
      </div>

      {mobileItems.length > 0 && (
        <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur lg:hidden">
          <div className="grid" style={{ gridTemplateColumns: `repeat(${mobileItems.length}, 1fr)` }}>
            {mobileItems.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => clsx('relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold', isActive ? 'text-brand-500' : 'text-slate-500')}>
                <n.icon className="h-5 w-5" />
                {n.label.split(' ')[0]}
                {!!n.badge && <span className="absolute right-[28%] top-1 h-2 w-2 rounded-full bg-brand-500" />}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
