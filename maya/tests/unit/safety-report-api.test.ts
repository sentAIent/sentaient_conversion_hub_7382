import { describe, it, expect } from 'vitest';
import { POST } from '@/app/api/report/route';

describe('/api/report Route (App Store Guideline 1.2 & Safety Compliance)', () => {
  it('returns 200 and reportId when valid report is submitted', async () => {
    const req = new Request('http://localhost:3000/api/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messageId: 'msg-42',
        content: 'This AI response seemed inappropriate or inaccurate',
        reason: 'inappropriate_or_offensive',
        timestamp: new Date().toISOString(),
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.reportId).toMatch(/^rep_\d+/);
    expect(body.message).toContain('Response reported');
  });

  it('returns 400 when content is missing', async () => {
    const req = new Request('http://localhost:3000/api/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toContain('Content is required');
  });
});
