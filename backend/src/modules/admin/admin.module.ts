import { Controller, Get, Injectable, Module } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Roles } from '../../common/decorators';
import { Role } from '../../common/enums';

@Injectable()
export class AdminService {
  constructor(@InjectDataSource() private readonly ds: DataSource) {}

  async stats() {
    const q = (sql: string, params: any[] = []) => this.ds.query(sql, params);
    const [
      users,
      properties,
      revenue,
      monthly,
      pendingVerifications,
      openReports,
      pendingPayments,
      zones,
      modality,
      unlocks,
      recentUsers,
    ] = await Promise.all([
      q(`SELECT role, COUNT(*)::int AS count FROM users GROUP BY role`),
      q(`SELECT status, COUNT(*)::int AS count FROM properties GROUP BY status`),
      q(`SELECT COALESCE(SUM(amount),0)::float AS total,
                COALESCE(SUM(amount) FILTER (WHERE concept = 'AD_FREE_PASS'),0)::float AS passes,
                COALESCE(SUM(amount) FILTER (WHERE concept <> 'AD_FREE_PASS'),0)::float AS publications
         FROM payments WHERE status = 'PAID'`),
      q(`SELECT to_char(date_trunc('month', m), 'YYYY-MM') AS month,
                COALESCE(SUM(p.amount),0)::float AS revenue,
                COUNT(p.id)::int AS payments
         FROM generate_series(date_trunc('month', now()) - interval '5 months', date_trunc('month', now()), interval '1 month') AS m
         LEFT JOIN payments p ON p.status = 'PAID' AND date_trunc('month', p."paidAt") = m
         GROUP BY m ORDER BY m`),
      q(`SELECT COUNT(*)::int AS c FROM verification_requests WHERE status = 'PENDING'`),
      q(`SELECT COUNT(*)::int AS c FROM reports WHERE status = 'OPEN'`),
      q(`SELECT COUNT(*)::int AS c FROM payments WHERE status = 'IN_REVIEW'`),
      q(`SELECT zone, COUNT(*)::int AS count FROM properties WHERE status = 'ACTIVE' GROUP BY zone ORDER BY count DESC LIMIT 8`),
      q(`SELECT modality, COUNT(*)::int AS count, ROUND(AVG(price))::int AS "avgPrice", currency
         FROM properties WHERE status = 'ACTIVE' GROUP BY modality, currency`),
      q(`SELECT COUNT(*)::int AS c FROM contact_unlocks`),
      q(`SELECT id, "fullName", email, role, "createdAt" FROM users ORDER BY "createdAt" DESC LIMIT 6`),
    ]);

    const toMap = (rows: any[], key: string) => Object.fromEntries(rows.map((r) => [r[key], r.count]));
    return {
      users: toMap(users, 'role'),
      properties: toMap(properties, 'status'),
      revenue: revenue[0],
      monthly,
      pending: {
        verifications: pendingVerifications[0].c,
        reports: openReports[0].c,
        payments: pendingPayments[0].c,
      },
      zones,
      modality,
      unlocks: unlocks[0].c,
      recentUsers,
    };
  }
}

@ApiTags('Administración')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private readonly service: AdminService) {}

  @Get('stats')
  stats() {
    return this.service.stats();
  }
}

@Module({
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
