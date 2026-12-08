import { Injectable, Logger } from '@nestjs/common';
import { getCorrelationId } from '../exercise2-interceptors/request-context.js';

@Injectable()
export class PiiSafeLogger {
  private readonly logger = new Logger();

  private maskPii(input: unknown): string {
    const text =
      typeof input === 'string' ? input : JSON.stringify(input ?? '');

    return text
      // 1. Email: rahul@nirmaniq.com -> r****@nirmaniq.com
      .replace(
        /\b([a-zA-Z0-9])[a-zA-Z0-9._%+-]*(@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/g,
        '$1****$2',
      )
      // 2. Phone: +91 9876543210 or 9876543210 -> ****3210
      .replace(/(?:\+?\d{1,3}[\s-]?)?(?:\d[\s-]?){6,9}(\d{4})\b/g, '****$1')
      // 3. Name pattern: "name: John Doe" or `"name":"Alice Smith"` -> J**** D**** / A**** S****
      .replace(
        /(["']?\bname["']?\s*[:=]\s*)(["']?)([A-Za-z]+(?:\s+[A-Za-z]+)*)\2/gi,
        (_match, prefix: string, quote: string, fullName: string) =>
          `${prefix}${quote}${this.maskName(fullName)}${quote}`,
      );
  }

  private formatMessage(input: unknown): string {
    const masked = this.maskPii(input);
    const correlationId = getCorrelationId();
    return correlationId ? `[${correlationId}] ${masked}` : masked;
  }

  maskName(fullName: string): string {
    return fullName
      .trim()
      .split(/\s+/)
      .map((part) => (part.length > 0 ? `${part[0]}****` : ''))
      .join(' ');
  }

  log(message: unknown, context?: string): void {
    this.logger.log(this.formatMessage(message), context);
  }

  warn(message: unknown, context?: string): void {
    this.logger.warn(this.formatMessage(message), context);
  }

  error(message: unknown, trace?: string, context?: string): void {
    this.logger.error(
      this.formatMessage(message),
      trace ? this.maskPii(trace) : undefined,
      context,
    );
  }

  debug(message: unknown, context?: string): void {
    this.logger.debug(this.formatMessage(message), context);
  }
}