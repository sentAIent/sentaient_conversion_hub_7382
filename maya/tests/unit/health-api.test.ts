import { describe, it, expect } from 'vitest';
import { GET, HEAD } from '@/app/api/health/route';

describe('/api/health Route', () => {
  it('GET /api/health returns ok status 200', async () => {
    const response = await GET();
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.status).toBe('ok');
    expect(body.service).toBe('maya-studio');
    expect(typeof body.timestamp).toBe('number');
  });

  it('HEAD /api/health returns 200 without body', async () => {
    const response = await HEAD();
    expect(response.status).toBe(200);
  });
});
