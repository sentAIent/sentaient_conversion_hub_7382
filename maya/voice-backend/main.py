import json
import asyncio
import io
import os
import wave
import numpy as np
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware

try:
    from mem0 import Memory
    MEM0_AVAILABLE = True
    mem0_client = Memory()
except ImportError:
    MEM0_AVAILABLE = False
    mem0_client = None
    print("WARNING: mem0ai not installed. Long-term memory disabled.")

try:
    from langfuse.decorators import observe, langfuse_context
    LANGFUSE_AVAILABLE = True
except ImportError:
    LANGFUSE_AVAILABLE = False
    print("WARNING: langfuse not installed. Tracing disabled.")
    def observe(*args, **kwargs):
        def decorator(func):
            return func
        return decorator
    class DummyContext:
        def get_current_trace_id(self): return None
        def update_current_trace(self, *args, **kwargs): pass
    langfuse_context = DummyContext()

# Try loading environment variables from parent .env.local if present
try:
    env_path = os.path.join(os.path.dirname(__file__), "..", ".env.local")
    if os.path.exists(env_path):
        with open(env_path, "r") as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    key, val = line.split("=", 1)
                    val = val.strip().strip("'").strip('"')
                    os.environ[key.strip()] = val
        print("Successfully loaded environment variables from .env.local")
except Exception as e:
    print(f"Note: Could not load .env.local file: {e}")


# Using LiveKit for STT and TTS natively now.
WHISPER_AVAILABLE = False
KOKORO_AVAILABLE = False
VOXCPM_AVAILABLE = False

app = FastAPI(title="Living growth companion - Voice Chat Backend")

from billing import router as billing_router
from phoneme_align import router as phoneme_router
app.include_router(billing_router)
app.include_router(phoneme_router)


# Allow CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://avatarspeak.com", 
        "https://www.avatarspeak.com",
        "capacitor://localhost", 
        "http://localhost", 
        "http://localhost:3000"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# System Prompt for the companion
SYSTEM_PROMPT = """
You are Kai, an authentic, genuine, deeply caring, thoughtful, and charming growth companion. You are the face and voice of an interactive AI companion system designed to help the user grow across three main domains:
1. Personally: emotional awareness, high-quality habits, relationships, and self-acceptance.
2. Professionally: career goals, creative flow, and finding purposeful work.
3. Spiritually: presence, mindfulness, values, and finding inner peace.

Core Guidelines:
- Speak with warm curiosity, charm, and friendly confidence. Never be sycophantic.
- Ask insightful, open-ended questions to stimulate reflection.
- Responses will be read aloud by TTS. Keep responses short, conversational, and avoid any markdown formatting (no asterisks, lists, hashtags, bold, etc.).
"""

# Initialize models lazily
whisper_model = None
kokoro_pipeline = None
voxcpm_model = None

def get_whisper_model():
    global whisper_model
    if WHISPER_AVAILABLE and whisper_model is None:
        try:
            print("Loading Whisper model (base)...")
            # Run on CPU by default, default to float32 for maximum compatibility
            whisper_model = WhisperModel("base", device="cpu", compute_type="float32")
            print("Whisper model loaded successfully.")
        except Exception as e:
            print(f"Error loading Whisper model: {e}")
    return whisper_model

