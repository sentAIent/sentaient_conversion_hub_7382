import asyncio
import os
from livekit.agents import AutoSubscribe, JobContext, WorkerOptions, cli, llm
from livekit.agents.pipeline import VoicePipelineAgent
from livekit.plugins import google, silero
from supabase import create_client, Client

supabase_url = os.environ.get("SUPABASE_URL")
supabase_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
supabase: Client = create_client(supabase_url, supabase_key) if supabase_url and supabase_key else None

async def billing_loop(ctx: JobContext, user_id: str, agent: VoicePipelineAgent):
    while True:
        await asyncio.sleep(60) # Wait 60 seconds
        if not supabase:
            continue
            
        # Fetch current balance
        res = supabase.table('users').select('minutes_balance, subscription_tier').eq('id', user_id).execute()
        if not res.data:
            continue
            
        user_data = res.data[0]
        balance = user_data.get('minutes_balance', 0)
        tier = user_data.get('subscription_tier', 'free')
        
        if tier == 'enterprise':
            continue # Unlimited
            
        if balance <= 0:
            await agent.say("I'm sorry, but your voice minutes have run out. Please upgrade your plan in settings to continue chatting.")
            await asyncio.sleep(5)
            await ctx.room.disconnect()
            break
            
        # Decrement by 1
        supabase.table('users').update({'minutes_balance': balance - 1}).eq('id', user_id).execute()

async def entrypoint(ctx: JobContext):
    # Retrieve user_id from token metadata (LiveKit standard is to pass this in participant identity or metadata)
    # We will assume ctx.room.local_participant.identity contains the user ID, or it was passed in connection
    user_id = "test-user-id" # Fallback
    
    await ctx.connect(auto_subscribe=AutoSubscribe.AUDIO_ONLY)

    for p in ctx.room.remote_participants.values():
        user_id = p.identity
        break

    if supabase:
        # Check initial balance
        res = supabase.table('users').select('minutes_balance, subscription_tier').eq('id', user_id).execute()
        if res.data:
            user_data = res.data[0]
            balance = user_data.get('minutes_balance', 0)
            tier = user_data.get('subscription_tier', 'free')
            
            if tier != 'enterprise' and balance <= 0:
                print(f"User {user_id} has no minutes left. Disconnecting.")
                await ctx.room.disconnect()
                return

    agent = VoicePipelineAgent(
        vad=silero.VAD.load(),
        stt=google.STT(),
        llm=google.LLM(model="gemini-1.5-flash"),
        tts=google.TTS(),
        chat_ctx=llm.ChatContext().append(
            role="system",
            text="You are Kai, an AI voice companion powered by Gemini."
        ),
    )

    agent.start(ctx.room)
    
    # Start the billing decrement loop
    asyncio.create_task(billing_loop(ctx, user_id, agent))
    
    await asyncio.sleep(1)
    await agent.say("Hello, I'm connected and ready.", allow_interruptions=True)

if __name__ == "__main__":
    cli.run_app(WorkerOptions(entrypoint_fnc=entrypoint))
