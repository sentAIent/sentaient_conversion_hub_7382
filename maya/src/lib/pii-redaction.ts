export function redactPII(text: string): string {
  if (!text) return text;
  
  // Redact Emails
  let redacted = text.replace(/([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9_-]+)/gi, '[EMAIL REDACTED]');
  
  // Redact Phone Numbers (Basic US format matching)
  redacted = redacted.replace(/\b(?:\+?1[-. ]?)?\(?([0-9]{3})\)?[-. ]?([0-9]{3})[-. ]?([0-9]{4})\b/g, '[PHONE REDACTED]');
  
  // Redact SSNs
  redacted = redacted.replace(/\b([0-9]{3})[-. ]?([0-9]{2})[-. ]?([0-9]{4})\b/g, '[SSN REDACTED]');
  
  return redacted;
}
