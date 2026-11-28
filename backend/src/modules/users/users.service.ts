import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { Role } from '../../common/enums';
import { addDays, paginate } from '../../common/utils';
import { User } from './user.entity';
import { AdminUpdateUserDto, AdminUsersQueryDto, ChangePasswordDto, UpdateProfileDto } from './users.dto';

export type PublicUser = Omit<User, 'passwordHash' | 'properties' | 'hasAdFreePass'> & {
  hasAdFreePass: boolean;
};

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly repo: Repository<User>) {}

  static toPublic(u: User): PublicUser {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { passwordHash, properties, ...rest } = u as any;
    return { ...rest, hasAdFreePass: !!u.adFreeUntil && new Date(u.adFreeUntil) > new Date() };
  }

  async create(data: {
    fullName: string;
    email: string;
    phone?: string;
    password: string;
    role: Role;
    isVerified?: boolean;
  }): Promise<User> {
    const email = data.email.trim().toLowerCase();
    if ((await this.repo.count({ where: { email } })) > 0) {
      throw new ConflictException('El correo ya está registrado');
    }
    const user = this.repo.create({
      fullName: data.fullName.trim(),
      email,
      phone: data.phone,
      role: data.role,
      isVerified: data.isVerified ?? false,
      passwordHash: await bcrypt.hash(data.password, 10),
    });
    return this.repo.save(user);
  }

  findByEmailWithPassword(email: string) {
    return this.repo
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.email = :email', { email: email.trim().toLowerCase() })
      .getOne();
  }

  async findById(id: string): Promise<User> {
    const u = await this.repo.findOne({ where: { id } });
    if (!u) throw new NotFoundException('Usuario no encontrado');
    return u;
  }

  async touchLogin(id: string) {
    await this.repo.update(id, { lastLoginAt: new Date() });
  }

  async updateProfile(id: string, dto: UpdateProfileDto) {
    await this.repo.update(id, dto);
    return UsersService.toPublic(await this.findById(id));
  }

  async changePassword(id: string, dto: ChangePasswordDto) {
    const u = await this.repo
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.id = :id', { id })
      .getOne();
    if (!u || !(await bcrypt.compare(dto.currentPassword, u.passwordHash))) {
      throw new BadRequestException('La contraseña actual no es correcta');
    }
    await this.repo.update(id, { passwordHash: await bcrypt.hash(dto.newPassword, 10) });
    return { ok: true };
  }

  async setVerified(id: string, value: boolean) {
    await this.repo.update(id, { isVerified: value });
  }

  async extendAdFree(id: string, days: number) {
    const u = await this.findById(id);
    const base = u.adFreeUntil && new Date(u.adFreeUntil) > new Date() ? new Date(u.adFreeUntil) : new Date();
    u.adFreeUntil = addDays(base, days);
    await this.repo.save(u);
    return u.adFreeUntil;
  }

  async adminList(q: AdminUsersQueryDto) {
    const { page = 1, limit = 12 } = q;
    const qb = this.repo.createQueryBuilder('u').orderBy('u.createdAt', 'DESC');
    if (q.role) qb.andWhere('u.role = :role', { role: q.role });
    if (q.q) {
      qb.andWhere('(u.fullName ILIKE :q OR u.email ILIKE :q OR u.phone ILIKE :q)', { q: `%${q.q}%` });
    }
    const [items, total] = await qb.skip((page - 1) * limit).take(limit).getManyAndCount();
    return paginate(items.map(UsersService.toPublic), total, page, limit);
  }

  async adminUpdate(id: string, dto: AdminUpdateUserDto) {
    const u = await this.findById(id);
    Object.assign(u, dto);
    return UsersService.toPublic(await this.repo.save(u));
  }

  countByRole() {
    return this.repo
      .createQueryBuilder('u')
      .select('u.role', 'role')
      .addSelect('COUNT(*)::int', 'count')
      .groupBy('u.role')
      .getRawMany<{ role: Role; count: number }>();
  }
}