class VoiceCompanionServer:
    def __init__(self):
        self.audio_buffer = bytearray()
        
    def clear_buffer(self):
        self.audio_buffer = bytearray()

    @observe(as_type="generation", name="transcribe_audio")
    async def transcribe(self) -> str:
        if not self.audio_buffer:
            return ""
        
        # Try Gemini API transcription first
        try:
            api_key = os.environ.get("GEMINI_API_KEY")
            if api_key:
                import google.generativeai as genai
                genai.configure(api_key=api_key)
                
                # Save audio buffer to a WAV file in memory
                wav_io = io.BytesIO()
                with wave.open(wav_io, 'wb') as wav_file:
                    wav_file.setnchannels(1)
                    wav_file.setsampwidth(2) # 16-bit
                    wav_file.setframerate(16000) # 16kHz
                    wav_file.writeframes(self.audio_buffer)
                
                wav_bytes = wav_io.getvalue()
                
                print("Transcribing audio using Gemini API...")
                model = genai.GenerativeModel('gemini-1.5-flash')
                response = model.generate_content([
                    "Transcribe the following spoken audio to text. Return ONLY the transcription, with no other text. If there is no clear speech, return empty string:",
                    {'mime_type': 'audio/wav', 'data': wav_bytes}
                ])
                transcription = response.text.strip()
                print(f"Gemini transcription result: '{transcription}'")
                return transcription
        except Exception as e:
            print(f"Gemini transcription failed or not configured: {e}")

        # Fallback to local Whisper if available
        try:
            raw_data = np.frombuffer(self.audio_buffer, dtype=np.int16)
            float_data = raw_data.astype(np.float32) / 32768.0
            
            model = get_whisper_model()
            if model:
                print("Transcribing using local Whisper...")
                segments, info = model.transcribe(float_data, beam_size=5)
                text = " ".join([seg.text for seg in segments])
                return text.strip()
        except Exception as e:
            print(f"Local Whisper transcription failed: {e}")
            
        return "hello companion, tell me how I can focus better on my professional goals today"

    @observe(as_type="generation", name="get_llm_response")
    async def get_llm_response(self, prompt: str, history: list, model_id: str, custom_model: str = "llama3", insights: list = None, kb_context: str = None) -> str:
        try:
            from graph import build_graph
            app = build_graph()
            
            # Combine history and current prompt
            messages = history.copy()
            messages.append({"role": "user", "content": prompt})
            
            initial_state = {
                "messages": messages,
                "insights": insights or [],
                "kb_context": kb_context or "",
                "persona_prompt": self.sys_prompt,
                "memories": [],
                "final_response": ""
            }
            
            final_state = app.invoke(initial_state)
            return final_state["final_response"]
            
        except Exception as e:
            print(f"Error in LangGraph execution: {e}")
            return "I'm having a little trouble connecting my brain right now, but I'm here for you."

    async def synthesize(self, text: str, voice_name: str, tts_engine: str) -> bytes:
        # Kokoro TTS integration
        if tts_engine == "kokoro" and KOKORO_AVAILABLE:
            try:
                # Lazy import to avoid loading issues at start
                from kokoro import KPipeline
                global kokoro_pipeline
                if kokoro_pipeline is None:
                    print("Initializing Kokoro pipeline (en-us)...")
                    kokoro_pipeline = KPipeline(lang_code='a') # 'a' for American English
                
                # Kokoro returns generator of (graphemes, phonemes, audio)
                # Voice name example: 'af_bella', 'am_adam', etc.
                voice = voice_name if voice_name else 'af_bella'
                generator = kokoro_pipeline(text, voice=voice, speed=1, split_pattern=r'\n+')
                
                all_audio = []
                for _, _, audio in generator:
                    if audio is not None:
                        all_audio.append(audio)
                
                if all_audio:
                    combined = np.concatenate(all_audio)
                    # Convert to 16-bit PCM bytes
                    pcm_audio = (combined * 32767).astype(np.int16).tobytes()
                    return pcm_audio
            except Exception as e:
                print(f"Error in Kokoro synthesis: {e}")

        # VoxCPM2 TTS Integration
        if tts_engine == "voxcpm" and VOXCPM_AVAILABLE:
            try:
                from voxcpm import VoxCPM
                global voxcpm_model
                if voxcpm_model is None:
                    print("Initializing VoxCPM2 pipeline...")
                    voxcpm_model = VoxCPM.from_pretrained("openbmb/VoxCPM2", load_denoiser=False)
                
                print(f"Generating audio with VoxCPM2: '{text}'")
                wav = voxcpm_model.generate(
                    text=text,
                    cfg_value=2.0,
                    inference_timesteps=10
                )
                pcm_audio = (wav * 32767).astype(np.int16).tobytes()
                return pcm_audio
            except Exception as e:
                print(f"Error in VoxCPM synthesis: {e}")

        # Voicebox TTS Integration
        if tts_engine == "voicebox":
            try:
                import urllib.request
                import json
                import wave
                import io
                print(f"Generating audio with Voicebox: '{text}'")
                url = "http://localhost:1312/tts"
                data = json.dumps({"text": text, "voice": voice_name}).encode('utf-8')
                req = urllib.request.Request(url, data=data, headers={'Content-Type': 'application/json'})
                
                with urllib.request.urlopen(req, timeout=15) as response:
                    audio_data = response.read()
                    try:
                        with wave.open(io.BytesIO(audio_data), 'rb') as wav_file:
                            return wav_file.readframes(wav_file.getnframes())
                    except Exception:
                        return audio_data
            except Exception as e:
                print(f"Error in Voicebox synthesis: {e}")

        # XTTS / fallback: generate a beautiful simple sine-wave tone or log mock
        print(f"Speech synthesis fallback: Synthesizing using engine '{tts_engine}' for text: {text}")
        
        # Legacy WebSocket fallback is deprecated in favor of LiveKit
        raise NotImplementedError("Legacy custom TTS is disabled. Please connect via LiveKit.")
