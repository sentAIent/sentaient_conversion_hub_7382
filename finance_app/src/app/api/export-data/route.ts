import { NextResponse } from 'next/server';

export async function POST() {
  const payload = {
    exported_at: new Date().toISOString(),
    standard: 'GDPR_ARTICLE_20_PORTABILITY',
    entities: ['Personal Finances', 'Alpha Consulting LLC'],
    preferences: { ai_external_consent: false, tracking: false },
  };
  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': 'attachment; filename="user_data_export.json"',
    },
  });
}
