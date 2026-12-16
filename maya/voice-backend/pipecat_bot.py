import asyncio
import os
import sys

from pipecat.frames.frames import EndFrame
from pipecat.pipeline.pipeline import Pipeline
from pipecat.pipeline.runner import PipelineRunner
from pipecat.pipeline.task import PipelineParams, PipelineTask
from pipecat.processors.aggregators.llm_response import LLMAssistantResponseAggregator, LLMUserResponseAggregator
from pipecat.services.google import GoogleLLMService
from pipecat.services.elevenlabs import ElevenLabsTTSService
from pipecat.transports.network.webrtc import WebRTCTransport, WebRTCTransportParams
from pipecat.vad.silero import SileroVADAnalyzer

import logging
try:
    from langfuse.decorators import observe
except ImportError:
    def observe(*args, **kwargs):
        return lambda func: func

logger = logging.getLogger(__name__)

@observe(as_type="generation", name="pipecat_voice_session")
async def run_pipecat_bot(room_url: str, token: str):
    """
    Main entrypoint for the Pipecat WebRTC Bot.
    """
    
    # Setup WebRTC Transport
    transport = WebRTCTransport(
        params=WebRTCTransportParams(
            audio_in_enabled=True,
            audio_out_enabled=True,
            camera_out_enabled=False,
            vad_enabled=True,
            vad_analyzer=SileroVADAnalyzer(),
        )
    )

    # Initialize Services
    # Using dummy/placeholder API keys since they'll be provided by the environment
    llm = GoogleLLMService(api_key=os.getenv("GEMINI_API_KEY", "dummy"), model="gemini-1.5-flash")
    tts = ElevenLabsTTSService(
        api_key=os.getenv("ELEVENLABS_API_KEY", "dummy"),
        voice_id=os.getenv("ELEVENLABS_VOICE_ID", "21m00Tcm4TlvDq8ikWAM"),
    )

    # We would use a real STT service here like DeepgramSTTService or Whisper
    # but for local mockup we just use the framework's mechanics.
    # Note: pipecat requires an STT service if processing audio to text.
    
    # Setup conversational memory
    messages = [
        {
            "role": "system",
            "content": "You are Sentaient, a helpful AI companion. Keep responses concise.",
        }
    ]
    
    tma_in = LLMUserResponseAggregator(messages)
    tma_out = LLMAssistantResponseAggregator(messages)

    # Define the pipeline
    pipeline = Pipeline(
        [
            transport.input(),   # WebRTC Audio In
            # stt,               # STT goes here
            tma_in,              # Aggregate User Text
            llm,                 # Generate LLM Response
            tts,                 # Text to Speech
            transport.output(),  # WebRTC Audio Out
            tma_out,             # Aggregate AI Text for history
        ]
    )

    task = PipelineTask(
        pipeline,
        params=PipelineParams(
            allow_interruptions=True,
            enable_metrics=True,
            enable_usage_metrics=True,
        ),
    )

    @transport.event_handler("on_client_connected")
    async def on_client_connected(transport, client):
        logger.info(f"Client connected: {client}")
        # Kick off the conversation
        messages.append(
            {"role": "system", "content": "Please introduce yourself to the user."}
        )
        await task.queue_frames([llm.create_context_frame(messages)])

    @transport.event_handler("on_client_disconnected")
    async def on_client_disconnected(transport, client):
        logger.info(f"Client disconnected: {client}")
        await task.queue_frames([EndFrame()])

    runner = PipelineRunner()
    
    logger.info("Starting Pipecat WebRTC Bot...")
    await runner.run(task)

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    asyncio.run(run_pipecat_bot("local_room", "local_token"))
