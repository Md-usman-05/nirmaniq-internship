import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { UploadDto } from './dto/upload.dto.js';
@ApiTags('Uploads')
@ApiBearerAuth('JWT-auth')
@Controller('uploads')
@UseGuards(JwtAuthGuard)
@Throttle({ default: { limit: 50, ttl: 60_000 } })
export class UploadsController {
  @Post()
  @ApiOperation({ summary: 'Validate and accept upload metadata' })
  @ApiCreatedResponse({ description: 'Upload metadata accepted.' })
  @ApiTooManyRequestsResponse({
    description: 'Uploads are limited to 50 requests per minute.',
  })
  create(@Body() body: UploadDto): UploadDto {
    return body;
  }
}
