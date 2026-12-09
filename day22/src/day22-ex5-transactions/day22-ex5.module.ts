import { Module } from '@nestjs/common';
import { ProjectTransferController } from './project-transfer.controller.js';
import { ProjectTransferService } from './project-transfer.service.js';

@Module({
  controllers: [ProjectTransferController],
  providers: [ProjectTransferService],
})
export class Day22Ex5TransactionModule {}