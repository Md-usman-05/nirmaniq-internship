import { Module } from '@nestjs/common';
import { IndexBenchmarkController } from './index-benchmark.controller.js';
import { IndexBenchmarkService } from './index-benchmark.service.js';

@Module({
  controllers: [IndexBenchmarkController],
  providers: [IndexBenchmarkService],
})
export class Day22Ex4IndexModule {}