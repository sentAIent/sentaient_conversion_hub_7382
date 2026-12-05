import { describe, it, expect } from 'vitest';
import { redactPII } from '@/lib/pii-redaction';

describe('PII Redaction Engine', () => {
  it('should redact email addresses', () => {
    const input = 'My email is john.doe@example.com, please contact me!';
    const result = redactPII(input);
    expect(result).toBe('My email is [EMAIL REDACTED], please contact me!');
  });

  it('should redact phone numbers', () => {
    const input = 'Call me at 415-555-1234 or +1 (800) 555-0199.';
    const result = redactPII(input);
    expect(result).not.toContain('415-555-1234');
    expect(result).toContain('[PHONE REDACTED]');
  });

  it('should redact Social Security Numbers', () => {
    const input = 'SSN is 000-12-3456 confidential.';
    const result = redactPII(input);
    expect(result).toBe('SSN is [SSN REDACTED] confidential.');
  });

  it('should pass through text without PII untouched', () => {
    const input = 'Tell me about the history of quantum physics and the Four Noble Truths.';
    const result = redactPII(input);
    expect(result).toBe(input);
  });
});
