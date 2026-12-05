import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Initialize a service role client to bypass RLS for webhook updates
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co',
  process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-service-role-key'
);

export async function POST(req: Request) {
  try {
    const body = await req.text();
    const signature = req.headers.get('stripe-signature');
    
    // Note: In production, verify the signature using crypto or stripe SDK
    // For this implementation, we simulate parsing the event
    const event = JSON.parse(body);

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      
      // Look up user by email or client_reference_id
      const customerEmail = session.customer_details?.email;
      const tier = session.amount_total > 1500 ? 'ultra' : 'pro'; // Basic inference

      if (customerEmail && process.env.SUPABASE_SERVICE_ROLE_KEY) {
        // Find user by email
        const { data: users } = await supabaseAdmin
          .from('users')
          .select('id')
          .eq('email', customerEmail)
          .limit(1);

        if (users && users.length > 0) {
          const userId = users[0].id;
          // Update the user's tier
          await supabaseAdmin
            .from('maya_settings')
            .update({ userTier: tier })
            .eq('user_id', userId);
        }
      }
    }

    return NextResponse.json({ received: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}
