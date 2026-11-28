import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { IS_PUBLIC_KEY, ROLES_KEY } from './decorators';
import { Role } from './enums';

/**
 * Guard JWT global. En rutas @Public() intenta autenticar pero nunca bloquea,
 * de modo que el controlador puede personalizar la respuesta si hay sesión.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  private isPublic(ctx: ExecutionContext): boolean {
    return !!this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
  }

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    if (this.isPublic(ctx)) {
      try {
        await super.canActivate(ctx);
      } catch {
        /* sesión opcional */
      }
      return true;
    }
    return (await super.canActivate(ctx)) as boolean;
  }

  handleRequest(err: any, user: any, _info: any, ctx: ExecutionContext) {
    if (this.isPublic(ctx)) return user || null;
    if (err || !user) throw err || new UnauthorizedException('Sesión inválida o expirada');
    return user;
  }
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (!roles || roles.length === 0) return true;
    const user = ctx.switchToHttp().getRequest().user;
    if (!user) throw new UnauthorizedException('Debe iniciar sesión');
    if (!roles.includes(user.role)) {
      throw new ForbiddenException('No tiene permisos para realizar esta acción');
    }
    return true;
  }
}
