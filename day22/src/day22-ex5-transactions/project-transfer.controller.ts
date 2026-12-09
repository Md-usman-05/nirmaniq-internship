import { Body, Controller, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ProjectTransferService } from './project-transfer.service.js';

@Controller('projects')
export class ProjectTransferController {
  constructor(private readonly transferService: ProjectTransferService) {}

  @Post(':id/transfer')
  transferProject(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { newPeId: string; simulateFailure?: boolean },
  ) {
    return this.transferService.transferProjectToNewPe(
      id,
      body.newPeId,
      body.simulateFailure ?? false,
    );
  }
}