import { PiiSafeLogger, redactPiiString, sanitizeValue } from '../src/common/logger/pii-safe.logger';

describe('PiiSafeLogger', () => {
  it('redacts emails, phones, and Bearer/raw JWTs inside strings', () => {
    const raw =
      'User admin@nirmaniq.com phone +91 9876543210 sent Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.sig123 and raw eyJaaa.bbb.ccc';
    const clean = redactPiiString(raw);
    expect(clean).toContain('a***@nirmaniq.com');
    expect(clean).toContain('[REDACTED_PHONE]');
    expect(clean).toContain('Bearer [REDACTED_JWT]');
    expect(clean).not.toContain('admin@nirmaniq.com');
    expect(clean).not.toContain('9876543210');
    expect(clean).not.toContain('sig123');
  });

  it('redacts sensitive object keys recursively and handles circular refs & errors', () => {
    const cyclic: Record<string, unknown> = { password: 'secret', nested: { token: 'abc' } };
    cyclic.self = cyclic;

    const sanitized = sanitizeValue(cyclic) as Record<string, unknown>;
    expect(sanitized.password).toBe('[REDACTED]');
    expect((sanitized.nested as Record<string, unknown>).token).toBe('[REDACTED]');
    expect(sanitized.self).toBe('[Circular]');

    const errOut = sanitizeValue(new Error('Failed for pm@nirmaniq.com')) as Record<string, string>;
    expect(errOut.message).toBe('Failed for p***@nirmaniq.com');

    expect(sanitizeValue(['se@nirmaniq.com', 42, null, undefined])).toEqual([
      's***@nirmaniq.com',
      42,
      null,
      undefined,
    ]);
  });

  it('writes structured JSON lines to stdout and stderr', () => {
    const outSpy = jest.spyOn(process.stdout, 'write').mockImplementation(() => true);
    const errSpy = jest.spyOn(process.stderr, 'write').mockImplementation(() => true);
    const logger = new PiiSafeLogger();

    logger.log({ email: 'pm@nirmaniq.com', password: 'raw' }, 'Test');
    logger.warn('Warning for se@nirmaniq.com', 'Test');
    logger.debug('Debug info');
    logger.verbose('Verbose info');
    logger.error('Crash for admin@nirmaniq.com', 'Error: eyJaaa.bbb.ccc', 'Test');
    logger.error('No trace error');

    expect(outSpy).toHaveBeenCalledTimes(4);
    expect(errSpy).toHaveBeenCalledTimes(2);
    expect(String(errSpy.mock.calls[0][0])).toContain('[REDACTED_JWT]');
    outSpy.mockRestore();
    errSpy.mockRestore();
  });
});
