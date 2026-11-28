import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Bot, Building, Crown, GraduationCap, Home, KeyRound, PawPrint, Send } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AdBanner } from '@/components/property/Ads';
import { PropertyCard, PropertyCardSkeleton } from '@/components/property/PropertyCard';
import { Button } from '@/components/ui';
import { useFavorites } from '@/lib/hooks';
import { PropertiesApi } from '@/lib/services';
import { useAuth } from '@/store/auth';

const QUICK = [
  { icon: KeyRound, label: 'Alquiler', to: '/app/explorar?modality=ALQUILER', color: 'bg-navy-800' },
  { icon: Building, label: 'Anticrético', to: '/app/explorar?modality=ANTICRETICO', color: 'bg-cyan-500' },
  { icon: PawPrint, label: 'Con mascotas', to: '/app/explorar?petsAllowed=true', color: 'bg-brand-500' },
  { icon: GraduationCap, label: 'Cerca de la U', to: '/app/explorar?nearCategory=UNIVERSITY', color: 'bg-violet-600' },
];

const ZONES = [
  { name: 'Sopocachi', img: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=600&q=60' },
  { name: 'Miraflores', img: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=600&q=60' },
  { name: 'Zona Sur', img: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=600&q=60' },
  { name: 'Ciudad Satélite', img: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=600&q=60' },
];

export default function TenantHome() {
  const user = useAuth((s) => s.user);
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const fav = useFavorites();
  const { data: featured, isLoading } = useQuery({ queryKey: ['featured'], queryFn: PropertiesApi.featured });
  const { data: recent } = useQuery({ queryKey: ['recent'], queryFn: () => PropertiesApi.search({ sort: 'recent', limit: 4 }) });

  return (
    <div className="space-y-10 animate-fade-in">
      {/* Hero IA */}
      <section className="relative overflow-hidden rounded-3xl bg-navy-800 p-6 text-white sm:p-10">
        <div className="absolute inset-0 opacity-40 [background:radial-gradient(50%_70%_at_100%_0%,#1598B5_0%,transparent_60%),radial-gradient(40%_60%_at_0%_100%,#E86A17_0%,transparent_60%)]" />
        <div className="relative max-w-2xl">
          <p className="text-sm font-semibold text-cyan-200">{user ? `Hola, ${user.fullName.split(' ')[0]} 👋` : 'Bienvenido a InmoMind AI'}</p>
          <h1 className="mt-1 text-2xl font-extrabold sm:text-4xl">¿Qué tipo de hogar buscas hoy?</h1>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigate(`/app/asistente?q=${encodeURIComponent(q || 'Hola, busco un lugar para vivir')}`);
            }}
            className="mt-6 flex items-center gap-2 rounded-2xl bg-white p-2"
          >
            <Bot className="ml-2 h-5 w-5 shrink-0 text-cyan-500" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cuéntale a la IA lo que necesitas…" className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm text-navy-800 placeholder:text-slate-400 focus:outline-none" />
            <Button type="submit" icon={Send} size="sm">Buscar</Button>
          </form>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {QUICK.map((qk) => (
          <Link key={qk.label} to={qk.to} className="card flex items-center gap-3 p-4 transition hover:-translate-y-0.5 hover:shadow-lift">
            <span className={`grid h-11 w-11 place-items-center rounded-xl text-white ${qk.color}`}><qk.icon className="h-5 w-5" /></span>
            <span className="text-sm font-bold">{qk.label}</span>
          </Link>
        ))}
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between">
          <h2 className="text-xl font-extrabold">Destacados para ti</h2>
          <Link to="/app/explorar" className="inline-flex items-center gap-1 text-sm font-bold text-brand-600">Ver mapa <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <PropertyCardSkeleton key={i} />)
            : featured?.slice(0, 4).map((p) => <PropertyCard key={p.id} property={p} favorite={fav.isFavorite(p.id)} onToggleFavorite={fav.toggle} />)}
        </div>
      </section>

      <AdBanner />

      <section>
        <h2 className="mb-4 text-xl font-extrabold">Zonas populares</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {ZONES.map((z) => (
            <Link key={z.name} to={`/app/explorar?zone=${encodeURIComponent(z.name)}`} className="group relative h-36 overflow-hidden rounded-2xl sm:h-44">
              <img src={z.img} alt={z.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-110" onError={(e) => (e.currentTarget.src = '/placeholder-property.svg')} />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 to-transparent" />
              <span className="absolute bottom-3 left-3 text-lg font-extrabold text-white">{z.name}</span>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-extrabold">Recién publicados</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {recent?.items.map((p) => <PropertyCard key={p.id} property={p} compact favorite={fav.isFavorite(p.id)} onToggleFavorite={fav.toggle} />)}
        </div>
      </section>

      {!user?.hasAdFreePass && (
        <Link to="/app/pase" className="flex items-center gap-4 rounded-2xl border border-brand-200 bg-gradient-to-r from-brand-50 to-white p-5">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-500 text-white"><Crown className="h-6 w-6" /></span>
          <div className="flex-1">
            <p className="font-bold">Pase sin anuncios</p>
            <p className="text-sm text-slate-500">Desbloquea todos los contactos y recorridos al instante · Bs 10 por 7 días</p>
          </div>
          <ArrowRight className="h-5 w-5 text-brand-500" />
        </Link>
      )}
      {!user && (
        <div className="card flex flex-col items-center gap-3 p-6 text-center sm:flex-row sm:text-left">
          <Home className="h-10 w-10 text-cyan-500" />
          <p className="flex-1 text-sm text-slate-600">Crea una cuenta gratis para guardar favoritos, recibir alertas cuando aparezca un inmueble compatible y agendar visitas.</p>
          <Link to="/register"><Button>Crear cuenta</Button></Link>
        </div>
      )}
    </div>
  );
}
