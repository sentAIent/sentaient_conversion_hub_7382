import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() { return cookieStore.getAll(); },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) =>
                cookieStore.set(name, value, options)
              );
            } catch (error) {}
          },
        },
      }
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = user.id;

    const { tier } = await request.json();

    if (!tier) {
      return NextResponse.json({ error: 'Missing tier' }, { status: 400 });
    }

    // Real Stripe Checkout when STRIPE_SECRET_KEY is configured
    if (process.env.STRIPE_SECRET_KEY) {
      const Stripe = (await import('stripe')).default;
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
      const normalizedTier = tier.toLowerCase().includes('max') ? 'max' : 'pro';
      const priceId =
        normalizedTier === 'max'
          ? process.env.STRIPE_PRICE_MAX_ID
          : process.env.STRIPE_PRICE_PRO_ID;

      if (priceId) {
        const origin = new URL(request.url).origin;
        const session = await stripe.checkout.sessions.create({
          mode: 'subscription',
          line_items: [{ price: priceId, quantity: 1 }],
          client_reference_id: userId,
          metadata: { tier: normalizedTier },
          success_url: `${origin}/?payment_success=true&tier=${normalizedTier}`,
          cancel_url: `${origin}/pricing?canceled=true`,
        });
        return NextResponse.json({ url: session.url });
      }
    }

    // Local/sandbox simulation fallback when STRIPE_SECRET_KEY or price IDs are unset
    const normalizedTier = tier.toLowerCase().includes('max') ? 'max' : 'pro';
    const simulatedSessionId = `cs_test_${Math.random().toString(36).substring(2, 15)}`;

    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const { createClient } = require('@supabase/supabase-js');
      const serviceRoleSupabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY
      );

      await serviceRoleSupabase
        .from('users')
        .update({ subscription_tier: normalizedTier })
        .eq('id', userId);
    }

    const successUrl = new URL(`/?payment_success=true&tier=${normalizedTier}&session=${simulatedSessionId}`, request.url).toString();
    return NextResponse.json({ url: successUrl });
  } catch (error: any) {
    console.error('Checkout error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
