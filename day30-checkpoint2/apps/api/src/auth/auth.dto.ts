import { UserRole } from '@cpt/types';
import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'pm@nirmaniq.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'Manager@123', minLength: 6 })
  @IsString()
  @MinLength(6)
  password!: string;
}

export class RegisterDto {
  @ApiProperty({ example: 'Aarav Engineer' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ example: 'aarav@nirmaniq.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'StrongPass@123', minLength: 8 })
  @IsString()
  @MinLength(8)
  password!: string;
}

export class RefreshTokenDto {
  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  @IsString()
  @IsNotEmpty()
  refreshToken!: string;
}

export class AuthUserDto {
  @ApiProperty()
  id!: string;
  @ApiProperty()
  name!: string;
  @ApiProperty()
  email!: string;
  @ApiProperty({ enum: UserRole })
  role!: UserRole;
}

export class AuthTokensDto {
  @ApiProperty({ type: AuthUserDto })
  user!: AuthUserDto;
  @ApiProperty()
  accessToken!: string;
  @ApiProperty()
  refreshToken!: string;
}
