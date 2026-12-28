import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';
import type {
  AuthLoginResponse,
  AuthRefreshResponse,
  AuthUser,
  LoginInput,
  RefreshTokenInput,
} from '@training/types';

export class LoginDto implements LoginInput {
  @ApiProperty({ example: 'admin@nirmaniq.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'replace-with-a-secure-password', minLength: 6 })
  @IsString()
  @MinLength(6)
  password!: string;
}

export class RefreshTokenDto implements RefreshTokenInput {
  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    description: 'Valid refresh JWT issued by /auth/login or /auth/refresh',
  })
  @IsString()
  @IsNotEmpty()
  refreshToken!: string;
}

export class AuthUserResponseDto implements AuthUser {
  @ApiProperty({ example: 'usr-admin-01' })
  id!: string;

  @ApiProperty({ example: 'Md. Usman' })
  name!: string;

  @ApiProperty({ example: 'admin@nirmaniq.com' })
  email!: string;

  @ApiProperty({ example: 'PM' })
  role!: string;
}

export class AuthLoginResponseDto implements AuthLoginResponse {
  @ApiProperty({ type: AuthUserResponseDto })
  user!: AuthUserResponseDto;

  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  accessToken!: string;

  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  refreshToken!: string;
}

export class AuthRefreshResponseDto implements AuthRefreshResponse {
  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  accessToken!: string;

  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  refreshToken!: string;
}
