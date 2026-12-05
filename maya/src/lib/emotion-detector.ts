export type EmotionState = 'neutral' | 'smiling' | 'surprised' | 'frowning' | 'unknown';

export class EmotionDetector {
  private videoElement: HTMLVideoElement | null = null;
  private isRunning: boolean = false;
  
  // In a full production deployment, this would initialize @mediapipe/tasks-vision
  // using a downloaded WASM task model for FaceLandmarker.
  
  async start(videoElement: HTMLVideoElement) {
    this.videoElement = videoElement;
    this.isRunning = true;
    console.log("EmotionDetector started on video stream.");
    // Initialization of MediaPipe FaceLandmarker goes here
  }

  stop() {
    this.isRunning = false;
    this.videoElement = null;
  }

  /**
   * Captures the current frame and infers the emotion.
   * Uses a basic heuristic over facial landmarks if MediaPipe is active.
   */
  async detectCurrentEmotion(): Promise<EmotionState> {
    if (!this.isRunning || !this.videoElement) return 'unknown';

    // Placeholder for actual MediaPipe inference result
    // To calculate: measure distance between mouth corners vs resting state
    // Measure distance between eyebrows and eyes for surprise, etc.
    
    // For now, return neutral as the safe default until the WASM blob is loaded
    return 'neutral';
  }
}

export const globalEmotionDetector = new EmotionDetector();
