import { Injectable, type LoggerService } from '@nestjs/common';

const SENSITIVE_KEY_PATTERN =
  /password|passwd|secret|token|authorization|cookie|jwt|apikey|api_key|creditcard|ssn|aadhaar|pan/i;

const EMAIL_REGEX = /\b([a-zA-Z0-9._%+-])([a-zA-Z0-9._%+-]*)@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/g;
const JWT_REGEX = /\b(Bearer\s+)?eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\b/g;
const PHONE_REGEX = /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3}\)?[\s-]?)\d{3}[\s-]?\d{4}\b/g;

export function redactPiiString(input: string): string {
  return input
    .replace(JWT_REGEX, (_match, bearer: string | undefined) =>
      bearer ? 'Bearer [REDACTED_JWT]' : '[REDACTED_JWT]',
    )
    .replace(EMAIL_REGEX, '$1***@$3')
    .replace(PHONE_REGEX, '[REDACTED_PHONE]');
}

export function sanitizeValue(value: unknown, seen = new WeakSet<object>()): unknown {
  if (typeof value === 'string') {
    return redactPiiString(value);
  }
  if (value === null || value === undefined || typeof value !== 'object') {
    return value;
  }
  if (value instanceof Error) {
    return {
      name: value.name,
      message: redactPiiString(value.message),
    };
  }
  if (seen.has(value)) {
    return '[Circular]';
  }
  seen.add(value);

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item, seen));
  }

  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      out[key] = '[REDACTED]';
    } else {
      out[key] = sanitizeValue(val, seen);
    }
  }
  return out;
}

@Injectable()
export class PiiSafeLogger implements LoggerService {
  private emit(level: string, message: unknown, context?: string, extra?: unknown): void {
    const payload: Record<string, unknown> = {
      timestamp: new Date().toISOString(),
      level,
      context: context ?? 'App',
      message: sanitizeValue(message),
    };
    if (extra !== undefined) {
      payload.meta = sanitizeValue(extra);
    }
    const line = `${JSON.stringify(payload)}\n`;
    if (level === 'error') {
      process.stderr.write(line);
    } else {
      process.stdout.write(line);
    }
  }

  log(message: unknown, context?: string): void {
    this.emit('info', message, context);
  }

  error(message: unknown, trace?: string, context?: string): void {
    this.emit('error', message, context, trace ? { trace: redactPiiString(trace) } : undefined);
  }

  warn(message: unknown, context?: string): void {
    this.emit('warn', message, context);
  }

  debug(message: unknown, context?: string): void {
    this.emit('debug', message, context);
  }

  verbose(message: unknown, context?: string): void {
    this.emit('verbose', message, context);
  }
}
