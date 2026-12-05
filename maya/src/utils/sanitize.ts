export function sanitizeInput(input: string): string {
  if (!input) return '';
  // Basic HTML/Script stripping since DOMPurify is blocked
  // Remove script tags and their contents
  let sanitized = input.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  // Remove HTML tags
  sanitized = sanitized.replace(/<[^>]*>?/gm, '');
  // Encode common dangerous characters
  sanitized = sanitized
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
  return sanitized;
}
