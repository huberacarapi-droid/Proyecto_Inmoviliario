import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Currency, Modality, PlaceCategory, PropertyType } from '../../common/enums';
import { PriceService } from '../properties/price.service';
import { PropertiesService } from '../properties/properties.service';
import { ChatMessageDto, PriceSuggestionDto } from './ai.dto';
import { ParsedMessage, SearchIntent, mergeIntent, parseMessage } from './intent-parser';

const TYPE_LABEL: Record<PropertyType, [string, string]> = {
  [PropertyType.DEPARTAMENTO]: ['departamento', 'departamentos'],
  [PropertyType.CASA]: ['casa', 'casas'],
  [PropertyType.CUARTO]: ['cuarto', 'cuartos'],
  [PropertyType.MONOAMBIENTE]: ['monoambiente', 'monoambientes'],
};

const NEAR_LABEL: Record<PlaceCategory, string> = {
  [PlaceCategory.SCHOOL]: 'cerca de colegios',
  [PlaceCategory.UNIVERSITY]: 'cerca de universidades',
  [PlaceCategory.HEALTH]: 'cerca de centros de salud',
  [PlaceCategory.TRANSPORT]: 'cerca de paradas de transporte',
  [PlaceCategory.CABLE_CAR]: 'cerca del teleférico',
  [PlaceCategory.MARKET]: 'cerca de mercados',
  [PlaceCategory.PARK]: 'cerca de parques',
  [PlaceCategory.BANK]: 'cerca de bancos',
};

