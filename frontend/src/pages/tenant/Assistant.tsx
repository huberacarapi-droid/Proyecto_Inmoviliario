import { useMutation } from '@tanstack/react-query';
import clsx from 'clsx';
import { BellPlus, Bot, Map as MapIcon, MessageSquare, RotateCcw, Send, Sparkles } from 'lucide-react';
import { Fragment, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { LogoMark } from '@/components/Logo';
import { PropertiesMap } from '@/components/property/Maps';
import { PropertyCard } from '@/components/property/PropertyCard';
import { Button } from '@/components/ui';
import { errorMessage } from '@/lib/api';
import { MODALITY_LABEL, PLACE_META, TYPE_LABEL } from '@/lib/constants';
import { money } from '@/lib/format';
import { useFavorites } from '@/lib/hooks';
import { AiApi, AlertsApi } from '@/lib/services';
import { useAuth } from '@/store/auth';
import type { ChatMessage, ChatResponse, MapPin } from '@/types';

const WELCOME: ChatMessage = {
  role: 'assistant',
  content:
    '¡Hola! Soy el asistente de **InmoMind AI** 🏠. Cuéntame qué buscas: modalidad (alquiler o anticrético), zona, presupuesto y si tienes mascotas o auto.',
};
const STARTERS = ['Departamento en alquiler en Sopocachi hasta Bs 3.500', 'Anticrético en Zona Sur con garaje', 'Cuarto cerca de la UMSA, máximo Bs 900', 'Casa en El Alto que acepte mascotas'];

/** Renderiza **negritas** del asistente. */
function RichText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <span className="prose-chat">
      {parts.map((p, i) => (p.startsWith('**') ? <strong key={i}>{p.slice(2, -2)}</strong> : <Fragment key={i}>{p}</Fragment>))}
    </span>
  );
}

