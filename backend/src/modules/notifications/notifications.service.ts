import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { NotificationType, Role } from '../../common/enums';
import { User } from '../users/user.entity';
import { Notification } from './notification.entity';

export interface NotifyInput {
  type: NotificationType;
  title: string;
  body?: string;
  link?: string;
}

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification) private readonly repo: Repository<Notification>,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  notify(userId: string, input: NotifyInput) {
    return this.repo.save(this.repo.create({ userId, ...input }));
  }

  async notifyMany(userIds: string[], input: NotifyInput) {
    if (!userIds.length) return;
    await this.repo.insert(userIds.map((userId) => ({ userId, ...input })));
  }

  async notifyAdmins(input: NotifyInput) {
    const admins = await this.users.find({ where: { role: Role.ADMIN, isActive: true }, select: { id: true } });
    await this.notifyMany(
      admins.map((a) => a.id),
      input,
    );
  }

  async list(userId: string) {
    const [items, unread] = await Promise.all([
      this.repo.find({ where: { userId }, order: { createdAt: 'DESC' }, take: 50 }),
      this.repo.count({ where: { userId, read: false } }),
    ]);
    return { items, unread };
  }

  async markRead(userId: string, ids: string[]) {
    await this.repo.update({ userId, id: In(ids) }, { read: true });
    return { ok: true };
  }

  async markAllRead(userId: string) {
    await this.repo.update({ userId, read: false }, { read: true });
    return { ok: true };
  }
}
