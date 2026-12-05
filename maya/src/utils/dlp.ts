export function redactPII(text: string): string {
  if (!text) return '';
  let redacted = text;

  // Redact SSN (e.g., 123-45-6789 or 123456789)
  const ssnRegex = /\b\d{3}[- ]?\d{2}[- ]?\d{4}\b/g;
  redacted = redacted.replace(ssnRegex, '[REDACTED SSN]');

  // Redact Email (e.g., user@example.com)
  const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
  redacted = redacted.replace(emailRegex, '[REDACTED EMAIL]');

  // Redact Phone Numbers (e.g., (123) 456-7890, 123-456-7890, etc.)
  const phoneRegex = /\b(?:\+?1[-.\s]?)?\(?([0-9]{3})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})\b/g;
  redacted = redacted.replace(phoneRegex, '[REDACTED PHONE]');

  return redacted;
}
