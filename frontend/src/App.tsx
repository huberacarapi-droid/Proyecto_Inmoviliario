import { useQuery } from '@tanstack/react-query';
import { Building2, CalendarCheck, CircleDollarSign, Flag, IdCard, LayoutDashboard, Plus, Receipt, ShieldCheck, Users } from 'lucide-react';
import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ProtectedRoute } from '@/components/layout/Shared';
import { TenantLayout } from '@/components/layout/TenantLayout';
import { PageLoader } from '@/components/ui';
import { AdminApi, AuthApi, VisitsApi } from '@/lib/services';
import Landing from '@/pages/public/Landing';
import { LoginPage, NotFoundPage, RegisterPage } from '@/pages/public/Auth';
import { useAuth } from '@/store/auth';

// Carga diferida por módulo para reducir el bundle inicial
const TenantHome = lazy(() => import('@/pages/tenant/TenantHome'));
const Explore = lazy(() => import('@/pages/tenant/Explore'));
const Assistant = lazy(() => import('@/pages/tenant/Assistant'));
const PropertyDetail = lazy(() => import('@/pages/tenant/PropertyDetail'));
const FavoritesPage = lazy(() => import('@/pages/tenant/TenantPages').then((m) => ({ default: m.FavoritesPage })));
const AlertsPage = lazy(() => import('@/pages/tenant/TenantPages').then((m) => ({ default: m.AlertsPage })));
const VisitsPage = lazy(() => import('@/pages/tenant/TenantPages').then((m) => ({ default: m.VisitsPage })));
const AdFreePassPage = lazy(() => import('@/pages/tenant/TenantPages').then((m) => ({ default: m.AdFreePassPage })));
const ProfilePage = lazy(() => import('@/pages/shared/Profile'));
const OwnerDashboard = lazy(() => import('@/pages/owner/OwnerDashboard'));
const OwnerProperties = lazy(() => import('@/pages/owner/OwnerProperties'));
const PropertyForm = lazy(() => import('@/pages/owner/PropertyForm'));
const PublishPage = lazy(() => import('@/pages/owner/OwnerPages').then((m) => ({ default: m.PublishPage })));
const OwnerVisitsPage = lazy(() => import('@/pages/owner/OwnerPages').then((m) => ({ default: m.OwnerVisitsPage })));
const OwnerPaymentsPage = lazy(() => import('@/pages/owner/OwnerPages').then((m) => ({ default: m.OwnerPaymentsPage })));
const VerificationPage = lazy(() => import('@/pages/owner/OwnerPages').then((m) => ({ default: m.VerificationPage })));
const AdminDashboard = lazy(() => import('@/pages/admin/AdminPages').then((m) => ({ default: m.AdminDashboard })));
const AdminVerifications = lazy(() => import('@/pages/admin/AdminPages').then((m) => ({ default: m.AdminVerifications })));
const AdminProperties = lazy(() => import('@/pages/admin/AdminPages').then((m) => ({ default: m.AdminProperties })));
const AdminPayments = lazy(() => import('@/pages/admin/AdminPages').then((m) => ({ default: m.AdminPayments })));
const AdminReports = lazy(() => import('@/pages/admin/AdminPages').then((m) => ({ default: m.AdminReports })));
const AdminUsers = lazy(() => import('@/pages/admin/AdminPages').then((m) => ({ default: m.AdminUsers })));

function OwnerShell() {
  const user = useAuth((s) => s.user);
  const { data: visits } = useQuery({ queryKey: ['owner-visits'], queryFn: VisitsApi.owner });
  const pending = visits?.filter((v) => v.status === 'PENDING').length ?? 0;
  return (
    <DashboardLayout
      title="Panel del propietario"
      profilePath="/owner/perfil"
      items={[
        { to: '/owner', label: 'Resumen', icon: LayoutDashboard, end: true, mobile: true },
        { to: '/owner/inmuebles', label: 'Mis inmuebles', icon: Building2, mobile: true },
        { to: '/owner/inmuebles/nuevo', label: 'Nuevo inmueble', icon: Plus, mobile: true },
        { to: '/owner/visitas', label: 'Visitas', icon: CalendarCheck, badge: pending, mobile: true },
        { to: '/owner/pagos', label: 'Pagos', icon: Receipt },
        { to: '/owner/verificacion', label: 'Verificación', icon: ShieldCheck, mobile: true },
      ]}
      footer={
        <div className={`rounded-xl p-3 text-xs ${user?.isVerified ? 'bg-emerald-500/15 text-emerald-200' : 'bg-amber-500/15 text-amber-200'}`}>
          {user?.isVerified ? '✓ Propietario Verificado' : '⚠ Identidad sin verificar'}
        </div>
      }
    />
  );
}

