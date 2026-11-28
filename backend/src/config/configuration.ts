const bool = (v: string | undefined, def = false) =>
  v === undefined || v === '' ? def : ['true', '1', 'yes'].includes(v.toLowerCase());

export default () => ({
  env: process.env.NODE_ENV ?? 'development',
  port: parseInt(process.env.PORT ?? '3000', 10),
  apiPrefix: process.env.API_PREFIX ?? 'api',
  frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  corsOrigins: (process.env.CORS_ORIGINS ?? 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),

  db: {
    host: process.env.DB_HOST ?? 'localhost',
    port: parseInt(process.env.DB_PORT ?? '5432', 10),
    username: process.env.DB_USER ?? 'inmomind',
    password: process.env.DB_PASSWORD ?? 'inmomind',
    name: process.env.DB_NAME ?? 'inmomind',
    sync: bool(process.env.DB_SYNC, false),
    logging: bool(process.env.DB_LOGGING, false),
    ssl: bool(process.env.DB_SSL, false),
  },

  jwt: {
    secret: process.env.JWT_SECRET ?? 'dev-secret-change-me',
    expiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  },

  uploads: {
    dir: process.env.UPLOAD_DIR ?? 'uploads',
    maxMb: parseInt(process.env.MAX_UPLOAD_MB ?? '25', 10),
  },

  ads: {
    minSeconds: parseInt(process.env.AD_MIN_SECONDS ?? '5', 10),
  },

  payments: {
    autoApprove: bool(process.env.PAYMENTS_AUTO_APPROVE, false),
    merchantName: process.env.PAYMENT_MERCHANT_NAME ?? 'InmoMind AI',
    account: process.env.PAYMENT_ACCOUNT ?? '',
    requireVerification: bool(process.env.REQUIRE_VERIFICATION_TO_PUBLISH, true),
  },

  ai: {
    openaiKey: process.env.OPENAI_API_KEY ?? '',
    model: process.env.OPENAI_MODEL ?? 'gpt-4o-mini',
    baseUrl: process.env.OPENAI_BASE_URL ?? 'https://api.openai.com/v1',
  },

  places: {
    radius: parseInt(process.env.NEARBY_RADIUS_M ?? '1200', 10),
    overpassEnabled: bool(process.env.OVERPASS_ENABLED, false),
    overpassUrl: process.env.OVERPASS_URL ?? 'https://overpass-api.de/api/interpreter',
  },
});
