import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional, IsString, Length, Matches, MinLength } from 'class-validator';
import { ToBoolean } from '../../common/decorators';
import { Role } from '../../common/enums';
import { PaginationDto } from '../../common/pagination.dto';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @Length(3, 120)
  fullName?: string;

  @IsOptional()
  @Matches(/^[0-9+\s-]{7,20}$/, { message: 'Teléfono inválido' })
  phone?: string;

  @IsOptional()
  @IsString()
  avatarUrl?: string;
}

export class ChangePasswordDto {
  @IsString()
  currentPassword: string;

  @IsString()
  @MinLength(8, { message: 'La nueva contraseña debe tener al menos 8 caracteres' })
  newPassword: string;
}

export class AdminUsersQueryDto extends PaginationDto {
  @ApiPropertyOptional({ enum: Role })
  @IsOptional()
  @IsEnum(Role)
  role?: Role;
}

export class AdminUpdateUserDto {
  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @ToBoolean()
  @IsBoolean()
  isVerified?: boolean;

  @IsOptional()
  @IsEnum(Role)
  role?: Role;
}
