# InmoMind AI 🏠🤖

**Plataforma de gestión inmobiliaria inteligente** para alquileres y anticréticos en La Paz y El Alto (Bolivia): asistente conversacional con IA, mapa interactivo, análisis automático del entorno, verificación de identidad de propietarios, recorridos 360° / plano / modelo 3D y monetización por pagos QR y anuncios recompensados.

> Proyecto de emprendimiento tecnológico — INF-264, Carrera de Informática, UMSA.
> Eslogan: *«Gestión inmobiliaria inteligente»*.

---

## 🧱 Stack

| Capa | Tecnología |
|---|---|
| Backend | **NestJS 10** (Node.js + TypeScript), TypeORM, JWT + Passport, class-validator, Swagger, Schedule (cron), Throttler, Helmet |
| Base de datos | **PostgreSQL 16** (jsonb, arrays, consultas geoespaciales con Haversine) |
| Frontend | **React 18 + Vite + TypeScript**, Tailwind CSS, React Router, TanStack Query, Zustand, React Hook Form + Zod |
| Mapas | Leaflet + OpenStreetMap (CARTO Voyager), sin API key |
| Inmersivo | Three.js (visor 360° equirectangular, maqueta 3D, carga de `.glb`) + plano SVG autogenerado |
| Gráficos | Recharts |
| Infra | Docker, docker compose, Nginx |

---

## 📁 Estructura

```
inmomind-ai/
├── .env                      # Variables para docker compose
├── docker-compose.yml        # db + backend + frontend (+ pgadmin opcional)
├── docs/ARQUITECTURA.md      # Modelo de datos, endpoints y flujos
├── backend/                  # API NestJS
│   ├── .env / .env.example
│   └── src/
│       ├── common/           # enums, guards, decoradores, utilidades, zonas de La Paz/El Alto
│       ├── config/           # configuración y DataSource (migraciones / seed)
│       ├── database/         # seed con datos demo
│       └── modules/
│           ├── auth/         # registro, login, JWT
│           ├── users/        # perfil y administración de usuarios
│           ├── properties/   # inmuebles, búsqueda geográfica, desbloqueo con anuncio, precio IA
│           ├── ai/           # asistente conversacional (reglas en español + LLM opcional)
│           ├── places/       # beneficios del entorno (catálogo + OpenStreetMap Overpass opcional)
│           ├── payments/     # planes, cobro QR, pase sin anuncios
│           ├── verification/ # sello «Propietario Verificado»
│           ├── visits/       # solicitudes de visita
│           ├── favorites/ alerts/ notifications/ reports/
│           ├── uploads/      # archivos públicos y privados
│           ├── admin/        # métricas
│           └── tasks/        # cron: caducidad, recordatorios, limpieza
└── frontend/                 # SPA React responsiva
    ├── .env / .env.example
    └── src/
        ├── components/       # UI kit, layouts, mapa, 360°, 3D, QR, anuncios
        ├── pages/public/     # Landing, Login, Registro
        ├── pages/tenant/     # Interfaz INQUILINO (estilo app móvil)
        ├── pages/owner/      # Interfaz PROPIETARIO (panel)
        ├── pages/admin/      # Panel ADMINISTRADOR
        └── lib/              # API client, servicios, hooks, formato
```

---

## 🚀 Puesta en marcha

### Opción A — Docker (recomendada)

Requisitos: Docker Desktop / Docker Engine con compose v2.

```bash
unzip inmomind-ai.zip && cd inmomind-ai
docker compose up -d --build
docker compose exec backend npm run seed:prod     # carga datos de demostración
```

- Web: **http://localhost:8080**
- API: **http://localhost:3000/api**
- Swagger: **http://localhost:3000/api/docs**
- pgAdmin (opcional): `docker compose --profile tools up -d` → http://localhost:5050

### Opción B — Local (desarrollo)

Requisitos: **Node.js ≥ 18.18** (recomendado 20 LTS) y **PostgreSQL ≥ 14**.

```bash
# 1) Base de datos (o usa: docker compose up -d db)
psql -U postgres -c "CREATE USER inmomind WITH PASSWORD 'inmomind_dev_2026';"
psql -U postgres -c "CREATE DATABASE inmomind OWNER inmomind;"

# 2) Backend
cd backend
npm install
npm run seed          # crea tablas + datos demo
npm run start:dev     # http://localhost:3000/api

# 3) Frontend (otra terminal)
cd frontend
npm install
npm run dev           # http://localhost:5173
```

---

