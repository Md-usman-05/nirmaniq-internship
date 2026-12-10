import { All, Controller, Get, Param, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { TusUploadService } from './tus-upload.service.js';

@Controller('projects/:id/evidence')
export class EvidenceUploadController {
  constructor(private readonly tusUploadService: TusUploadService) {}

  @All('upload')
  async handleTusCreate(
    @Param('id') projectId: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    return this.tusUploadService.handleUpload(projectId, req, res);
  }

  @All('upload/:fileId')
  async handleTusChunk(
    @Param('id') projectId: string,
    @Param('fileId') fileId: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    return this.tusUploadService.handleUpload(projectId, req, res, fileId);
  }

  @Get()
  listEvidence(@Param('id') projectId: string) {
    return this.tusUploadService.listProjectEvidence(projectId);
  }

  @Get(':fileId')
  getEvidence(
    @Param('id') projectId: string,
    @Param('fileId') fileId: string,
  ) {
    return this.tusUploadService.getEvidenceById(projectId, fileId);
  }
}