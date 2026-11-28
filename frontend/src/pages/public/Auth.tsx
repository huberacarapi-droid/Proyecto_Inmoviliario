import { zodResolver } from '@hookform/resolvers/zod';
import clsx from 'clsx';
import { Building2, KeyRound, Lock, Mail, Phone, Search, ShieldCheck, User } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { Logo, LogoFull } from '@/components/Logo';
import { Button, Input } from '@/components/ui';
import { errorMessage } from '@/lib/api';
import { AuthApi } from '@/lib/services';
import { homeForRole, useAuth } from '@/store/auth';

function AuthShell({ children, title, subtitle }: { children: ReactNode; title: string; subtitle: string }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-navy-800 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 opacity-40 [background:radial-gradient(60%_50%_at_90%_10%,#1598B5_0%,transparent_60%),radial-gradient(50%_50%_at_0%_100%,#E86A17_0%,transparent_55%)]" />
        <Link to="/" className="relative"><LogoFull className="h-28 w-auto rounded-2xl" /></Link>
        <div className="relative max-w-md">
          <h2 className="text-4xl font-extrabold leading-tight">La forma segura de alquilar o dar en anticrético en Bolivia.</h2>
          <div className="mt-8 space-y-4">
            {[
              { i: ShieldCheck, t: 'Propietarios verificados con documento de identidad' },
              { i: Search, t: 'Búsqueda conversacional con inteligencia artificial' },
              { i: KeyRound, t: 'Contacto directo, sin comisiones de intermediarios' },
            ].map(({ i: I, t }) => (
              <div key={t} className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10"><I className="h-5 w-5 text-cyan-300" /></span><span className="text-navy-100">{t}</span></div>
            ))}
          </div>
        </div>
        <p className="relative text-sm text-navy-300">«Gestión inmobiliaria inteligente»</p>
      </div>
      <div className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md animate-fade-in">
          <Link to="/" className="mb-8 inline-block lg:hidden"><Logo /></Link>
          <h1 className="text-3xl font-extrabold text-navy-900">{title}</h1>
          <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}

const loginSchema = z.object({
  email: z.string().email('Correo inválido'),
  password: z.string().min(1, 'Ingresa tu contraseña'),
});

const DEMO = [
  { label: 'Inquilino', email: 'inquilino@inmomind.bo', password: 'Demo2026!' },
  { label: 'Propietario', email: 'propietario@inmomind.bo', password: 'Demo2026!' },
  { label: 'Admin', email: 'admin@inmomind.bo', password: 'Admin2026!' },
];

export function LoginPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const setSession = useAuth((s) => s.setSession);
  const { register, handleSubmit, setValue, formState } = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });

  useEffect(() => {
    if (params.get('expired')) toast('Tu sesión expiró, vuelve a ingresar', { icon: '⏳' });
  }, [params]);

  const onSubmit = handleSubmit(async (v) => {
    try {
      const { accessToken, user } = await AuthApi.login(v.email, v.password);
      setSession(accessToken, user);
      toast.success(`¡Hola, ${user.fullName.split(' ')[0]}!`);
      const next = params.get('next');
      navigate(next && next.startsWith('/') ? next : homeForRole(user.role), { replace: true });
    } catch (e) {
      toast.error(errorMessage(e, 'No se pudo iniciar sesión'));
    }
  });

  return (
    <AuthShell title="Bienvenido de nuevo" subtitle="Ingresa a tu cuenta de InmoMind AI">
      <form onSubmit={onSubmit} className="space-y-4">
        <Input label="Correo electrónico" type="email" icon={Mail} placeholder="tu@correo.com" autoComplete="email" error={formState.errors.email?.message} {...register('email')} />
        <Input label="Contraseña" type="password" icon={Lock} placeholder="••••••••" autoComplete="current-password" error={formState.errors.password?.message} {...register('password')} />
        <Button type="submit" block size="lg" loading={formState.isSubmitting}>Ingresar</Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        ¿No tienes cuenta? <Link to="/register" className="font-bold text-brand-600 hover:underline">Regístrate gratis</Link>
      </p>
      <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Cuentas de demostración</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {DEMO.map((d) => (
            <button
              key={d.label}
              type="button"
              onClick={() => {
                setValue('email', d.email);
                setValue('password', d.password);
              }}
              className="chip justify-center py-2"
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>
    </AuthShell>
  );
}

const registerSchema = z
  .object({
    fullName: z.string().min(3, 'Ingresa tu nombre completo'),
    email: z.string().email('Correo inválido'),
    phone: z.string().regex(/^[0-9+\s-]{7,20}$/, 'Teléfono inválido').optional().or(z.literal('')),
    password: z.string().min(8, 'Mínimo 8 caracteres'),
    confirm: z.string(),
    terms: z.literal(true, { errorMap: () => ({ message: 'Debes aceptar los términos' }) }),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Las contraseñas no coinciden' });

export function RegisterPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [role, setRole] = useState<'TENANT' | 'OWNER'>(params.get('role') === 'OWNER' ? 'OWNER' : 'TENANT');
  const setSession = useAuth((s) => s.setSession);
  const { register, handleSubmit, formState } = useForm<z.infer<typeof registerSchema>>({ resolver: zodResolver(registerSchema) });

  const onSubmit = handleSubmit(async (v) => {
    try {
      const { accessToken, user } = await AuthApi.register({
        fullName: v.fullName,
        email: v.email,
        phone: v.phone || undefined,
        password: v.password,
        role,
      });
      setSession(accessToken, user);
      toast.success('¡Cuenta creada con éxito!');
      navigate(role === 'OWNER' ? '/owner/verificacion' : '/app/asistente', { replace: true });
    } catch (e) {
      toast.error(errorMessage(e, 'No se pudo crear la cuenta'));
    }
  });

  return (
    <AuthShell title="Crea tu cuenta" subtitle="Es gratis y toma menos de un minuto">
      <div className="mb-6 grid grid-cols-2 gap-3">
        {[
          { v: 'TENANT' as const, icon: Search, t: 'Busco vivienda', d: 'Inquilino / cliente' },
          { v: 'OWNER' as const, icon: Building2, t: 'Quiero publicar', d: 'Propietario' },
        ].map((o) => (
          <button
            key={o.v}
            type="button"
            onClick={() => setRole(o.v)}
            className={clsx('rounded-2xl border-2 p-4 text-left transition', role === o.v ? 'border-brand-500 bg-brand-50/60' : 'border-slate-200 hover:border-slate-300')}
          >
            <o.icon className={clsx('h-6 w-6', role === o.v ? 'text-brand-500' : 'text-slate-400')} />
            <p className="mt-2 text-sm font-bold">{o.t}</p>
            <p className="text-xs text-slate-500">{o.d}</p>
          </button>
        ))}
      </div>
      <form onSubmit={onSubmit} className="space-y-4">
        <Input label="Nombre completo" icon={User} placeholder="María Quispe" error={formState.errors.fullName?.message} {...register('fullName')} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Correo" type="email" icon={Mail} placeholder="tu@correo.com" error={formState.errors.email?.message} {...register('email')} />
          <Input label="Celular" icon={Phone} placeholder="+591 7xxxxxxx" error={formState.errors.phone?.message} {...register('phone')} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Contraseña" type="password" icon={Lock} error={formState.errors.password?.message} {...register('password')} />
          <Input label="Confirmar" type="password" icon={Lock} error={formState.errors.confirm?.message} {...register('confirm')} />
        </div>
        <label className="flex items-start gap-2 text-sm text-slate-600">
          <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-brand-500" {...register('terms')} />
          <span>Acepto los términos de uso y la política de tratamiento de datos personales.</span>
        </label>
        {formState.errors.terms && <p className="-mt-2 text-xs font-medium text-red-600">{formState.errors.terms.message}</p>}
        <Button type="submit" block size="lg" loading={formState.isSubmitting}>
          {role === 'OWNER' ? 'Crear cuenta de propietario' : 'Crear cuenta'}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        ¿Ya tienes cuenta? <Link to="/login" className="font-bold text-brand-600 hover:underline">Ingresa</Link>
      </p>
    </AuthShell>
  );
}

export function NotFoundPage() {
  return (
    <div className="grid min-h-screen place-items-center bg-slate-50 px-6 text-center">
      <div>
        <Logo className="mb-8" />
        <p className="text-7xl font-extrabold text-navy-800">404</p>
        <p className="mt-2 text-slate-500">La página que buscas no existe o fue movida.</p>
        <Link to="/"><Button className="mt-6">Volver al inicio</Button></Link>
      </div>
    </div>
  );
}
