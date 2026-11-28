# Arquitectura técnica — InmoMind AI

## 1. Vista general

```mermaid
flowchart LR
  subgraph Cliente
    T[Inquilino<br/>React SPA móvil/escritorio]
    O[Propietario<br/>Panel React]
    A[Administrador<br/>Panel React]
  end
  T & O & A -->|HTTPS + JWT| API[API NestJS /api]
  API --> PG[(PostgreSQL)]
  API --> FS[(uploads/public · uploads/private)]
  API -.opcional.-> LLM[LLM compatible OpenAI]
  API -.opcional.-> OSM[OpenStreetMap Overpass]
  T --> TILES[Teselas OSM / CARTO]
  CRON[Tareas programadas] --> PG
```

## 2. Modelo de datos

```mermaid
erDiagram
  users ||--o{ properties : publica
  users ||--o{ verification_requests : solicita
  users ||--o{ payments : paga
  users ||--o{ favorites : guarda
  users ||--o{ saved_searches : crea
  users ||--o{ visit_requests : solicita
  users ||--o{ notifications : recibe
  users ||--o{ reports : reporta
  users ||--o{ contact_unlocks : desbloquea
  properties ||--o{ property_media : tiene
  properties ||--o{ payments : "se activa con"
  properties ||--o{ favorites : ""
  properties ||--o{ visit_requests : ""
  properties ||--o{ reports : ""
  properties ||--o{ contact_unlocks : ""
  places }o..o{ properties : "nearbyBenefits (jsonb)"

  users { uuid id PK; varchar email UK; enum role; bool isVerified; timestamptz adFreeUntil }
  properties { uuid id PK; uuid ownerId FK; enum modality; enum propertyType; numeric price; enum currency; varchar zone; float latitude; float longitude; bool petsAllowed; bool hasGarage; enum plan; enum status; jsonb nearbyBenefits; timestamptz expiresAt }
  property_media { uuid id PK; enum type; varchar url; smallint sortOrder }
  payments { uuid id PK; varchar reference UK; enum concept; enum plan; numeric amount; enum status; text qrPayload }
  verification_requests { uuid id PK; varchar documentNumber; varchar documentFrontKey; varchar supportDocKey; enum status }
  places { uuid id PK; varchar name; enum category; float latitude; float longitude }
```

### Estados de un inmueble
`DRAFT → PENDING_PAYMENT → ACTIVE ⇄ PAUSED → EXPIRED → (renovación) ACTIVE` · `RENTED` · `BLOCKED` (moderación).

## 3. Flujos clave

### Publicación
1. Propietario registra inmueble (borrador). El backend calcula **beneficios del entorno** y **precio sugerido**.
2. Elige plan → `POST /payments/publication` genera referencia + payload QR (validez 24 h).
3. Paga y confirma `POST /payments/:id/confirm` (comprobante opcional).
4. Sandbox: aprobación automática. Producción: admin aprueba `PATCH /payments/:id/approve`.
5. Se activa con `expiresAt = hoy + días del plan` y se disparan **alertas** a inquilinos compatibles.

### Desbloqueo con anuncio recompensado
1. `POST /properties/ads/session {propertyId}` → JWT de anuncio (`typ: ad`, `iat`).
2. El cliente muestra el anuncio `AD_MIN_SECONDS`.
3. `POST /properties/:id/unlock {adToken}`: el servidor valida firma, usuario, inmueble y tiempo transcurrido.
4. Usuarios con **Pase sin anuncios** quedan desbloqueados automáticamente.

### Asistente IA
- Motor de reglas en español boliviano (`ai/intent-parser.ts`): modalidad, tipo, zona (alias como «zona sur», «el prado»), presupuesto (`2.500`, `50 mil`, `$us`, rangos), dormitorios, mascotas (con negaciones), garaje, amoblado y cercanía.
- Acumula intención a lo largo de la conversación, pregunta campos faltantes y busca con relajación progresiva de filtros.
- Con `OPENAI_API_KEY`, un LLM devuelve JSON `{reply, ready, intent}` que se fusiona con la intención por reglas (fallback automático).

## 4. Endpoints principales (prefijo `/api`)

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| POST | `/auth/register` · `/auth/login` | público | Registro (TENANT/OWNER) e inicio de sesión |
| GET | `/properties` · `/properties/map` · `/properties/featured` | público | Búsqueda paginada, pines del mapa, destacados |
| GET | `/properties/:id` | público | Detalle (campos sensibles según desbloqueo) |
| POST | `/properties/ads/session` · `/properties/:id/unlock` | autenticado | Anuncio recompensado |
| GET/POST/PATCH/DELETE | `/properties/mine…` · `/properties` · `/properties/:id` | OWNER | Gestión de inmuebles |
| POST | `/ai/chat` · `/ai/price-suggestion` | público | Asistente y precio sugerido |
| GET | `/places/nearby` · `/places/zones` | público | Entorno y zonas |
| GET/POST | `/payments/pricing` · `/payments/publication` · `/payments/ad-free-pass` · `/payments/:id/confirm` | varios | Planes y cobro QR |
| POST/GET | `/verification` · `/verification/me` | OWNER | Verificación de identidad |
| GET/PATCH | `/verification` · `/verification/:id/review` | ADMIN | Revisión |
| CRUD | `/favorites` · `/alerts` · `/visits` · `/notifications` · `/reports` | autenticado | Funciones de usuario |
| GET | `/admin/stats` · `/users` | ADMIN | Métricas y usuarios |
| POST | `/uploads` · `/uploads/private` | autenticado | Archivos públicos / privados |

Documentación interactiva completa: **`/api/docs`** (Swagger).

## 5. Diseño de interfaz
- Identidad: azul marino `#0D2240`, naranja `#E86A17`, cian `#1598B5`, tipografía Plus Jakarta Sans.
- **Inquilino**: cabecera + barra de navegación inferior en móvil con botón central de IA; vistas lista/mapa conmutables.
- **Propietario/Admin**: barra lateral fija en escritorio, cajón deslizable y barra inferior en móvil; tablas con scroll horizontal.
- Componentes accesibles: foco visible, `aria-label` en botones de icono, modales tipo *bottom sheet* en móvil.
