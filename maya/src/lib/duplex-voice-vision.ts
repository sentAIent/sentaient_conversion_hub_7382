/**
 * Real-Time Interruptible Full-Duplex Voice + Live Vision Engine
 * Supports continuous VAD barge-in detection, natural backchanneling,
 * and webcam/screen-share frame sampling for multimodal avatar turns.
 */

export type DuplexStatus = 'idle' | 'listening' | 'thinking' | 'speaking' | 'interrupted';

export interface DuplexConfig {
  bargeInThreshold?: number;
  bargeInHoldMs?: number;
  language?: string;
}

const BACKCHANNELS_BY_LANG: Record<string, string[]> = {
  en: ['Mm-hmm, go on.', 'Got it.', 'Interesting point.', 'Right, keep going.'],
  vi: ['Ừ, nói tiếp đi.', 'Hiểu rồi.', 'Hay đấy.', 'Đúng rồi, tiếp tục nhé.'],
  es: ['Ajá, sigue.', 'Entiendo.', 'Buen punto.', 'Claro, continúa.'],
  fr: ['Oui, continue.', 'Je vois.', 'Bon point.', 'Tout à fait.'],
  ja: ['うん、続けて。', 'なるほど。', 'いい視点ですね。'],
  ko: ['네, 계속하세요.', '그렇군요.', '좋은 생각이에요.'],
  zh: ['嗯，继续说。', '明白了。', '很有道理。'],
};

export function pickBackchannelPhrase(lang = 'en', seed = 0): string {
  const short = lang.split('-')[0].toLowerCase();
  const list = BACKCHANNELS_BY_LANG[short] || BACKCHANNELS_BY_LANG.en;
  return list[Math.abs(seed) % list.length];
}

/**
 * Evaluates live microphone RMS energy to detect user barge-in while avatar is speaking.
 */
export function evaluateBargeIn(params: {
  analyser: AnalyserNode | null;
  isAvatarSpeaking: boolean;
  threshold?: number;
}): { rms: number; shouldInterrupt: boolean } {
  const threshold = params.threshold ?? 0.085;
  if (!params.analyser) {
    return { rms: 0, shouldInterrupt: false };
  }
  const buf = new Uint8Array(params.analyser.fftSize);
  params.analyser.getByteTimeDomainData(buf);
  let sumSq = 0;
  for (let i = 0; i < buf.length; i++) {
    const norm = (buf[i] - 128) / 128;
    sumSq += norm * norm;
  }
  const rms = Math.sqrt(sumSq / buf.length);
  return {
    rms: Number(rms.toFixed(4)),
    shouldInterrupt: params.isAvatarSpeaking && rms >= threshold,
  };
}

/**
 * Captures a lightweight JPEG data URI from an active webcam or screen-share <video> element.
 */
export function captureLiveVisionFrame(
  videoEl: HTMLVideoElement | null,
  maxWidth = 640
): string | undefined {
  if (!videoEl || videoEl.readyState < 2 || videoEl.videoWidth === 0) return undefined;
  const scale = Math.min(1, maxWidth / videoEl.videoWidth);
  const w = Math.round(videoEl.videoWidth * scale);
  const h = Math.round(videoEl.videoHeight * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return undefined;
  ctx.drawImage(videoEl, 0, 0, w, h);
  return canvas.toDataURL('image/jpeg', 0.72);
}
