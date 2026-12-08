import { Global, Module } from '@nestjs/common';
import { PiiSafeLogger } from './pii-safe-logger.service.js';

@Global()
@Module({
  providers: [PiiSafeLogger],
  exports: [PiiSafeLogger],
})
export class PiiSafeLoggerModule {}