export interface ChatResponse {
  reply: string;
  intent: SearchIntent;
  ready: boolean;
  quickReplies: string[];
  results: any[];
  total: number;
  relaxedNote?: string;
  engine: 'rules' | 'llm';
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    private readonly properties: PropertiesService,
    private readonly prices: PriceService,
    private readonly config: ConfigService,
  ) {}

  // ───────────────────────── Asistente conversacional ─────────────────────────

  async chat(messages: ChatMessageDto[]): Promise<ChatResponse> {
    const userMsgs = messages.filter((m) => m.role === 'user');
    let intent: SearchIntent = {};
    let last: ParsedMessage = {};
    for (const m of userMsgs) {
      last = parseMessage(m.content);
      intent = mergeIntent(intent, last);
    }

    let engine: ChatResponse['engine'] = 'rules';
    let llmReply: string | undefined;
    let llmReady: boolean | undefined;
    if (this.config.get<string>('ai.openaiKey')) {
      try {
        const llm = await this.askLlm(messages, intent);
        intent = { ...intent, ...this.cleanIntent(llm.intent) };
        llmReply = llm.reply;
        llmReady = llm.ready;
        engine = 'llm';
      } catch (e) {
        this.logger.warn(`LLM no disponible, se usa el motor de reglas: ${(e as Error).message}`);
      }
    }

    if (intent.modality === Modality.ANTICRETICO && !intent.currency && intent.maxPrice) {
      // En anticrético los montos suelen expresarse en dólares; montos muy altos se asumen en Bs.
      intent.currency = intent.maxPrice < 200000 ? Currency.USD : Currency.BOB;
    }
    if (intent.modality === Modality.ALQUILER && !intent.currency && intent.maxPrice) intent.currency = Currency.BOB;

    const missing = this.missing(intent);
    const assistantTurns = messages.filter((m) => m.role === 'assistant').length;
    const ready =
      llmReady ?? (missing.length === 0 || !!last.wantsResults || (assistantTurns >= 3 && missing.length <= 2));

    if (!ready) {
      const ask = this.question(missing[0], intent);
      return {
        reply: llmReply ?? `${this.summaryPrefix(intent)}${ask.text}`,
        intent,
        ready: false,
        quickReplies: ask.quick,
        results: [],
        total: 0,
        engine,
      };
    }

    const { results, total, relaxedNote } = await this.searchWithRelaxation(intent);
    const summary = this.describe(intent);
    let reply: string;
    if (total === 0) {
      reply = `Busqué ${summary}, pero por ahora no hay inmuebles disponibles. Puedo crear una alerta para avisarte apenas se publique uno compatible.`;
    } else {
      reply =
        llmReply ??
        `¡Listo! Busqué ${summary} y encontré ${total} ${total === 1 ? 'opción' : 'opciones'}. ` +
          'Te las muestro en el mapa: los pines naranjas son inmuebles de propietarios verificados con beneficios del entorno analizados por IA.';
      if (relaxedNote) reply += ` ${relaxedNote}`;
    }
    return {
      reply,
      intent,
      ready: true,
      quickReplies: total ? ['Solo con garaje', 'Que acepten mascotas', 'Más económicos', 'Crear alerta'] : ['Crear alerta', 'Ampliar presupuesto', 'Otra zona'],
      results,
      total,
      relaxedNote,
      engine,
    };
  }

  private missing(i: SearchIntent): ('modality' | 'zone' | 'budget')[] {
    const out: ('modality' | 'zone' | 'budget')[] = [];
    if (!i.modality) out.push('modality');
    if (!i.zone && !i.city && !i.nearCategory) out.push('zone');
    if (!i.maxPrice) out.push('budget');
    return out;
  }

  private question(field: string, i: SearchIntent) {
    switch (field) {
      case 'modality':
        return {
          text: '¿Buscas en **alquiler** (pago mensual) o en **anticrético**?',
          quick: ['Alquiler', 'Anticrético'],
        };
      case 'zone':
        return {
          text: '¿En qué zona o calle te gustaría vivir? También puedo buscar cerca de tu universidad, trabajo o del teleférico.',
          quick: ['Sopocachi', 'Miraflores', 'Zona Sur', 'Cerca de la UMSA', 'El Alto'],
        };
      case 'budget':
        return i.modality === Modality.ANTICRETICO
          ? { text: '¿Cuál es tu presupuesto máximo para el anticrético?', quick: ['Hasta $us 15.000', 'Hasta $us 25.000', 'Hasta $us 40.000'] }
          : { text: '¿Cuál es tu presupuesto mensual máximo?', quick: ['Hasta Bs 1.500', 'Hasta Bs 2.500', 'Hasta Bs 4.000'] };
      default:
        return { text: '¿Algo más? Por ejemplo mascotas, garaje o número de dormitorios.', quick: ['Con garaje', 'Acepta mascotas', 'Mostrar resultados'] };
    }
  }

  private summaryPrefix(i: SearchIntent) {
    const known = this.describe(i, false);
    return known ? `Entendido: ${known}. ` : '¡Hola! Soy el asistente de InmoMind AI. ';
  }

  /** Describe la búsqueda en lenguaje natural. */
  describe(i: SearchIntent, withDefault = true): string {
    const parts: string[] = [];
    const type = i.propertyType ? TYPE_LABEL[i.propertyType][1] : withDefault ? 'inmuebles' : '';
    const modality = i.modality === Modality.ANTICRETICO ? 'en anticrético' : i.modality === Modality.ALQUILER ? 'en alquiler' : '';
    const head = [type, modality].filter(Boolean).join(' ');
    if (head) parts.push(`**${head}**`);
    if (i.zone) parts.push(`en **${i.zone}**`);
    else if (i.city) parts.push(`en **${i.city}**`);
    if (i.nearCategory) parts.push(NEAR_LABEL[i.nearCategory]);
    if (i.bedrooms) parts.push(`con ${i.bedrooms}+ dormitorio${i.bedrooms > 1 ? 's' : ''}`);
    if (i.maxPrice) {
      const cur = i.currency === Currency.USD ? '$us' : 'Bs';
      parts.push(`hasta **${cur} ${i.maxPrice.toLocaleString('es-BO')}**`);
    }
    const extras: string[] = [];
    if (i.petsAllowed) extras.push('que acepte mascotas');
    if (i.hasGarage) extras.push('con garaje');
    if (i.furnished) extras.push('amoblado');
    if (extras.length) parts.push(extras.join(' y '));
    return parts.join(', ');
  }

  private async searchWithRelaxation(intent: SearchIntent) {
    const base = { ...intent, page: 1, limit: 12, sort: 'featured' } as any;
    let res = await this.properties.search(base);
    if (res.total > 0) return { results: res.items, total: res.total };

    const attempts: { note: string; patch: any }[] = [];
    if (intent.maxPrice) {
      attempts.push({ note: 'No había opciones exactas; amplié tu presupuesto un 15%.', patch: { maxPrice: Math.round(intent.maxPrice * 1.15) } });
    }
    if (intent.nearCategory) attempts.push({ note: 'Quité el filtro de cercanía para mostrarte más opciones.', patch: { nearCategory: undefined } });
    if (intent.zone) attempts.push({ note: `No encontré en ${intent.zone}; te muestro opciones en toda la ciudad.`, patch: { zone: undefined } });
    if (intent.bedrooms) attempts.push({ note: 'Incluí opciones con menos dormitorios.', patch: { bedrooms: undefined } });

    let acc = { ...base };
    for (const a of attempts) {
      acc = { ...acc, ...a.patch };
      res = await this.properties.search(acc);
      if (res.total > 0) return { results: res.items, total: res.total, relaxedNote: a.note };
    }
    return { results: [], total: 0 };
  }

  // ───────────────────────── Integración opcional con LLM ─────────────────────────

  private cleanIntent(raw: any): SearchIntent {
    if (!raw || typeof raw !== 'object') return {};
    const out: SearchIntent = {};
    if (Object.values(Modality).includes(raw.modality)) out.modality = raw.modality;
    if (Object.values(PropertyType).includes(raw.propertyType)) out.propertyType = raw.propertyType;
    if (Object.values(Currency).includes(raw.currency)) out.currency = raw.currency;
    if (Object.values(PlaceCategory).includes(raw.nearCategory)) out.nearCategory = raw.nearCategory;
    if (typeof raw.zone === 'string' && raw.zone) out.zone = raw.zone;
    if (typeof raw.city === 'string' && raw.city) out.city = raw.city;
    for (const k of ['maxPrice', 'minPrice', 'bedrooms'] as const) {
      if (typeof raw[k] === 'number' && raw[k] > 0) out[k] = raw[k];
    }
    for (const k of ['petsAllowed', 'hasGarage', 'furnished'] as const) {
      if (typeof raw[k] === 'boolean') out[k] = raw[k];
    }
    return out;
  }

  private async askLlm(messages: ChatMessageDto[], ruleIntent: SearchIntent) {
    const system = `Eres el asistente inmobiliario de InmoMind AI (La Paz y El Alto, Bolivia).
Ayudas a encontrar inmuebles en ALQUILER o ANTICRETICO. Habla en español boliviano, cálido y breve (máx. 2 oraciones).
Debes obtener: modalidad, zona (o cercanía a un lugar), presupuesto; opcional: tipo, dormitorios, mascotas, garaje.
Responde SOLO un JSON: {"reply": string, "ready": boolean, "intent": {"modality": "ALQUILER"|"ANTICRETICO", "propertyType": "DEPARTAMENTO"|"CASA"|"CUARTO"|"MONOAMBIENTE", "zone": string, "city": "La Paz"|"El Alto", "maxPrice": number, "minPrice": number, "currency": "BOB"|"USD", "bedrooms": number, "petsAllowed": boolean, "hasGarage": boolean, "furnished": boolean, "nearCategory": "SCHOOL"|"UNIVERSITY"|"HEALTH"|"TRANSPORT"|"CABLE_CAR"|"MARKET"|"PARK"}}.
"ready" es true cuando ya tienes modalidad, zona y presupuesto o el usuario pide ver resultados. Si ready es true, "reply" anuncia que mostrarás las opciones en el mapa.
Intención detectada previamente por reglas (puedes corregirla): ${JSON.stringify(ruleIntent)}`;

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12_000);
    try {
      const res = await fetch(`${this.config.get<string>('ai.baseUrl')}/chat/completions`, {
        method: 'POST',
        signal: ctrl.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.config.get<string>('ai.openaiKey')}`,
        },
        body: JSON.stringify({
          model: this.config.get<string>('ai.model'),
          temperature: 0.3,
          response_format: { type: 'json_object' },
          messages: [{ role: 'system', content: system }, ...messages.slice(-12)],
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json: any = await res.json();
      const parsed = JSON.parse(json.choices?.[0]?.message?.content ?? '{}');
      return {
        reply: typeof parsed.reply === 'string' ? parsed.reply : undefined,
        ready: typeof parsed.ready === 'boolean' ? parsed.ready : undefined,
        intent: parsed.intent,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  // ───────────────────────── Sugerencia de precio ─────────────────────────

  suggestPrice(dto: PriceSuggestionDto) {
    return this.prices.suggest(dto);
  }
}
