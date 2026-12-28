import { All, Controller, Get, Param, ParseUUIDPipe, Req, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { TusUploadService } from './tus-upload.service';

@ApiTags('Uploads')
@Controller()
export class UploadsController {
  constructor(private readonly tusService: TusUploadService) {}

  @SkipThrottle()
  @All('files')
  @ApiOperation({ summary: 'tus.io resumable upload creation endpoint (POST/OPTIONS)' })
  handleRoot(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.tusService.handle(req, res);
  }

  @SkipThrottle()
  @All('files/*')
  @ApiOperation({ summary: 'tus.io resumable upload chunk endpoint (HEAD/PATCH/DELETE)' })
  handleChunk(@Req() req: Request, @Res() res: Response): Promise<void> {
    return this.tusService.handle(req, res);
  }

  @Get('uploads')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'List latest uploaded site progress photos' })
  @ApiOkResponse({ description: 'Recent uploaded photos with BullMQ status.' })
  listAll() {
    return this.tusService.listByProject();
  }

  @Get('projects/:id/photos')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'List progress photos for a specific project' })
  @ApiOkResponse({ description: 'Project progress photos.' })
  listByProject(@Param('id', ParseUUIDPipe) id: string) {
    return this.tusService.listByProject(id);
  }
}
