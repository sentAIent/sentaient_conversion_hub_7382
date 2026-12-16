import json
import asyncio
import numpy as np
from aiortc import RTCPeerConnection, RTCSessionDescription, MediaStreamTrack
import av

class TTSAudioTrack(MediaStreamTrack):
    """
    A WebRTC audio track that plays TTS audio bytes.
    """
    kind = "audio"

    def __init__(self):
        super().__init__()
        self.audio_queue = asyncio.Queue()
        self.sample_rate = 24000
        self.time = 0
        
    async def add_audio_chunk(self, pcm_bytes: bytes):
        """Add PCM 16-bit mono 24kHz audio bytes to be streamed out."""
        await self.audio_queue.put(pcm_bytes)

    async def recv(self):
        # Construct an av.AudioFrame from our bytes
        try:
            pcm_bytes = await asyncio.wait_for(self.audio_queue.get(), timeout=0.02)
        except asyncio.TimeoutError:
            # 20ms of silence at 24000Hz (16-bit mono = 480 samples = 960 bytes)
            pcm_bytes = b'\x00' * 960

        audio_array = np.frombuffer(pcm_bytes, dtype=np.int16).reshape(1, -1)
        frame = av.AudioFrame.from_ndarray(audio_array, format='s16', layout='mono')
        frame.sample_rate = self.sample_rate
        frame.pts = self.time
        self.time += frame.samples
        return frame


class CompanionWebRTC:
    def __init__(self):
        self.pcs = set()
    
    async def handle_offer(self, sdp: str, type: str, server_logic):
        offer = RTCSessionDescription(sdp, type)
        pc = RTCPeerConnection()
        self.pcs.add(pc)

        out_track = TTSAudioTrack()
        pc.addTrack(out_track)

        # We need a reference to the datachannel to send transcripts back
        data_channel_ref = {"channel": None}
        settings_ref = {
            "modelId": "gemini",
            "customOllamaModel": "llama3",
            "ttsEngine": "kokoro",
            "voiceName": "af_bella"
        }
        history = []

        @pc.on("datachannel")
        def on_datachannel(channel):
            data_channel_ref["channel"] = channel
            
            @channel.on("message")
            async def on_message(message):
                # When client sends text message or settings over datachannel
                try:
                    data = json.loads(message)
                    if data.get("type") == "settings":
                        settings = data.get("settings", {})
                        settings_ref["modelId"] = settings.get("modelId", "gemini")
                        settings_ref["customOllamaModel"] = settings.get("customOllamaModel", "llama3")
                        settings_ref["ttsEngine"] = settings.get("ttsEngine", "kokoro")
                        settings_ref["voiceName"] = settings.get("voiceName", "af_bella")
                except Exception as e:
                    print(f"Error parsing datachannel message: {e}")

        @pc.on("connectionstatechange")
        async def on_connectionstatechange():
            if pc.connectionState == "failed" or pc.connectionState == "closed":
                self.pcs.discard(pc)

        @pc.on("track")
        def on_track(track):
            if track.kind == "audio":
                # Background task to process incoming audio stream
                asyncio.ensure_future(
                    self._process_audio_stream(track, out_track, server_logic, data_channel_ref, settings_ref, history)
                )

        await pc.setRemoteDescription(offer)
        answer = await pc.createAnswer()
        await pc.setLocalDescription(answer)

        return {
            "sdp": pc.localDescription.sdp,
            "type": pc.localDescription.type
        }

    async def _process_audio_stream(self, track, out_track, server_logic, dc_ref, settings_ref, history):
        silence_frames = 0
        speaking = False
        # VAD thresholds
        ENERGY_THRESHOLD = 500
        SILENCE_DURATION = 35  # Frames of silence required to trigger transcription (approx 700ms at 20ms/frame)

        while True:
            try:
                frame = await track.recv()
                # Ensure audio format is converted to what the transcriber expects (16kHz 16-bit mono)
                frame = frame.reformat(format='s16', layout='mono', rate=16000)
                audio_array = frame.to_ndarray()
                
                # Calculate energy (RMS)
                rms = np.sqrt(np.mean(audio_array.astype(np.float32)**2))

                if rms > ENERGY_THRESHOLD:
                    speaking = True
                    silence_frames = 0
                    server_logic.audio_buffer.extend(audio_array.tobytes())
                else:
                    if speaking:
                        silence_frames += 1
                        server_logic.audio_buffer.extend(audio_array.tobytes())

                        # If they stopped speaking for long enough, process it!
                        if silence_frames > SILENCE_DURATION:
                            speaking = False
                            silence_frames = 0
                            
                            # Transcribe
                            transcription = await server_logic.transcribe()
                            server_logic.clear_buffer()
                            
                            if transcription and len(transcription.strip()) > 2 and "error transcribing" not in transcription.lower():
                                # Send transcription to client
                                if dc_ref["channel"]:
                                    dc_ref["channel"].send(json.dumps({
                                        "type": "user_transcription",
                                        "text": transcription
                                    }))

                                # Get LLM Response
                                history.append({"role": "user", "content": transcription})
                                if len(history) > 10:
                                    history.pop(0)

                                response_text = await server_logic.get_llm_response(
                                    transcription, 
                                    history, 
                                    settings_ref["modelId"], 
                                    settings_ref["customOllamaModel"]
                                )
                                
                                history.append({"role": "assistant", "content": response_text})

                                # Send AI response text to client
                                if dc_ref["channel"]:
                                    dc_ref["channel"].send(json.dumps({
                                        "type": "companion_response",
                                        "text": response_text
                                    }))

                                # Synthesize Audio and enqueue to output track
                                audio_bytes = await server_logic.synthesize(
                                    response_text, 
                                    settings_ref["voiceName"], 
                                    settings_ref["ttsEngine"]
                                )

                                # The output track consumes 960 bytes at a time (20ms at 24000Hz 16-bit mono).
                                # We slice it up and put it in the queue.
                                chunk_size = 960
                                for i in range(0, len(audio_bytes), chunk_size):
                                    chunk = audio_bytes[i:i+chunk_size]
                                    if len(chunk) < chunk_size:
                                        chunk += b'\x00' * (chunk_size - len(chunk))
                                    await out_track.add_audio_chunk(chunk)

            except Exception as e:
                # Track closed or connection dropped
                break
