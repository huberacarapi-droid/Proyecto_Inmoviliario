import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { NotificationType, Role } from '../../common/enums';
import { NotificationsService } from '../notifications/notifications.service';
import { User } from '../users/user.entity';
import { UsersService } from '../users/users.service';
import { LoginDto, RegisterDto } from './auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly notifications: NotificationsService,
  ) {}

  private sign(user: User) {
    return this.jwt.sign({ sub: user.id, role: user.role, typ: 'access' });
  }

  async register(dto: RegisterDto) {
    const user = await this.users.create(dto);
    await this.notifications.notify(user.id, {
      type: NotificationType.SYSTEM,
      title: '¡Bienvenido a InmoMind AI!',
      body:
        user.role === Role.OWNER
          ? 'Verifica tu identidad para obtener el sello «Propietario Verificado» y publicar tus inmuebles.'
          : 'Cuéntale al asistente IA qué buscas y te mostraremos opciones verificadas en el mapa.',
      link: user.role === Role.OWNER ? '/owner/verificacion' : '/app/asistente',
    });
    return { accessToken: this.sign(user), user: UsersService.toPublic(user) };
  }

  async login(dto: LoginDto) {
    const user = await this.users.findByEmailWithPassword(dto.email);
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Correo o contraseña incorrectos');
    }
    if (!user.isActive) throw new ForbiddenException('Tu cuenta está suspendida. Contacta a soporte.');
    await this.users.touchLogin(user.id);
    return { accessToken: this.sign(user), user: UsersService.toPublic(user) };
  }
}
