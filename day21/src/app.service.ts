import { Injectable } from '@nestjs/common';
import { PiiSafeLogger } from './exercise1-pii-logger/pii-safe-logger.service.js';

@Injectable()
export class AppService {
  constructor(private readonly logger: PiiSafeLogger) {}

  getHello(): string {
    this.logger.log(
      'User registered -> name: John Doe, email: john.doe@nirmaniq.com, phone: +91 9876543210',
      AppService.name,
    );

    this.logger.warn(
      { name: 'Alice Smith', email: 'alice@company.io', phone: '9123456789' },
      AppService.name,
    );

    return 'Check your NestJS terminal to see PII-masked logs!';
  }
}