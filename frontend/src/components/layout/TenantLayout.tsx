import clsx from 'clsx';
import { Bell, Bot, CalendarCheck, Compass, Heart, Home, User } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui';
import { useAuth } from '@/store/auth';
import { NotificationBell, UserMenu } from './Shared';

const NAV = [
  { to: '/app', label: 'Inicio', icon: Home, end: true },
  { to: '/app/explorar', label: 'Explorar mapa', icon: Compass },
  { to: '/app/asistente', label: 'Asistente IA', icon: Bot },
  { to: '/app/favoritos', label: 'Favoritos', icon: Heart, auth: true },
  { to: '/app/visitas', label: 'Visitas', icon: CalendarCheck, auth: true },
  { to: '/app/alertas', label: 'Alertas', icon: Bell, auth: true },
];

/** Interfaz del INQUILINO: estilo app móvil con barra inferior y cabecera en escritorio. */
export function TenantLayout() {
  const user = useAuth((s) => s.user);
  const { pathname } = useLocation();
  const fullBleed = pathname.startsWith('/app/explorar') || pathname.startsWith('/app/asistente');

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-[1100] border-b border-slate-200/70 bg-white/90 backdrop-blur">
        <div className="container-app flex h-16 items-center justify-between gap-4">
          <Link to="/app"><Logo size={34} /></Link>
          <nav className="hidden items-center gap-1 lg:flex">
            {NAV.filter((n) => !n.auth || user).map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  clsx('inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition', isActive ? 'bg-navy-800 text-white' : 'text-navy-700 hover:bg-slate-100')
                }
              >
                <n.icon className="h-4 w-4" /> {n.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-1">
            {user ? (
              <>
                {user.role !== 'TENANT' && (
                  <Link to={user.role === 'ADMIN' ? '/admin' : '/owner'} className="mr-2 hidden sm:block">
                    <Button size="sm" variant="outline">Ir a mi panel</Button>
                  </Link>
                )}
                <NotificationBell />
                <UserMenu profilePath="/app/perfil" />
              </>
            ) : (
              <>
                <Link to="/login"><Button size="sm" variant="ghost">Ingresar</Button></Link>
                <Link to="/register" className="hidden sm:block"><Button size="sm">Crear cuenta</Button></Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className={clsx(fullBleed ? '' : 'container-app py-6 pb-24 sm:py-8 lg:pb-8')}>
        <Outlet />
      </main>

      {/* Barra inferior móvil */}
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-[1100] border-t border-slate-200 bg-white/95 backdrop-blur lg:hidden">
        <div className="grid grid-cols-5">
          {[
            { to: '/app', label: 'Inicio', icon: Home, end: true },
            { to: '/app/explorar', label: 'Mapa', icon: Compass },
            { to: '/app/asistente', label: 'IA', icon: Bot, center: true },
            { to: '/app/favoritos', label: 'Favoritos', icon: Heart },
            { to: user ? '/app/perfil' : '/login', label: user ? 'Perfil' : 'Ingresar', icon: User },
          ].map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) => clsx('flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold', isActive ? 'text-brand-500' : 'text-slate-500')}
            >
              {n.center ? (
                <span className="-mt-6 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-lg shadow-brand-500/40">
                  <n.icon className="h-6 w-6" />
                </span>
              ) : (
                <n.icon className="h-5 w-5" />
              )}
              {n.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
