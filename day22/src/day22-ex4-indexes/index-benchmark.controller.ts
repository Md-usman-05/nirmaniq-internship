import { Controller, Delete, Get, Post } from '@nestjs/common';
import { IndexBenchmarkService } from './index-benchmark.service.js';

@Controller('benchmark')
export class IndexBenchmarkController {
  constructor(private readonly benchmarkService: IndexBenchmarkService) {}

  @Post('seed-bulk')
  seedBulk() {
    return this.benchmarkService.seedBulkProgressEntries(25000);
  }

  @Get('explain')
  explain() {
    return this.benchmarkService.runExplainAnalyze();
  }

  @Post('add-index')
  addIndex() {
    return this.benchmarkService.addCompositeIndex();
  }

  @Delete('drop-index')
  dropIndex() {
    return this.benchmarkService.dropCompositeIndex();
  }
}