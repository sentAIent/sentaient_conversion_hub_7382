import Stripe from 'stripe';

/**
 * stripeService.js
 * Interfaces with Stripe API to log metered usage records and track credit consumption.
 */
export class StripeService {
    constructor(apiKey = null) {
        const secretKey = apiKey || (typeof process !== 'undefined' ? process.env.STRIPE_SECRET_KEY : null);
        this.stripe = secretKey ? new Stripe(secretKey, { apiVersion: '2023-10-16' }) : null;
    }

    /**
     * Reports user metered credit consumption to Stripe.
     * @param {string} subscriptionItemId Stripe subscription item identifier
     * @param {number} creditsConsumed Number of credit tokens used
     * @returns {Promise<Object>} Stripe usage record details
     */
    async reportUsage(subscriptionItemId, creditsConsumed) {
        if (!this.stripe) {
            console.warn('[StripeBilling] Stripe client not initialized. Falling back to mock billing event.');
            return {
                id: `mock_usage_${Math.random().toString(36).substring(2, 11)}`,
                quantity: Math.ceil(creditsConsumed),
                timestamp: Math.floor(Date.now() / 1000)
            };
        }

        try {
            const record = await this.stripe.subscriptionItems.createUsageRecord(
                subscriptionItemId,
                {
                    quantity: Math.ceil(creditsConsumed),
                    timestamp: Math.floor(Date.now() / 1000),
                    action: 'increment'
                }
            );
            console.log(`[StripeBilling] Logged usage record: ${record.id} with quantity: ${creditsConsumed}`);
            return record;
        } catch (err) {
            console.error('[StripeBilling] Failed to report metered usage metric:', err.message);
            throw err;
        }
    }
    /**
     * Generates a checkout session URL for the AI Companion Subscription.
     * @param {string} userId The Supabase user ID
     * @returns {Promise<string>} The checkout session URL
     */
    async createAiCompanionCheckoutSession(userId, origin = 'https://sentaient.com') {
        if (!this.stripe) {
            throw new Error('Stripe secret key is not configured for AI Companion checkout.');
        }

        const priceId = typeof process !== 'undefined' ? process.env.STRIPE_AI_COMPANION_PRICE_ID : null;
        const lineItem = priceId
            ? { price: priceId, quantity: 1 }
            : {
                price_data: {
                    currency: 'usd',
                    unit_amount: 1999,
                    product_data: {
                        name: 'AI Desktop Companion Subscription',
                        description: 'Proactive AI Companion with local Screenpipe & voice copilot.',
                    },
                    recurring: { interval: 'month' },
                },
                quantity: 1,
            };

        const session = await this.stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            mode: 'subscription',
            line_items: [lineItem],
            ...(userId ? { client_reference_id: String(userId) } : {}),
            metadata: {
                userId: userId ? String(userId) : '',
                productKey: 'aiCompanionMonthly',
                planId: 'prod_ai_companion_monthly',
            },
            success_url: `${origin}/checkout-success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${origin}/pricing`,
        });
        return session.url;
    }
}

export default StripeService;
