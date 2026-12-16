import os
import stripe
from fastapi import APIRouter, Request, HTTPException
from supabase import create_client, Client
from pydantic import BaseModel

router = APIRouter()

stripe.api_key = os.environ.get("STRIPE_SECRET_KEY")
webhook_secret = os.environ.get("STRIPE_WEBHOOK_SECRET")

# Initialize Supabase client
supabase_url = os.environ.get("SUPABASE_URL")
supabase_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY") # We need service role to update users table
if supabase_url and supabase_key:
    supabase: Client = create_client(supabase_url, supabase_key)
else:
    supabase = None
    print("WARNING: Supabase URL or Key not set. Billing webhooks will fail.")

class CheckoutRequest(BaseModel):
    priceId: str
    uid: str
    email: str

@router.post("/api/checkout")
async def create_checkout_session(req: CheckoutRequest):
    try:
        session = stripe.checkout.Session.create(
            payment_method_types=['card'],
            line_items=[{
                'price': req.priceId,
                'quantity': 1,
            }],
            mode='subscription',
            success_url='http://localhost:3000/dashboard?success=true',
            cancel_url='http://localhost:3000/pricing?canceled=true',
            client_reference_id=req.uid,
            customer_email=req.email
        )
        return {"url": session.url}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/api/webhooks/stripe")
async def stripe_webhook(request: Request):
    payload = await request.body()
    sig_header = request.headers.get("stripe-signature")

    try:
        event = stripe.Webhook.construct_event(
            payload, sig_header, webhook_secret
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail="Invalid payload")
    except stripe.error.SignatureVerificationError as e:
        raise HTTPException(status_code=400, detail="Invalid signature")

    if event['type'] == 'checkout.session.completed':
        session = event['data']['object']
        uid = session.get('client_reference_id')
        if uid and supabase:
            # Grant 300 minutes for PRO tier
            supabase.table('users').update({
                'subscription_tier': 'pro',
                'minutes_balance': 300
            }).eq('id', uid).execute()
            
    elif event['type'] == 'invoice.paid':
        # Recurring payment
        invoice = event['data']['object']
        # Find user by customer email or customer ID
        customer_email = invoice.get('customer_email')
        if customer_email and supabase:
            supabase.table('users').update({
                'minutes_balance': 300
            }).eq('email', customer_email).execute()

    return {"status": "success"}

@router.post("/api/webhooks/revenuecat")
async def revenuecat_webhook(request: Request):
    payload = await request.json()
    event = payload.get("event", {})
    event_type = event.get("type")
    app_user_id = event.get("app_user_id")

    if not app_user_id or not supabase:
        return {"status": "ignored"}

    if event_type in ["INITIAL_PURCHASE", "RENEWAL"]:
        # Give them their monthly allocation
        supabase.table('users').update({
            'subscription_tier': 'pro',
            'minutes_balance': 300
        }).eq('id', app_user_id).execute()

    return {"status": "success"}