function AdminShell() {
  const { data } = useQuery({ queryKey: ['admin-stats'], queryFn: AdminApi.stats });
  return (
    <DashboardLayout
      title="Administración"
      profilePath="/admin/perfil"
      items={[
        { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true, mobile: true },
        { to: '/admin/verificaciones', label: 'Verificaciones', icon: IdCard, badge: data?.pending.verifications, mobile: true },
        { to: '/admin/inmuebles', label: 'Inmuebles', icon: Building2, mobile: true },
        { to: '/admin/pagos', label: 'Pagos', icon: CircleDollarSign, badge: data?.pending.payments, mobile: true },
        { to: '/admin/reportes', label: 'Reportes', icon: Flag, badge: data?.pending.reports },
        { to: '/admin/usuarios', label: 'Usuarios', icon: Users, mobile: true },
      ]}
    />
  );
}

/** Refresca los datos del usuario al iniciar (p. ej. verificación aprobada o pase activado). */
function SessionSync() {
  const { token, setUser } = useAuth();
  useEffect(() => {
    if (token) AuthApi.me().then(setUser).catch(() => undefined);
  }, [token, setUser]);
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  const S = (el: JSX.Element) => <Suspense fallback={<PageLoader />}>{el}</Suspense>;
  return (
    <>
      <SessionSync />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Interfaz del inquilino (exploración pública, acciones con sesión) */}
        <Route path="/app" element={<TenantLayout />}>
          <Route index element={S(<TenantHome />)} />
          <Route path="explorar" element={S(<Explore />)} />
          <Route path="asistente" element={S(<Assistant />)} />
          <Route path="inmueble/:id" element={S(<PropertyDetail />)} />
          <Route path="favoritos" element={<ProtectedRoute roles={['TENANT']}>{S(<FavoritesPage />)}</ProtectedRoute>} />
          <Route path="alertas" element={<ProtectedRoute roles={['TENANT']}>{S(<AlertsPage />)}</ProtectedRoute>} />
          <Route path="visitas" element={<ProtectedRoute roles={['TENANT']}>{S(<VisitsPage />)}</ProtectedRoute>} />
          <Route path="pase" element={<ProtectedRoute roles={['TENANT']}>{S(<AdFreePassPage />)}</ProtectedRoute>} />
          <Route path="perfil" element={<ProtectedRoute>{S(<ProfilePage />)}</ProtectedRoute>} />
        </Route>

        {/* Interfaz del propietario */}
        <Route path="/owner" element={<ProtectedRoute roles={['OWNER']}><OwnerShell /></ProtectedRoute>}>
          <Route index element={S(<OwnerDashboard />)} />
          <Route path="inmuebles" element={S(<OwnerProperties />)} />
          <Route path="inmuebles/nuevo" element={S(<PropertyForm />)} />
          <Route path="inmuebles/:id/editar" element={S(<PropertyForm key="edit" />)} />
          <Route path="inmuebles/:id/publicar" element={S(<PublishPage />)} />
          <Route path="visitas" element={S(<OwnerVisitsPage />)} />
          <Route path="pagos" element={S(<OwnerPaymentsPage />)} />
          <Route path="verificacion" element={S(<VerificationPage />)} />
          <Route path="perfil" element={S(<ProfilePage />)} />
        </Route>

        {/* Administración */}
        <Route path="/admin" element={<ProtectedRoute roles={['ADMIN']}><AdminShell /></ProtectedRoute>}>
          <Route index element={S(<AdminDashboard />)} />
          <Route path="verificaciones" element={S(<AdminVerifications />)} />
          <Route path="inmuebles" element={S(<AdminProperties />)} />
          <Route path="pagos" element={S(<AdminPayments />)} />
          <Route path="reportes" element={S(<AdminReports />)} />
          <Route path="usuarios" element={S(<AdminUsers />)} />
          <Route path="perfil" element={S(<ProfilePage />)} />
        </Route>

        <Route path="/inicio" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}
