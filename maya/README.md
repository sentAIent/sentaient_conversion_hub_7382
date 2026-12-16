# Maya - Enterprise Edition

Welcome to the ultimate, state-of-the-art AI Companion platform. 

This repository is fully optimized for **maximum profit, viral social growth, and flawless user satisfaction.** It features tiered Stripe monetization, 3D WebGL WebXR rendering, fully-duplex interruptible voice AI, client-side emotion recognition, and PWA cross-platform capabilities.

## 🚀 Final Launch Instructions

### 1. Database Deployment (Supabase)
We have fully automated the database architecture. 
1. Go to your [Supabase Dashboard](https://supabase.com).
2. Create a new project.
3. Open the **SQL Editor** in Supabase and paste the entire contents of `supabase/migrations/20260930000000_initial_schema.sql`.
4. Click **Run**.
> *This script will instantly generate your user tables, subscription tiers, storage buckets, and enterprise-grade Row Level Security (RLS) policies.*

### 2. Monetization (Stripe)
1. Log into [Stripe](https://stripe.com).
2. Create two products with recurring monthly pricing:
   - **Pro Tier**: $9.99/mo (Unlocks VRoid Hub, unlimited local storage).
   - **Ultra Tier**: $29.99/mo (Unlocks Text-to-3D AI, real-time emotion detection, unlimited cloud sync).
3. Copy the **Price IDs** for both products.
4. Set up a Stripe Webhook pointing to `https://your-domain.com/api/webhooks/stripe` listening for `checkout.session.completed`.

### 3. Vercel Production Deployment
This app is designed to run flawlessly on Vercel's global edge network.
1. Push this code to a GitHub repository.
2. Go to [Vercel](https://vercel.com) and import the repository.
3. Add the following **Environment Variables** in Vercel before hitting Deploy:
   - `NEXT_PUBLIC_SUPABASE_URL` = Your Supabase Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = Your Supabase Anon Key
   - `SUPABASE_SERVICE_ROLE_KEY` = Your Supabase Service Role Key (Required for Stripe Webhooks to bypass RLS)
   - `STRIPE_SECRET_KEY` = Your Live Stripe Secret Key
   - `STRIPE_PRICE_ID_PRO` = `price_...`
   - `STRIPE_PRICE_ID_ULTRA` = `price_...`
   - `GEMINI_API_KEY` = Your Google AI Studio API Key (For vision/text LLM)

4. Click **Deploy**.

## 💰 Architecture Highlights

- **Growth Engine (Viral Hook)**: Selected subscriber groups (Free by default, configurable per tier) have a floating "Made with Maya Studio" 3D watermark rendered inside the WebGL canvas. When they use the "Record Clip" button, this watermark is baked into the exported MP4 video that they share to TikTok/X. Premium users get this removed by default.
- **Full-Duplex Voice AI**: Users can interrupt the avatar mid-sentence simply by speaking or typing.
- **Client-Side Emotion Recognition**: The framework is in place to read user facial expressions and append them dynamically to the LLM context (e.g., `[System Note: The user appears to be smiling]`).
- **Progressive Web App (PWA)**: Completely installable on iOS and Android home screens for maximum Daily Active Users (DAU).

## 🔒 Security & Type Safety
The entire codebase compiles with **zero TypeScript errors** (`npm run typecheck` approved). All backend routes securely parse payloads, and the database relies strictly on Postgres Row Level Security (RLS) to ensure tenant isolation.
