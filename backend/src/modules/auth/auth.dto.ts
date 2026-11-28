import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsIn, IsOptional, IsString, Length, Matches, MinLength } from 'class-validator';
import { Role } from '../../common/enums';

export class RegisterDto {
  @ApiProperty({ example: 'María Quispe' })
  @IsString()
  @Length(3, 120)
  fullName: string;

  @ApiProperty({ example: 'maria@correo.com' })
  @IsEmail({}, { message: 'Correo electrónico inválido' })
  email: string;

  @ApiProperty({ example: '+591 71234567', required: false })
  @IsOptional()
  @Matches(/^[0-9+\s-]{7,20}$/, { message: 'Teléfono inválido' })
  phone?: string;

  @ApiProperty({ example: 'MiClave2026' })
  @IsString()
  @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres' })
  password: string;

  @ApiProperty({ enum: [Role.TENANT, Role.OWNER] })
  @IsIn([Role.TENANT, Role.OWNER], { message: 'Rol inválido' })
  role: Role;
}

export class LoginDto {
  @ApiProperty({ example: 'inquilino@inmomind.bo' })
  @IsEmail({}, { message: 'Correo electrónico inválido' })
  email: string;

  @ApiProperty({ example: 'Demo2026!' })
  @IsString()
  password: string;
}