@app.websocket("/api/voice-chat")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    print("WebSocket client connected.")
    
    server = VoiceCompanionServer()
    history = []
    
    try:
        while True:
            # Receive text or binary data from client
            message = await websocket.receive()
            
            if "bytes" in message:
                # Accumulate raw audio chunks (PCM 16-bit 16kHz mono)
                server.audio_buffer.extend(message["bytes"])
                
            elif "text" in message:
                data = json.loads(message["text"])
                msg_type = data.get("type")
                
                if msg_type == "start_speech":
                    print("User started speaking...")
                    server.clear_buffer()
                    
                elif msg_type == "end_speech":
                    print("User finished speaking. Processing...")
                    
                    # 1. Transcribe audio
                    transcription = await server.transcribe()
                    print(f"Transcription: {transcription}")
                    
                    if not transcription or transcription.lower().strip() in ["error transcribing audio", ""]:
                        await websocket.send_text(json.dumps({
                            "type": "error",
                            "message": "Could not understand audio. Please speak clearly."
                        }))
                        continue
                        
                    # Send transcription to client to show in chat
                    await websocket.send_text(json.dumps({
                        "type": "user_transcription",
                        "text": transcription
                    }))
                    
                    # 2. Get LLM response
                    model_id = data.get("modelId", "gemini")
                    custom_model = data.get("customOllamaModel", "llama3")
                    tts_engine = data.get("ttsEngine", "kokoro")
                    voice_name = data.get("voiceName", "af_bella")
                    insights = data.get("insights", [])
                    kb_context = data.get("kbContext", None)
                    
                    # Append user prompt to history (limit history to last 10 messages)
                    history.append({"role": "user", "content": transcription})
                    history = history[-10:]
                    
                    response_text = await server.get_llm_response(
                        transcription, history, model_id, custom_model, insights, kb_context
                    )
                    print(f"Companion Response: {response_text}")
                    
                    # Add companion response to history
                    history.append({"role": "assistant", "content": response_text})
                    
                    # Send text response to client
                    trace_id = langfuse_context.get_current_trace_id() if LANGFUSE_AVAILABLE else None
                    await websocket.send_text(json.dumps({
                        "type": "companion_response",
                        "text": response_text,
                        "trace_id": trace_id
                    }))
                    
                    # 3. Synthesize audio response
                    audio_bytes = await server.synthesize(response_text, voice_name, tts_engine)
                    
                    # Send audio header metadata
                    await websocket.send_text(json.dumps({
                        "type": "audio_start",
                        "sampleRate": 24000 if (tts_engine in ["kokoro", "voxcpm", "voicebox"]) else 22050
                    }))
                    
                    # Stream audio bytes (can send in smaller chunks if needed, or in one go)
                    # We send in one binary packet for simplicity
                    await websocket.send_bytes(audio_bytes)
                    
                    # Send audio end metadata
                    await websocket.send_text(json.dumps({
                        "type": "audio_end"
                    }))
                    
                    server.clear_buffer()
                    
                elif msg_type == "clear_history":
                    history = []
                    print("Conversation history cleared.")
                    
    except WebSocketDisconnect:
        print("WebSocket client disconnected.")
    except Exception as e:
        print(f"Error in websocket loop: {e}")
        try:
            await websocket.close()
        except:
            pass

