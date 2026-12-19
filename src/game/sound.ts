class SoundFX {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lastStepTime = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  public setMuted(m: boolean) {
    this.muted = m;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    endFreq?: number,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public footstep(sprinting = false) {
    const now = performance.now();
    const interval = sprinting ? 260 : 380;
    if (now - this.lastStepTime < interval) return;
    this.lastStepTime = now;
    const base = sprinting ? 115 : 92;
    this.playTone(base + Math.random() * 20, 0.055, 'triangle', sprinting ? 0.05 : 0.032, 48);
  }

  public jump() {
    this.playTone(190, 0.14, 'sine', 0.06, 380);
  }

  public land() {
    this.playTone(95, 0.09, 'triangle', 0.06, 45);
  }

  public pickup() {
    this.playTone(523, 0.11, 'sine', 0.08, 659, 0);
    this.playTone(784, 0.16, 'sine', 0.08, 987, 0.08);
  }

  public alarmStop() {
    this.playTone(880, 0.08, 'square', 0.04, 620, 0);
    this.playTone(520, 0.18, 'triangle', 0.06, 260, 0.09);
  }

  public doorOpen() {
    this.playTone(180, 0.22, 'sawtooth', 0.03, 120, 0);
    this.playTone(320, 0.09, 'triangle', 0.04, 240, 0.14);
  }

  public kettleBoil() {
    for (let i = 0; i < 4; i++) {
      this.playTone(420 + i * 70, 0.09, 'sine', 0.035, 580 + i * 60, i * 0.06);
    }
  }

  public waterFill() {
    this.playTone(340, 0.18, 'sine', 0.05, 520, 0);
    this.playTone(480, 0.2, 'sine', 0.045, 760, 0.12);
  }

  public blip() {
    this.playTone(440 + Math.random() * 80, 0.05, 'triangle', 0.04, 520);
  }

  public guitarStrum() {
    const notes = [196, 246.94, 293.66, 392, 493.88];
    notes.forEach((n, i) => {
      this.playTone(n, 0.55, 'triangle', 0.05, n * 0.995, i * 0.045);
    });
  }

  public coin() {
    this.playTone(988, 0.1, 'sine', 0.07, 1319, 0);
    this.playTone(1319, 0.22, 'sine', 0.06, 1568, 0.07);
  }

  public success() {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, i) => {
      this.playTone(freq, 0.38, 'triangle', 0.07, freq, i * 0.07);
    });
  }

  public error() {
    this.playTone(210, 0.18, 'sawtooth', 0.05, 160, 0);
    this.playTone(165, 0.25, 'sawtooth', 0.05, 120, 0.12);
  }

  public alarmBeep() {
    this.playTone(920, 0.07, 'square', 0.018, 920, 0);
    this.playTone(920, 0.07, 'square', 0.018, 920, 0.11);
  }
}

export const soundFX = new SoundFX();
