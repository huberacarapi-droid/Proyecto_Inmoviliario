import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  BadgeCheck,
  Bot,
  Box,
  Building2,
  Check,
  KeyRound,
  MapPinned,
  QrCode,
  Rotate3d,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Logo } from '@/components/Logo';
import { PropertyCard, PropertyCardSkeleton } from '@/components/property/PropertyCard';
import { Button } from '@/components/ui';
import { PaymentsApi, PropertiesApi } from '@/lib/services';
import { homeForRole, useAuth } from '@/store/auth';

const FEATURES = [
  { icon: Bot, title: 'Asistente con IA', text: 'Conversa como con un amigo: zona, presupuesto, mascotas o garaje. La IA entiende y filtra por ti.', color: 'bg-cyan-500' },
  { icon: ShieldCheck, title: 'Anti-estafas', text: 'Propietarios verificados con C.I. y respaldo del inmueble. Sello «Propietario Verificado».', color: 'bg-emerald-500' },
  { icon: MapPinned, title: 'Inteligencia de entorno', text: 'Colegios, universidades, salud, teleférico y mercados cercanos detectados automáticamente.', color: 'bg-brand-500' },
  { icon: Rotate3d, title: 'Recorridos 360° y 3D', text: 'Visualiza el inmueble con fotos 360°, plano del sitio o modelo 3D antes de visitarlo.', color: 'bg-navy-700' },
];

