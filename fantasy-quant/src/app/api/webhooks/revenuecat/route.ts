import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';

function verifyBearerToken(authHeader: string | null, secret: string): boolean {
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(authHeader || '', 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function resolveTierFromProductId(productId: string): 'free' | 'pro' | 'max' {
  const normalized = productId.toLowerCase();
  if (normalized.includes('max') || normalized.includes('syndicate') || normalized.includes('elite')) {
    return 'max';
  }
  if (normalized.includes('pro')) {
    return 'pro';
  }
  return 'free';
}

export async function POST(request: Request) {
  try {
    const webhookSecret = process.env.REVENUECAT_WEBHOOK_SECRET;
    if (webhookSecret) {
      const authHeader = request.headers.get('authorization');
      if (!verifyBearerToken(authHeader, webhookSecret)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    }

    const payload = await request.json();
    const event = payload?.event;

    if (!event || !event.type || !event.app_user_id) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    const userId = String(event.app_user_id);
    const productId = String(event.product_id || '');

    if (event.type === 'CANCELLATION' || event.type === 'BILLING_ISSUE') {
      // Subscription remains active until period end; EXPIRATION revokes access
      return NextResponse.json({ success: true, message: `${event.type} noted; active until expiration.` });
    }

    let newTier: 'free' | 'pro' | 'max' = 'free';
    if (
      event.type === 'INITIAL_PURCHASE' ||
      event.type === 'RENEWAL' ||
      event.type === 'UNCANCELLATION' ||
      event.type === 'PRODUCT_CHANGE'
    ) {
      newTier = resolveTierFromProductId(productId);
    } else if (event.type === 'EXPIRATION') {
      newTier = 'free';
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json({ error: 'Server database credentials not configured' }, { status: 500 });
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { error } = await supabase
      .from('users')
      .update({ subscription_tier: newTier })
      .eq('id', userId);

    if (error) throw error;

    return NextResponse.json({ success: true, tier: newTier });
  } catch (error: unknown) {
    console.error('RevenueCat Webhook Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
