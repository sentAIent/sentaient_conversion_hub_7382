import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { tier } = await req.json();
    
    if (!process.env.STRIPE_SECRET_KEY) {
      return NextResponse.json(
        { error: 'Stripe checkout is not configured in this environment.' },
        { status: 503 }
      );
    }

    const priceId = tier === 'ultra' 
      ? process.env.STRIPE_PRICE_ID_ULTRA 
      : process.env.STRIPE_PRICE_ID_PRO;

    if (!priceId) {
      return NextResponse.json(
        { error: `Missing Stripe price ID for ${tier} plan.` },
        { status: 503 }
      );
    }

    // Use native fetch to call Stripe API without requiring the stripe-node SDK dependency
    const params = new URLSearchParams();
    params.append('success_url', `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/?success=true`);
    params.append('cancel_url', `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/?canceled=true`);
    params.append('line_items[0][price]', priceId);
    params.append('line_items[0][quantity]', '1');
    params.append('mode', 'subscription');

    const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.STRIPE_SECRET_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: params.toString()
    });

    const session = await response.json();

    if (!response.ok) {
      throw new Error(session.error?.message || 'Failed to create Stripe session');
    }

    return NextResponse.json({ url: session.url });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