export default function Landing() {
  const navigate = useNavigate();
  const user = useAuth((s) => s.user);
  const [q, setQ] = useState('');
  const { data: featured, isLoading } = useQuery({ queryKey: ['featured'], queryFn: PropertiesApi.featured });
  const { data: pricing } = useQuery({ queryKey: ['pricing'], queryFn: PaymentsApi.pricing });

  const askAi = (text: string) => navigate(`/app/asistente?q=${encodeURIComponent(text)}`);

  return (
    <div className="bg-white">
      {/* NAV */}
      <header className="absolute inset-x-0 top-0 z-30">
        <div className="container-app flex h-20 items-center justify-between">
          <Logo light />
          <nav className="hidden items-center gap-7 text-sm font-semibold text-navy-100 md:flex">
            <a href="#como-funciona" className="hover:text-white">Cómo funciona</a>
            <a href="#propietarios" className="hover:text-white">Propietarios</a>
            <a href="#planes" className="hover:text-white">Planes</a>
            <Link to="/app/explorar" className="hover:text-white">Explorar</Link>
          </nav>
          <div className="flex items-center gap-2">
            {user ? (
              <Link to={homeForRole(user.role)}><Button size="sm">Ir a mi panel</Button></Link>
            ) : (
              <>
                <Link to="/login" className="hidden sm:block"><Button size="sm" variant="ghost" className="text-white hover:bg-white/10">Ingresar</Button></Link>
                <Link to="/register"><Button size="sm">Crear cuenta</Button></Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="relative overflow-hidden bg-navy-800 pb-24 pt-32 text-white sm:pb-32 sm:pt-40">
        <div className="absolute inset-0 opacity-40 [background:radial-gradient(60%_60%_at_80%_20%,#1598B5_0%,transparent_60%),radial-gradient(50%_50%_at_10%_90%,#E86A17_0%,transparent_55%)]" />
        <div className="absolute inset-0 opacity-[.07] [background-image:linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] [background-size:44px_44px]" />
        <div className="container-app relative grid items-center gap-14 lg:grid-cols-[1.1fr_.9fr]">
          <div className="animate-fade-in">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-cyan-200">
              <Sparkles className="h-3.5 w-3.5" /> Proptech boliviana · La Paz y El Alto
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] sm:text-5xl lg:text-6xl">
              Encuentra tu próximo hogar <span className="bg-gradient-to-r from-brand-400 to-cyan-300 bg-clip-text text-transparent">sin estafas ni vueltas</span>
            </h1>
            <p className="mt-5 max-w-xl text-base text-navy-100 sm:text-lg">
              Alquileres y anticréticos verificados, con un asistente de inteligencia artificial que entiende lo que buscas y te los muestra en un mapa interactivo.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                askAi(q || 'Busco departamento en alquiler');
              }}
              className="mt-8 flex max-w-xl items-center gap-2 rounded-2xl bg-white p-2 shadow-2xl shadow-navy-950/40"
            >
              <Bot className="ml-2 h-5 w-5 shrink-0 text-cyan-500" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Ej: depa en Sopocachi hasta Bs 3.000 con garaje"
                className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm text-navy-800 placeholder:text-slate-400 focus:outline-none sm:text-base"
              />
              <Button type="submit" icon={Send} className="shrink-0">
                <span className="hidden sm:inline">Preguntar a la IA</span>
              </Button>
            </form>
            <div className="mt-4 flex flex-wrap gap-2">
              {['Anticrético en Zona Sur', 'Cuarto cerca de la UMSA', 'Acepta mascotas en Miraflores'].map((s) => (
                <button key={s} onClick={() => askAi(s)} className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-navy-100 transition hover:bg-white/10">
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Mockup de app */}
          <div className="relative mx-auto hidden w-full max-w-sm lg:block">
            <div className="absolute -inset-6 rounded-[3rem] bg-gradient-to-br from-cyan-500/30 to-brand-500/30 blur-2xl" />
            <div className="relative rounded-[2.5rem] border-[10px] border-navy-950 bg-slate-50 p-4 shadow-2xl">
              <div className="mb-4 flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-navy-800 text-white"><Bot className="h-5 w-5" /></span>
                <div><p className="text-sm font-bold text-navy-800">Asistente InmoMind</p><p className="text-[11px] text-emerald-600">● en línea</p></div>
              </div>
              <div className="space-y-2.5 text-[13px]">
                <div className="ml-auto max-w-[80%] rounded-2xl rounded-br-md bg-brand-500 px-3 py-2 text-white">Busco depa en Sopocachi, tengo un perrito 🐶</div>
                <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-white px-3 py-2 text-navy-700 shadow-sm">¡Genial! ¿Alquiler o anticrético, y cuál es tu presupuesto?</div>
                <div className="ml-auto max-w-[80%] rounded-2xl rounded-br-md bg-brand-500 px-3 py-2 text-white">Alquiler, hasta Bs 3.500</div>
                <div className="max-w-[85%] rounded-2xl rounded-bl-md bg-white px-3 py-2 text-navy-700 shadow-sm">Encontré <b>3 opciones verificadas</b> que aceptan mascotas 📍</div>
              </div>
              <div className="mt-4 overflow-hidden rounded-2xl bg-white shadow-card">
                <div className="relative h-28 bg-[linear-gradient(135deg,#CDEFF6,#EEF2F8)]">
                  {[[30, 40], [55, 25], [70, 60]].map(([x, y], i) => (
                    <span key={i} className="absolute rounded-full border-2 border-white bg-brand-500 px-2 py-0.5 text-[10px] font-bold text-white shadow" style={{ left: `${x}%`, top: `${y}%` }}>Bs{3 + i / 10}k</span>
                  ))}
                </div>
                <div className="flex items-center justify-between p-3">
                  <div><p className="text-sm font-extrabold text-navy-900">Bs 3.200/mes</p><p className="text-[11px] text-slate-500">Sopocachi · 2 dorm · Garaje</p></div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700"><BadgeCheck className="h-3 w-3" /> Verificado</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="container-app -mt-14 relative z-10">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <div key={f.title} className="card p-6 transition hover:-translate-y-1 hover:shadow-lift">
              <span className={`grid h-12 w-12 place-items-center rounded-2xl text-white ${f.color}`}><f.icon className="h-6 w-6" /></span>
              <h3 className="mt-4 text-lg font-bold">{f.title}</h3>
              <p className="mt-1.5 text-sm text-slate-500">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CÓMO FUNCIONA */}
      <section id="como-funciona" className="container-app py-20 sm:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-bold uppercase tracking-widest text-brand-500">Para inquilinos</p>
          <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">De la búsqueda a la visita, en minutos</h2>
          <p className="mt-3 text-slate-500">Olvídate de revisar decenas de grupos y llamar a números que no responden.</p>
        </div>
        <div className="mt-14 grid gap-6 md:grid-cols-4">
          {[
            { icon: Bot, t: 'Cuéntale a la IA', d: 'Modalidad, zona, presupuesto y preferencias.' },
            { icon: MapPinned, t: 'Explora el mapa', d: 'Pines compatibles con beneficios del entorno.' },
            { icon: Rotate3d, t: 'Recorre en 360°/3D', d: 'Desbloquea detalles con un anuncio breve.' },
            { icon: KeyRound, t: 'Agenda tu visita', d: 'Contacta solo a propietarios verificados.' },
          ].map((s, i) => (
            <div key={s.t} className="relative text-center">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-navy-50 text-navy-700"><s.icon className="h-7 w-7" /></span>
              <span className="absolute left-1/2 top-0 ml-5 grid h-6 w-6 place-items-center rounded-full bg-brand-500 text-xs font-bold text-white">{i + 1}</span>
              <h3 className="mt-4 font-bold">{s.t}</h3>
              <p className="mt-1 text-sm text-slate-500">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* DESTACADOS */}
      <section className="bg-slate-50 py-20">
        <div className="container-app">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="text-sm font-bold uppercase tracking-widest text-cyan-600">Publicaciones verificadas</p>
              <h2 className="mt-2 text-3xl font-extrabold">Inmuebles destacados</h2>
            </div>
            <Link to="/app/explorar" className="hidden sm:block"><Button variant="outline" icon={Search}>Ver todos en el mapa</Button></Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {isLoading ? Array.from({ length: 4 }).map((_, i) => <PropertyCardSkeleton key={i} />) : featured?.slice(0, 8).map((p) => <PropertyCard key={p.id} property={p} />)}
          </div>
        </div>
      </section>

      {/* PROPIETARIOS */}
      <section id="propietarios" className="container-app grid items-center gap-12 py-20 sm:py-28 lg:grid-cols-2">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-brand-500">Para propietarios</p>
          <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">Alquila más rápido, sin comisiones elevadas</h2>
          <p className="mt-4 text-slate-500">Publica desde Bs 20, recibe interesados reales y destaca tu inmueble con recorridos 360° o un modelo 3D.</p>
          <ul className="mt-6 space-y-3">
            {[
              { i: BadgeCheck, t: 'Sello de Propietario Verificado que genera confianza' },
              { i: TrendingUp, t: 'Sugerencia de precio competitivo con IA según la zona' },
              { i: QrCode, t: 'Pago fácil por QR y publicación inmediata' },
              { i: Building2, t: 'Panel con visitas, vistas, contactos y vencimientos' },
            ].map(({ i: I, t }) => (
              <li key={t} className="flex items-start gap-3"><span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600"><I className="h-4 w-4" /></span><span className="text-sm font-medium text-navy-700">{t}</span></li>
            ))}
          </ul>
          <Link to="/register?role=OWNER"><Button size="lg" className="mt-8" icon={ArrowRight}>Publicar mi inmueble</Button></Link>
        </div>
        <div className="relative">
          <div className="card overflow-hidden p-6">
            <p className="text-sm font-bold">Sugerencia de precio IA</p>
            <p className="text-xs text-slate-500">Departamento · 2 dorm · 80 m² · Sopocachi</p>
            <div className="mt-6 flex items-end justify-between">
              <div><p className="text-xs text-slate-500">Mínimo</p><p className="text-lg font-bold">Bs 3.250</p></div>
              <div className="text-center"><p className="text-xs font-semibold text-brand-600">Recomendado</p><p className="text-3xl font-extrabold text-navy-900">Bs 3.600</p></div>
              <div className="text-right"><p className="text-xs text-slate-500">Máximo</p><p className="text-lg font-bold">Bs 3.950</p></div>
            </div>
            <div className="relative mt-4 h-3 rounded-full bg-gradient-to-r from-cyan-200 via-brand-300 to-brand-500">
              <span className="absolute left-1/2 top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white bg-navy-800 shadow" />
            </div>
            <div className="mt-6 grid grid-cols-3 gap-3 text-center">
              {[['1.240', 'Vistas'], ['86', 'Contactos'], ['9', 'Visitas']].map(([v, l]) => (
                <div key={l} className="rounded-xl bg-slate-50 p-3"><p className="text-xl font-extrabold text-navy-900">{v}</p><p className="text-xs text-slate-500">{l}</p></div>
              ))}
            </div>
            <p className="mt-3 text-center text-[11px] text-slate-400">Vista ilustrativa del panel del propietario</p>
          </div>
        </div>
      </section>

      {/* PLANES */}
      <section id="planes" className="bg-navy-800 py-20 text-white sm:py-28">
        <div className="container-app">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-bold uppercase tracking-widest text-cyan-300">Tarifas accesibles</p>
            <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">Elige cómo mostrar tu inmueble</h2>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {(pricing?.plans ?? []).map((p) => (
              <div key={p.code} className={`relative rounded-3xl p-7 ${p.featured ? 'bg-white text-navy-800 shadow-2xl ring-4 ring-brand-500' : 'bg-white/5 ring-1 ring-white/10'}`}>
                {p.featured && <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-500 px-3 py-1 text-xs font-bold text-white">Más completo</span>}
                <div className="flex items-center gap-2">
                  {p.code === 'MODEL3D' ? <Box className="h-5 w-5 text-brand-500" /> : p.code === 'TOUR360' ? <Rotate3d className="h-5 w-5 text-cyan-400" /> : <MapPinned className="h-5 w-5 text-cyan-400" />}
                  <h3 className="font-bold">{p.name}</h3>
                </div>
                <p className="mt-4 text-4xl font-extrabold">Bs {p.price}<span className={`text-sm font-medium ${p.featured ? 'text-slate-500' : 'text-navy-200'}`}> / {p.days} días</span></p>
                <ul className="mt-6 space-y-2.5 text-sm">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-center gap-2"><Check className={`h-4 w-4 ${p.featured ? 'text-brand-500' : 'text-cyan-400'}`} />{f}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-8 text-center text-sm text-navy-200">
            ¿Buscas vivienda? Es gratis. Activa el <b className="text-white">Pase sin anuncios</b> por solo Bs {pricing?.adFreePass.price ?? 10} / {pricing?.adFreePass.days ?? 7} días.
          </p>
        </div>
      </section>

      {/* CTA */}
      <section className="container-app py-20">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-500 to-brand-700 px-8 py-14 text-center text-white sm:px-16">
          <h2 className="text-3xl font-extrabold sm:text-4xl">Gestión inmobiliaria inteligente</h2>
          <p className="mx-auto mt-3 max-w-xl text-brand-50">Conectamos inquilinos y propietarios bolivianos con inteligencia artificial, mapas interactivos y verificación segura.</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/app/asistente"><Button size="lg" variant="navy" icon={Bot}>Buscar con IA</Button></Link>
            <Link to="/register?role=OWNER"><Button size="lg" variant="outline" className="border-white/40 bg-white/10 text-white hover:bg-white/20">Soy propietario</Button></Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white">
        <div className="container-app flex flex-col items-center justify-between gap-4 py-8 text-sm text-slate-500 sm:flex-row">
          <Logo size={30} />
          <p>© {new Date().getFullYear()} InmoMind AI · La Paz, Bolivia · Proyecto INF-264 UMSA</p>
        </div>
      </footer>
    </div>
  );
}
