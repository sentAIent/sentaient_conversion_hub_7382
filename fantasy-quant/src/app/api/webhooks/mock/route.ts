import { NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase/serviceClient';
import { requireAdminSession } from '@/lib/security/adminAuth';

export async function POST(request: Request) {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json(
      { error: 'Mock webhook endpoint is disabled in production' },
      { status: 403 }
    );
  }

  const auth = await requireAdminSession(request);
  if (!auth.ok) return auth.response;

  const supabaseAdmin = getServiceSupabase();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: 'Database client unavailable' }, { status: 503 });
  }

  try {
    const body = await request.json();
    const { user_id, tier } = body;

    if (!user_id || !tier) {
      return NextResponse.json({ error: 'Missing user_id or tier' }, { status: 400 });
    }

    const validTiers = ['free', 'pro', 'elite'];
    if (!validTiers.includes(tier)) {
      return NextResponse.json({ error: 'Invalid tier' }, { status: 400 });
    }

    // Update user's subscription tier
    const { data, error } = await supabaseAdmin
      .from('users')
      .update({ subscription_tier: tier })
      .eq('id', user_id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ success: true, user: data });
  } catch (error: any) {
    console.error('Mock webhook error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
