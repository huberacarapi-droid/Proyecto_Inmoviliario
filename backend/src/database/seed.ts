/* eslint-disable no-console */
import 'reflect-metadata';
import * as bcrypt from 'bcryptjs';
import { mkdirSync, writeFileSync } from 'fs';
import { join, resolve } from 'path';
import { AppDataSource } from '../config/data-source';
import {
  MediaType,
  NotificationType,
  PaymentConcept,
  PaymentStatus,
  PropertyStatus,
  PropertyType,
  PublicationPlan,
  ReportReason,
  Role,
  VerificationStatus,
  VisitStatus,
} from '../common/enums';
import { addDays, haversineM, shortCode } from '../common/utils';
import { ZONES } from '../common/zones';
import { SavedSearch } from '../modules/alerts/saved-search.entity';
import { Favorite } from '../modules/favorites/favorite.entity';
import { Notification } from '../modules/notifications/notification.entity';
import { Payment } from '../modules/payments/payment.entity';
import { PLANS } from '../modules/payments/plans';
import { Place } from '../modules/places/place.entity';
import { BenefitItem } from '../modules/places/places.service';
import { Property } from '../modules/properties/property.entity';
import { PropertyMedia } from '../modules/properties/property-media.entity';
import { Report } from '../modules/reports/report.entity';
import { User } from '../modules/users/user.entity';
import { VerificationRequest } from '../modules/verification/verification.entity';
import { VisitRequest } from '../modules/visits/visit.entity';
import { PANORAMAS, PHOTO_SETS, PLACES, PROPERTIES } from './seed-data';

const DEMO_PASSWORD = 'Demo2026!';

function benefitsFor(lat: number, lng: number, places: Place[]): BenefitItem[] {
  const per = new Map<string, number>();
  return places
    .map((p) => ({
      category: p.category,
      name: p.name,
      distanceM: haversineM(lat, lng, p.latitude, p.longitude),
      latitude: p.latitude,
      longitude: p.longitude,
      walkMin: 0,
    }))
    .filter((b) => b.distanceM <= 1200)
    .sort((a, b) => a.distanceM - b.distanceM)
    .filter((b) => {
      const n = per.get(b.category) ?? 0;
      if (n >= 3) return false;
      per.set(b.category, n + 1);
      return true;
    })
    .map((b) => ({ ...b, walkMin: Math.max(1, Math.round(b.distanceM / 80)) }));
}

/** Pseudo-aleatorio determinístico para que el seed sea reproducible. */
function rng(seed: number) {
  return () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
}