export default function Assistant() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const user = useAuth((s) => s.user);
  const fav = useFavorites();
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
  const [input, setInput] = useState('');
  const [last, setLast] = useState<ChatResponse | null>(null);
  const [mobileTab, setMobileTab] = useState<'chat' | 'map'>('chat');
  const [activeId, setActiveId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  const chat = useMutation({
    mutationFn: (msgs: ChatMessage[]) => AiApi.chat(msgs.filter((m) => m !== WELCOME)),
    onSuccess: (res) => {
      setLast(res);
      setMessages((m) => [...m, { role: 'assistant', content: res.reply }]);
    },
    onError: (e) => {
      toast.error(errorMessage(e, 'El asistente no está disponible'));
      setMessages((m) => [...m, { role: 'assistant', content: 'Lo siento, tuve un problema para procesar tu mensaje. ¿Puedes intentarlo de nuevo?' }]);
    },
  });

  const send = (text: string) => {
    const t = text.trim();
    if (!t || chat.isPending) return;
    if (t === 'Crear alerta') return createAlert();
    const next = [...messages, { role: 'user' as const, content: t }];
    setMessages(next);
    setInput('');
    chat.mutate(next);
  };

  const createAlert = async () => {
    if (!user) {
      toast('Inicia sesión para crear alertas', { icon: '🔔' });
      return navigate('/login?next=/app/asistente');
    }
    if (!last?.intent) return;
    const i = last.intent;
    const name = [i.propertyType ? TYPE_LABEL[i.propertyType] : 'Inmueble', i.modality ? MODALITY_LABEL[i.modality].toLowerCase() : '', i.zone ?? i.city ?? '']
      .filter(Boolean)
      .join(' · ');
    try {
      await AlertsApi.create(name.slice(0, 80), {
        modality: i.modality, propertyType: i.propertyType, zone: i.zone, city: i.city,
        maxPrice: i.maxPrice, minPrice: i.minPrice, currency: i.currency, bedrooms: i.bedrooms,
        petsAllowed: i.petsAllowed, hasGarage: i.hasGarage,
      });
      toast.success('Alerta creada. Te avisaremos cuando aparezca un inmueble compatible.');
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  useEffect(() => {
    const q = params.get('q');
    if (q && !started.current) {
      started.current = true;
      setParams({}, { replace: true });
      send(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, chat.isPending]);

  const results = last?.results ?? [];
  const pins: MapPin[] = results.map((r) => ({
    id: r.id, latitude: r.latitude, longitude: r.longitude, price: r.price, currency: r.currency,
    modality: r.modality, title: r.title, coverUrl: r.coverUrl, plan: r.plan, verified: !!r.owner?.isVerified,
  }));
  const intent = last?.intent ?? {};
  const chips = [
    intent.modality && MODALITY_LABEL[intent.modality],
    intent.propertyType && TYPE_LABEL[intent.propertyType],
    intent.zone ?? intent.city,
    intent.maxPrice && `≤ ${money(intent.maxPrice, intent.currency ?? 'BOB')}`,
    intent.bedrooms && `${intent.bedrooms}+ dorm.`,
    intent.petsAllowed && 'Mascotas',
    intent.hasGarage && 'Garaje',
    intent.nearCategory && `Cerca: ${PLACE_META[intent.nearCategory].label}`,
  ].filter(Boolean) as string[];

  return (
    <div className="flex h-[calc(100dvh-8rem)] flex-col lg:h-[calc(100dvh-4rem)] lg:flex-row">
      {/* Tabs móvil */}
      <div className="flex border-b border-slate-200 bg-white lg:hidden">
        {[
          { v: 'chat' as const, l: 'Conversación', i: MessageSquare },
          { v: 'map' as const, l: `Resultados (${last?.total ?? 0})`, i: MapIcon },
        ].map((t) => (
          <button key={t.v} onClick={() => setMobileTab(t.v)} className={clsx('flex flex-1 items-center justify-center gap-2 border-b-2 py-3 text-sm font-bold', mobileTab === t.v ? 'border-brand-500 text-brand-600' : 'border-transparent text-slate-500')}>
            <t.i className="h-4 w-4" /> {t.l}
          </button>
        ))}
      </div>

      {/* Chat */}
      <section className={clsx('flex min-h-0 flex-col bg-white lg:w-[440px] lg:border-r lg:border-slate-200 xl:w-[480px]', mobileTab === 'map' ? 'hidden lg:flex' : 'flex flex-1 lg:flex-none')}>
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-3">
          <LogoMark size={38} />
          <div className="flex-1">
            <p className="font-bold">Asistente InmoMind</p>
            <p className="flex items-center gap-1 text-xs text-emerald-600"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> En línea · {last?.engine === 'llm' ? 'IA generativa' : 'IA conversacional'}</p>
          </div>
          <button onClick={() => { setMessages([WELCOME]); setLast(null); }} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100" title="Nueva búsqueda">
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/60 px-4 py-5">
          {messages.map((m, i) => (
            <div key={i} className={clsx('flex animate-fade-in gap-2', m.role === 'user' && 'justify-end')}>
              {m.role === 'assistant' && <span className="mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-navy-800 text-white"><Bot className="h-4 w-4" /></span>}
              <div className={clsx('max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed', m.role === 'user' ? 'rounded-br-md bg-brand-500 text-white' : 'rounded-bl-md bg-white text-navy-700 shadow-sm ring-1 ring-slate-100')}>
                <RichText text={m.content} />
              </div>
            </div>
          ))}
          {chat.isPending && (
            <div className="flex gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-navy-800 text-white"><Bot className="h-4 w-4" /></span>
              <div className="flex items-center gap-1 rounded-2xl bg-white px-4 py-3 shadow-sm">
                {[0, 1, 2].map((d) => <span key={d} className="h-2 w-2 animate-pulse-dot rounded-full bg-cyan-500" style={{ animationDelay: `${d * 0.15}s` }} />)}
              </div>
            </div>
          )}
          {last?.ready && results.length > 0 && (
            <div className="space-y-2 lg:hidden">
              {results.slice(0, 3).map((p) => <PropertyCard key={p.id} property={p} compact />)}
              <Button variant="outline" size="sm" block onClick={() => setMobileTab('map')}>Ver los {last.total} resultados en el mapa</Button>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div className="border-t border-slate-100 p-3">
          <div className="scrollbar-none mb-2 flex gap-2 overflow-x-auto">
            {(messages.length <= 1 ? STARTERS : last?.quickReplies ?? []).map((s) => (
              <button key={s} onClick={() => send(s)} className="chip shrink-0 border-cyan-200 bg-cyan-50 text-cyan-700 hover:border-cyan-400">
                {s === 'Crear alerta' ? <BellPlus className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />} {s}
              </button>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2">
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Escribe tu mensaje…" className="input" maxLength={1000} />
            <Button type="submit" icon={Send} disabled={!input.trim()} loading={chat.isPending} aria-label="Enviar" />
          </form>
        </div>
      </section>

      {/* Resultados + mapa */}
      <section className={clsx('min-h-0 flex-1 flex-col', mobileTab === 'chat' ? 'hidden lg:flex' : 'flex')}>
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-4 py-3">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Criterios IA</span>
          {chips.length ? chips.map((c) => <span key={c} className="rounded-full bg-navy-50 px-2.5 py-1 text-xs font-semibold text-navy-700">{c}</span>) : <span className="text-xs text-slate-400">Conversa con el asistente para definir tu búsqueda</span>}
          {last?.ready && (
            <Button size="sm" variant="secondary" icon={BellPlus} className="ml-auto" onClick={createAlert}>Crear alerta</Button>
          )}
        </div>
        <div className="grid min-h-0 flex-1 grid-rows-[1fr_auto] xl:grid-cols-[1fr_340px] xl:grid-rows-1">
          <div className="min-h-[260px] p-3">
            <PropertiesMap pins={pins} activeId={activeId} onSelect={setActiveId} className="h-full w-full rounded-2xl" />
          </div>
          <div className="max-h-[42vh] overflow-y-auto border-t border-slate-200 bg-white p-3 xl:max-h-none xl:border-l xl:border-t-0">
            {results.length ? (
              <div className="space-y-3">
                {last?.relaxedNote && <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">{last.relaxedNote}</p>}
                {results.map((p) => <PropertyCard key={p.id} property={p} compact active={activeId === p.id} onHover={setActiveId} favorite={fav.isFavorite(p.id)} onToggleFavorite={fav.toggle} />)}
              </div>
            ) : (
              <div className="grid h-full place-items-center p-6 text-center text-sm text-slate-500">
                <div><Bot className="mx-auto mb-2 h-8 w-8 text-cyan-500" />Aquí aparecerán los inmuebles compatibles con lo que le cuentes a la IA.</div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