## 👤 Cuentas de demostración

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@inmomind.bo` | `Admin2026!` |
| Propietario verificado | `propietario@inmomind.bo` | `Demo2026!` |
| Propietaria verificada | `propietaria@inmomind.bo` | `Demo2026!` |
| Propietario sin verificar (solicitud pendiente) | `nuevo@inmomind.bo` | `Demo2026!` |
| Inquilino | `inquilino@inmomind.bo` | `Demo2026!` |
| Inquilino con Pase sin anuncios | `estudiante@inmomind.bo` | `Demo2026!` |

En la pantalla de login hay botones para autocompletar estas cuentas.

---

## ✨ Funcionalidades

### Inquilino (interfaz tipo app, barra inferior en móvil)
- **Asistente IA conversacional**: entiende mensajes como *«anticrético en zona sur hasta 50 mil dólares con garaje»*, pregunta lo que falta (modalidad, zona, presupuesto) y muestra los resultados en el mapa. Si no hay coincidencias exactas, relaja criterios y lo explica.
- **Explorar con mapa** (pines con precio, popups) + filtros: modalidad, tipo, zona, presupuesto, dormitorios, mascotas, garaje, amoblado, solo verificados y **cercanía** (universidad, colegio, salud, teleférico, transporte, mercado).
- **Detalle**: galería, beneficios del entorno en mapa, sello de verificación, ubicación aproximada hasta desbloquear.
- **Desbloqueo con anuncio recompensado** (token firmado, tiempo mínimo validado en servidor) o **Pase sin anuncios** (Bs 10 / 7 días) por QR.
- **Recorrido 360°**, **plano del sitio** y **modelo 3D** interactivo (según plan).
- Favoritos, **alertas proactivas**, solicitudes de visita, reporte de inmuebles ocupados/sospechosos, notificaciones.

### Propietario (panel con barra lateral / cajón en móvil)
- Dashboard con vistas, contactos desbloqueados, favoritos, visitas y vencimientos.
- **Asistente de registro en 4 pasos** con **sugerencia de precio IA**, selector de ubicación en mapa y análisis de entorno en vivo.
- Planes: **Simple Bs 20 (30 días)**, **360° + Plano Bs 50 (45 días)**, **Modelo 3D Bs 95 (60 días)** con límites de multimedia validados en backend.
- **Pago QR** (con comprobante opcional), renovación/extensión, pausar, marcar ocupado.
- **Verificación de identidad** (C.I. anverso/reverso + respaldo del inmueble) con archivos privados.
- Gestión de visitas (aceptar/rechazar con mensaje, contacto por WhatsApp).

### Administrador
- Métricas: usuarios, ingresos (6 meses), estados, zonas top, precios promedio.
- Cola de **verificaciones** con visor de documentos privados.
- Conciliación de **pagos**, moderación de **inmuebles**, **reportes** (auto-pausa con 3 reportes) y **usuarios**.

### Automatizaciones (cron)
- Caducidad automática de publicaciones, recordatorio 3 días antes del vencimiento, cancelación de cobros QR expirados.

---

## ⚙️ Configuración clave (`backend/.env`)

| Variable | Descripción |
|---|---|
| `JWT_SECRET` | **Cámbialo en producción** (`openssl rand -hex 48`). |
| `DB_SYNC` | `true` crea/actualiza tablas automáticamente (desarrollo). En producción usar `false` + migraciones (`npm run migration:generate` / `migration:run`). |
| `PAYMENTS_AUTO_APPROVE` | `true` = modo sandbox, el pago se aprueba al confirmar. `false` = un admin concilia cada pago. |
| `REQUIRE_VERIFICATION_TO_PUBLISH` | Exige el sello verificado para publicar. |
| `AD_MIN_SECONDS` | Duración mínima del anuncio recompensado. |
| `OPENAI_API_KEY` | Opcional. Activa el LLM (respuesta JSON) sobre el motor de reglas local. Compatible con cualquier API estilo OpenAI vía `OPENAI_BASE_URL`. |
| `OVERPASS_ENABLED` | Opcional. Consulta OpenStreetMap para lugares cercanos reales además del catálogo demo. |

Frontend (`frontend/.env`): `VITE_API_URL`, `VITE_FILES_URL`, `VITE_MAP_LAT/LNG`.

---

## 🔐 Seguridad implementada
- Contraseñas con bcrypt, JWT con verificación de cuenta activa en cada request.
- Guards globales por rol (`TENANT`, `OWNER`, `ADMIN`), validación estricta de DTOs (whitelist).
- Rate limiting (global y reforzado en login/registro y chat IA), Helmet, CORS configurable.
- Documentos de identidad y comprobantes en almacenamiento **privado** (solo ADMIN, sin caché).
- Datos sensibles (dirección exacta, teléfono, correo) ocultos hasta el desbloqueo.

## 🗺️ Hacia producción
- Reemplazar el payload QR genérico por el estándar QR interoperable del banco elegido (webhook de confirmación).
- Mover `uploads/` a S3 / Cloudflare R2 y servir vía CDN.
- Activar PostGIS si el volumen crece (los índices actuales lat/lng + Haversine son suficientes para el MVP).
- Integrar AdMob en la app móvil (el flujo de anuncio recompensado ya está modelado en la API).

Más detalle técnico en [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md).
