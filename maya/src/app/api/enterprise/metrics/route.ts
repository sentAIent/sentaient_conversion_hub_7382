import { NextResponse } from 'next/server';
import { getEnterpriseMetrics } from '@/lib/enterprise-agent';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const tenantId = searchParams.get('tenantId') || undefined;
  return NextResponse.json(getEnterpriseMetrics(tenantId));
}
