const audioNodeMap = new WeakMap<
  HTMLAudioElement,
  {
    audioContext: AudioContext;
    source: MediaElementAudioSourceNode;
    destination: MediaStreamAudioDestinationNode;
    analyser: AnalyserNode;
  }
>();

export function getOrCreateAudioRouting(audioElement: HTMLAudioElement) {
  let cached = audioNodeMap.get(audioElement);
  if (!cached) {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    const audioContext: AudioContext = new AudioCtx();
    const source = audioContext.createMediaElementSource(audioElement);
    const destination = audioContext.createMediaStreamDestination();
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.38;

    source.connect(analyser);
    analyser.connect(destination);
    analyser.connect(audioContext.destination);

    cached = { audioContext, source, destination, analyser };
    audioNodeMap.set(audioElement, cached);
  }
  if (cached.audioContext.state === 'suspended') {
    cached.audioContext.resume().catch(() => {});
  }
  return cached;
}

export class VideoRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];

  constructor(private canvas: HTMLCanvasElement, private audioElement?: HTMLAudioElement) {}

  startRecording() {
    this.recordedChunks = [];

    // Capture canvas video stream at 30fps
    const canvasStream = this.canvas.captureStream(30);
    const audioTracks: MediaStreamTrack[] = [];

    // If we have an audio element playing the avatar's voice, mix it in safely via singleton routing
    if (this.audioElement) {
      try {
        const routing = getOrCreateAudioRouting(this.audioElement);
        audioTracks.push(...routing.destination.stream.getAudioTracks());
      } catch (e) {
        console.warn('Audio element routing fallback:', e);
      }
    }

    // Combine video and audio tracks
    const tracks = [...canvasStream.getVideoTracks(), ...audioTracks];
    const combinedStream = new MediaStream(tracks);

    // Fallback formats
    let mimeType = 'video/webm;codecs=vp9,opus';
    if (!MediaRecorder.isTypeSupported(mimeType)) {
      mimeType = 'video/webm;codecs=vp8,opus';
    }
    if (!MediaRecorder.isTypeSupported(mimeType)) {
      mimeType = 'video/webm';
    }

    this.mediaRecorder = new MediaRecorder(combinedStream, { mimeType });

    this.mediaRecorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        this.recordedChunks.push(event.data);
      }
    };

    this.mediaRecorder.start(200);
  }

  stopRecording(): Promise<Blob> {
    return new Promise((resolve) => {
      if (!this.mediaRecorder || this.mediaRecorder.state === 'inactive') {
        resolve(new Blob(this.recordedChunks, { type: 'video/webm' }));
        return;
      }

      this.mediaRecorder.onstop = () => {
        const blob = new Blob(this.recordedChunks, {
          type: this.mediaRecorder?.mimeType || 'video/webm',
        });
        resolve(blob);
      };

      this.mediaRecorder.stop();
    });
  }
}

/**
 * Concatenates multiple WAV data URIs (or audio blobs) into a single downloadable WAV Blob
 * with a brief 350ms pause between turns for natural conversation pacing.
 */
export async function mergeAudioDataUrisToWavBlob(audioDataUris: string[]): Promise<Blob> {
  const validUris = audioDataUris.filter(Boolean);
  if (validUris.length === 0) {
    return new Blob([], { type: 'audio/wav' });
  }
  if (validUris.length === 1) {
    const res = await fetch(validUris[0]);
    return await res.blob();
  }

  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  const ctx = new AudioCtx();
  const decodedBuffers: AudioBuffer[] = [];

  for (const uri of validUris) {
    try {
      const res = await fetch(uri);
      const arrayBuf = await res.arrayBuffer();
      const audioBuf = await ctx.decodeAudioData(arrayBuf);
      decodedBuffers.push(audioBuf);
    } catch (e) {
      console.warn('Skipping undecodable audio segment:', e);
    }
  }

  if (decodedBuffers.length === 0) {
    return new Blob([], { type: 'audio/wav' });
  }

  const sampleRate = decodedBuffers[0].sampleRate;
  const pauseSamples = Math.floor(sampleRate * 0.35);
  const totalLength =
    decodedBuffers.reduce((acc, b) => acc + b.length, 0) +
    pauseSamples * Math.max(0, decodedBuffers.length - 1);

  const outputBuffer = ctx.createBuffer(1, totalLength, sampleRate);
  const channelData = outputBuffer.getChannelData(0);

  let offset = 0;
  for (let i = 0; i < decodedBuffers.length; i++) {
    const buf = decodedBuffers[i];
    channelData.set(buf.getChannelData(0), offset);
    offset += buf.length + pauseSamples;
  }

  return encodeAudioBufferToWavBlob(outputBuffer);
}

function encodeAudioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numOfChan = buffer.numberOfChannels;
  const length = buffer.length * numOfChan * 2 + 44;
  const out = new ArrayBuffer(length);
  const view = new DataView(out);
  const sampleRate = buffer.sampleRate;
  let pos = 0;

  const setUint16 = (data: number) => {
    view.setUint16(pos, data, true);
    pos += 2;
  };
  const setUint32 = (data: number) => {
    view.setUint32(pos, data, true);
    pos += 4;
  };

  // RIFF identifier
  setUint32(0x46464952);
  setUint32(length - 8);
  setUint32(0x45564157);
  // fmt chunk
  setUint32(0x20746d66);
  setUint32(16);
  setUint16(1);
  setUint16(numOfChan);
  setUint32(sampleRate);
  setUint32(sampleRate * 2 * numOfChan);
  setUint16(numOfChan * 2);
  setUint16(16);
  // data chunk
  setUint32(0x61746164);
  setUint32(length - pos - 4);

  const channel = buffer.getChannelData(0);
  for (let i = 0; i < channel.length; i++) {
    let sample = Math.max(-1, Math.min(1, channel[i]));
    sample = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
    view.setInt16(pos, sample, true);
    pos += 2;
  }

  return new Blob([out], { type: 'audio/wav' });
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