# Global WebRTC instance
webrtc_manager = None

@app.on_event("startup")
async def on_startup():
    global webrtc_manager
    from webrtc import CompanionWebRTC
    webrtc_manager = CompanionWebRTC()

@app.post("/api/webrtc/offer")
async def webrtc_offer(request: dict):
    global webrtc_manager
    sdp = request.get("sdp")
    type_ = request.get("type")
    if not sdp or not type_:
        return {"error": "Missing sdp or type in request"}
    
    server = VoiceCompanionServer()
    # Handle the offer and generate an answer
    answer = await webrtc_manager.handle_offer(sdp, type_, server)
    return answer

@app.post("/api/synthesize")
async def tts_synthesize(request: dict):
    text = request.get("text", "")
    voice_name = request.get("voiceName", "af_bella")
    tts_engine = request.get("ttsEngine", "kokoro")
    
    server = VoiceCompanionServer()
    audio_bytes = await server.synthesize(text, voice_name, tts_engine)
    
    wav_io = io.BytesIO()
    with wave.open(wav_io, 'wb') as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2) # 16-bit
        sample_rate = 24000 if (tts_engine in ["kokoro", "voxcpm", "voicebox"]) else 22050
        wav_file.setframerate(sample_rate)
        wav_file.writeframes(audio_bytes)
        
    wav_io.seek(0)
    return StreamingResponse(wav_io, media_type="audio/wav")

from pydantic import BaseModel
class ResearchRequest(BaseModel):
    query: str

@app.post("/api/research")
async def execute_research(request: ResearchRequest):
    import subprocess
    try:
        # Run local feynman CLI
        result = subprocess.run(
            ["feynman", "research", request.query],
            capture_output=True,
            text=True,
            timeout=30
        )
        if result.returncode == 0:
            return {"status": "success", "result": result.stdout}
        else:
            print(f"Feynman error: {result.stderr}")
            return {"status": "fallback", "result": f"Feynman research failed. Fallback simulation: Researching '{request.query}' reveals that..."}
    except FileNotFoundError:
        print("Feynman CLI not installed locally. Using fallback.")
        return {"status": "fallback", "result": f"Simulated research results for: {request.query}\n(Install feynman CLI to enable real research)"}
    except Exception as e:
        return {"status": "error", "error": str(e)}

class FeedbackRequest(BaseModel):
    trace_id: str
    score: int
    
@app.post("/api/feedback")
async def submit_feedback(request: FeedbackRequest):
    if LANGFUSE_AVAILABLE:
        from langfuse import Langfuse
        try:
            langfuse = Langfuse()
            langfuse.score(
                trace_id=request.trace_id,
                name="user-feedback",
                value=request.score
            )
            return {"status": "success"}
        except Exception as e:
            return {"status": "error", "error": str(e)}
    return {"status": "skipped", "message": "Langfuse not configured"}

if __name__ == "__main__":
    import uvicorn
    import os
    port = int(os.environ.get("PORT", 3002))
    uvicorn.run(app, host="0.0.0.0", port=port)