function demoDocSvg(title: string, subtitle: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
  <rect width="640" height="400" rx="24" fill="#F1F5F9"/>
  <rect x="16" y="16" width="608" height="368" rx="18" fill="#fff" stroke="#CBD5E1" stroke-width="2" stroke-dasharray="10 8"/>
  <text x="320" y="170" font-family="Arial" font-size="30" font-weight="700" fill="#0D2240" text-anchor="middle">${title}</text>
  <text x="320" y="215" font-family="Arial" font-size="18" fill="#64748B" text-anchor="middle">${subtitle}</text>
  <text x="320" y="300" font-family="Arial" font-size="14" fill="#E86A17" text-anchor="middle">ARCHIVO DE DEMOSTRACIÓN — SIN VALIDEZ</text>
</svg>`;
}

async function run() {
  const fresh = process.argv.includes('--fresh');
  await AppDataSource.initialize();
  if (fresh) {
    console.log('⚠️  --fresh: eliminando esquema…');
    await AppDataSource.dropDatabase();
  }
  await AppDataSource.synchronize();

  const users = AppDataSource.getRepository(User);
  if (!fresh && (await users.count()) > 0) {
    console.log('ℹ️  La base ya tiene datos. Use "npm run seed:fresh" para reiniciar.');
    await AppDataSource.destroy();
    return;
  }

  // ── Lugares de interés ──
  const placeRepo = AppDataSource.getRepository(Place);
  const places = await placeRepo.save(
    PLACES.map((p) => placeRepo.create({ name: p.name, category: p.category, latitude: p.lat, longitude: p.lng })),
  );
  console.log(`✓ ${places.length} lugares de interés`);

  // ── Usuarios ──
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const adminHash = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD ?? 'Admin2026!', 10);
  const [admin, owner1, owner2, owner3, tenant1, tenant2] = await users.save([
    users.create({ fullName: 'Administrador InmoMind', email: process.env.SEED_ADMIN_EMAIL ?? 'admin@inmomind.bo', phone: '+591 70000000', passwordHash: adminHash, role: Role.ADMIN, isVerified: true }),
    users.create({ fullName: 'Carlos Mendoza', email: 'propietario@inmomind.bo', phone: '+591 71234567', passwordHash: hash, role: Role.OWNER, isVerified: true }),
    users.create({ fullName: 'Rosa Quispe', email: 'propietaria@inmomind.bo', phone: '+591 72345678', passwordHash: hash, role: Role.OWNER, isVerified: true }),
    users.create({ fullName: 'Jorge Choque', email: 'nuevo@inmomind.bo', phone: '+591 73456789', passwordHash: hash, role: Role.OWNER, isVerified: false }),
    users.create({ fullName: 'Ana Mamani', email: 'inquilino@inmomind.bo', phone: '+591 74567890', passwordHash: hash, role: Role.TENANT }),
    users.create({ fullName: 'Luis Condori', email: 'estudiante@inmomind.bo', phone: '+591 75678901', passwordHash: hash, role: Role.TENANT }),
  ]);
  console.log('✓ 6 usuarios de demostración');

  // ── Inmuebles ──
  const propRepo = AppDataSource.getRepository(Property);
  const mediaRepo = AppDataSource.getRepository(PropertyMedia);
  const owners = [owner1, owner2];
  const rand = rng(2026);
  const now = new Date();
  const created: Property[] = [];

  for (const [i, s] of PROPERTIES.entries()) {
    const zone = ZONES.find((z) => z.name === s.zone);
    const lat = zone.lat + (rand() - 0.5) * 0.006;
    const lng = zone.lng + (rand() - 0.5) * 0.006;
    const photos = PHOTO_SETS[i % PHOTO_SETS.length];
    const plan = PLANS[s.plan];
    const publishedDaysAgo = Math.floor(rand() * 20) + 1;
    const media: PropertyMedia[] = photos.map((url, k) =>
      mediaRepo.create({ type: MediaType.PHOTO, url, sortOrder: k, caption: ['Sala', 'Cocina', 'Dormitorio', 'Ambiente'][k] }),
    );
    if (s.plan !== PublicationPlan.SIMPLE) {
      PANORAMAS.forEach((url, k) =>
        media.push(mediaRepo.create({ type: MediaType.PANORAMA, url, sortOrder: 10 + k, caption: ['Sala 360°', 'Dormitorio 360°', 'Cocina 360°'][k] })),
      );
    }
    const typeLabel = { DEPARTAMENTO: 'departamento', CASA: 'casa', CUARTO: 'cuarto', MONOAMBIENTE: 'monoambiente' }[s.type];
    const description =
      `Hermoso ${typeLabel} en ${s.zone} (${zone.city}), ${s.highlight}. ` +
      `Cuenta con ${s.bedrooms} ${s.bedrooms === 1 ? 'dormitorio' : 'dormitorios'}, ${s.bathrooms} ${s.bathrooms === 1 ? 'baño' : 'baños'} y ${s.area} m² útiles. ` +
      `${s.pets ? 'Se aceptan mascotas pequeñas y medianas. ' : 'No se admiten mascotas. '}` +
      `${s.garage ? 'Incluye espacio de garaje. ' : ''}` +
      `${s.services ? 'Servicios básicos incluidos en el precio. ' : 'Servicios básicos se pagan aparte según consumo. '}` +
      'Propietario verificado por InmoMind AI. Coordina tu visita desde la app.';

    const status = i === PROPERTIES.length - 1 ? PropertyStatus.EXPIRED : PropertyStatus.ACTIVE;
    const publishedAt = addDays(now, -publishedDaysAgo);
    created.push(
      propRepo.create({
        ownerId: owners[s.owner].id,
        title: s.title,
        description,
        modality: s.modality,
        propertyType: s.type,
        price: s.price,
        currency: s.currency,
        city: zone.city,
        zone: s.zone,
        address: `${s.street} #${100 + Math.floor(rand() * 1800)}, ${s.zone}`,
        latitude: lat,
        longitude: lng,
        bedrooms: s.bedrooms,
        bathrooms: s.bathrooms,
        areaM2: s.area,
        floor: s.type === PropertyType.CASA ? null : 1 + Math.floor(rand() * 8),
        petsAllowed: s.pets,
        hasGarage: s.garage,
        furnished: !!s.furnished,
        servicesIncluded: !!s.services,
        amenities: s.amenities,
        plan: s.plan,
        status,
        coverUrl: photos[0],
        media,
        nearbyBenefits: benefitsFor(lat, lng, places),
        publishedAt,
        expiresAt: status === PropertyStatus.EXPIRED ? addDays(now, -2) : addDays(publishedAt, plan.days),
        viewsCount: 20 + Math.floor(rand() * 400),
        unlocksCount: Math.floor(rand() * 40),
      }),
    );
  }

  // Borrador del propietario no verificado
  const draftZone = ZONES.find((z) => z.name === 'Villa Copacabana');
  created.push(
    propRepo.create({
      ownerId: owner3.id,
      title: 'Departamento en Villa Copacabana (borrador)',
      description: 'Departamento de 2 dormitorios con buena iluminación, cerca de transporte público. Pendiente de publicación.',
      modality: PROPERTIES[0].modality,
      propertyType: PROPERTIES[0].type,
      price: 1800,
      currency: PROPERTIES[0].currency,
      city: 'La Paz',
      zone: draftZone.name,
      address: 'Calle Pasoskanki #450, Villa Copacabana',
      latitude: draftZone.lat,
      longitude: draftZone.lng,
      bedrooms: 2,
      bathrooms: 1,
      areaM2: 64,
      petsAllowed: true,
      hasGarage: false,
      amenities: ['Lavandería'],
      plan: PublicationPlan.SIMPLE,
      status: PropertyStatus.DRAFT,
      coverUrl: PHOTO_SETS[2][0],
      media: [mediaRepo.create({ type: MediaType.PHOTO, url: PHOTO_SETS[2][0], sortOrder: 0 })],
      nearbyBenefits: benefitsFor(draftZone.lat, draftZone.lng, places),
    }),
  );
  const saved = await propRepo.save(created);
  console.log(`✓ ${saved.length} inmuebles`);

  // ── Pagos históricos ──
  const payRepo = AppDataSource.getRepository(Payment);
  const payments: Payment[] = [];
  for (const p of saved.filter((x) => x.publishedAt)) {
    const plan = PLANS[p.plan];
    const ref = shortCode('IM', 7);
    payments.push(
      payRepo.create({
        reference: ref,
        userId: p.ownerId,
        propertyId: p.id,
        concept: PaymentConcept.PUBLICATION,
        plan: p.plan,
        amount: plan.price,
        currency: 'BOB',
        status: PaymentStatus.PAID,
        qrPayload: `INMOMIND-QR/1|REF:${ref}|MONTO:${plan.price.toFixed(2)}|MONEDA:BOB`,
        paidAt: p.publishedAt,
        expiresAt: addDays(p.publishedAt, 1),
      }),
    );
  }
  // pagos de meses anteriores para el gráfico de ingresos
  for (let m = 1; m <= 5; m++) {
    for (let k = 0; k < 3 + m; k++) {
      const plan = Object.values(PLANS)[k % 3];
      const ref = shortCode('IM', 7);
      const paidAt = addDays(now, -30 * m - k);
      payments.push(
        payRepo.create({
          reference: ref,
          userId: owners[k % 2].id,
          propertyId: null,
          concept: PaymentConcept.PUBLICATION,
          plan: plan.code,
          amount: plan.price,
          currency: 'BOB',
          status: PaymentStatus.PAID,
          qrPayload: `INMOMIND-QR/1|REF:${ref}|MONTO:${plan.price.toFixed(2)}|MONEDA:BOB`,
          paidAt,
          expiresAt: addDays(paidAt, 1),
        }),
      );
    }
  }
  const passRef = shortCode('IM', 7);
  payments.push(
    payRepo.create({
      reference: passRef,
      userId: tenant2.id,
      concept: PaymentConcept.AD_FREE_PASS,
      amount: 10,
      currency: 'BOB',
      status: PaymentStatus.PAID,
      qrPayload: `INMOMIND-QR/1|REF:${passRef}|MONTO:10.00|MONEDA:BOB`,
      paidAt: addDays(now, -1),
      expiresAt: now,
    }),
  );
  await payRepo.save(payments);
  await users.update(tenant2.id, { adFreeUntil: addDays(now, 6) });
  console.log(`✓ ${payments.length} pagos`);

  // ── Verificación pendiente (con archivos demo privados) ──
  const privateDir = join(resolve(process.env.UPLOAD_DIR ?? 'uploads'), 'private');
  mkdirSync(privateDir, { recursive: true });
  const docs = {
    front: 'demo-ci-anverso.svg',
    back: 'demo-ci-reverso.svg',
    support: 'demo-factura-luz.svg',
  };
  writeFileSync(join(privateDir, docs.front), demoDocSvg('C.I. — Anverso', 'Jorge Choque · 6543210 LP'));
  writeFileSync(join(privateDir, docs.back), demoDocSvg('C.I. — Reverso', 'Datos de ejemplo'));
  writeFileSync(join(privateDir, docs.support), demoDocSvg('Factura de servicio básico', 'Calle Pasoskanki #450 · Villa Copacabana'));
  const verRepo = AppDataSource.getRepository(VerificationRequest);
  await verRepo.save([
    verRepo.create({
      userId: owner3.id,
      documentNumber: '6543210',
      documentIssuer: 'LP',
      documentFrontKey: `private/${docs.front}`,
      documentBackKey: `private/${docs.back}`,
      supportDocKey: `private/${docs.support}`,
      supportDocType: 'SERVICIO_BASICO',
      status: VerificationStatus.PENDING,
    }),
    verRepo.create({
      userId: owner1.id,
      documentNumber: '4821930',
      documentIssuer: 'LP',
      documentFrontKey: `private/${docs.front}`,
      documentBackKey: `private/${docs.back}`,
      supportDocKey: `private/${docs.support}`,
      supportDocType: 'FOLIO_REAL',
      status: VerificationStatus.APPROVED,
      reviewedById: admin.id,
      reviewedAt: addDays(now, -40),
      reviewNotes: 'Documentos válidos',
    }),
  ]);

  // ── Favoritos, alertas, visitas, reportes ──
  const active = saved.filter((p) => p.status === PropertyStatus.ACTIVE);
  const favRepo = AppDataSource.getRepository(Favorite);
  await favRepo.save([0, 2, 8, 12].map((i) => favRepo.create({ userId: tenant1.id, propertyId: active[i].id })));

  const alertRepo = AppDataSource.getRepository(SavedSearch);
  await alertRepo.save([
    alertRepo.create({ userId: tenant1.id, name: 'Depa en Sopocachi con mascota', filters: { modality: PROPERTIES[0].modality, zone: 'Sopocachi', maxPrice: 3500, currency: PROPERTIES[0].currency, petsAllowed: true } }),
    alertRepo.create({ userId: tenant2.id, name: 'Cuarto cerca de la UMSA', filters: { modality: PROPERTIES[0].modality, propertyType: PROPERTIES[3].type, maxPrice: 1000 } }),
  ]);

  const visitRepo = AppDataSource.getRepository(VisitRequest);
  await visitRepo.save([
    visitRepo.create({ tenantId: tenant1.id, propertyId: active[0].id, preferredDate: addDays(now, 2), message: 'Hola, me interesa visitarlo el sábado por la mañana.', status: VisitStatus.PENDING }),
    visitRepo.create({ tenantId: tenant2.id, propertyId: active[1].id, preferredDate: addDays(now, 1), message: '¿Puedo ir después de clases?', status: VisitStatus.ACCEPTED, ownerReply: 'Claro, te espero a las 18:00.' }),
    visitRepo.create({ tenantId: tenant1.id, propertyId: active[4].id, preferredDate: addDays(now, 4), message: 'Somos una familia de 3, con un perrito.', status: VisitStatus.PENDING }),
  ]);

  const reportRepo = AppDataSource.getRepository(Report);
  await reportRepo.save([
    reportRepo.create({ reporterId: tenant2.id, propertyId: active[6].id, reason: ReportReason.OCCUPIED, details: 'Llamé y me dijeron que ya está alquilado.' }),
  ]);

  const notifRepo = AppDataSource.getRepository(Notification);
  await notifRepo.save([
    notifRepo.create({ userId: tenant1.id, type: NotificationType.ALERT_MATCH, title: 'Nuevo inmueble para tu alerta «Depa en Sopocachi con mascota»', body: active[0].title, link: `/app/inmueble/${active[0].id}` }),
    notifRepo.create({ userId: owner1.id, type: NotificationType.VISIT, title: 'Nueva solicitud de visita', body: `Ana Mamani quiere visitar «${active[0].title}».`, link: '/owner/visitas' }),
    notifRepo.create({ userId: admin.id, type: NotificationType.VERIFICATION, title: 'Nueva verificación pendiente', body: 'Jorge Choque (C.I. 6543210 LP)', link: '/admin/verificaciones' }),
    notifRepo.create({ userId: owner3.id, type: NotificationType.SYSTEM, title: 'Tu verificación está en revisión', body: 'Te avisaremos en menos de 24 horas.', link: '/owner/verificacion' }),
  ]);

  console.log('\n✅ Seed completado. Cuentas de demostración:');
  console.table([
    { rol: 'ADMIN', email: admin.email, password: process.env.SEED_ADMIN_PASSWORD ?? 'Admin2026!' },
    { rol: 'PROPIETARIO (verificado)', email: owner1.email, password: DEMO_PASSWORD },
    { rol: 'PROPIETARIA (verificada)', email: owner2.email, password: DEMO_PASSWORD },
    { rol: 'PROPIETARIO (sin verificar)', email: owner3.email, password: DEMO_PASSWORD },
    { rol: 'INQUILINO', email: tenant1.email, password: DEMO_PASSWORD },
    { rol: 'INQUILINO (pase sin anuncios)', email: tenant2.email, password: DEMO_PASSWORD },
  ]);
  await AppDataSource.destroy();
}

run().catch(async (e) => {
  console.error('❌ Error en el seed:', e);
  if (AppDataSource.isInitialized) await AppDataSource.destroy();
  process.exit(1);
});
