import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { Role } from './enums';

export const IS_PUBLIC_KEY = 'isPublic';
/** Marca un endpoint como público. Si llega un token válido, igual se adjunta el usuario. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export const ROLES_KEY = 'roles';
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  isVerified: boolean;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser | null =>
    ctx.switchToHttp().getRequest().user ?? null,
);

/** Convierte "true"/"false"/"1"/"0" de query strings a boolean real. */
export const ToBoolean = () =>
  Transform(({ obj, key }) => {
    const v = obj[key];
    if (v === undefined || v === null || v === '') return undefined;
    if (typeof v === 'boolean') return v;
    return ['true', '1', 'yes', 'si', 'sí'].includes(String(v).toLowerCase());
  });
