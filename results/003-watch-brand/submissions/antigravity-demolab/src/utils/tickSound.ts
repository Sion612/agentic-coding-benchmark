// Web Audio API synthesizer simulating a 28,800 vph (8 beats/sec) Swiss lever escapement

class MechanicalTickEngine {
  private ctx: AudioContext | null = null;
  private timerId: number | null = null;
  private running = false;
  private beatIndex = 0;

  public start(): void {
    if (this.running) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    this.running = true;
    this.beatIndex = 0;
    this.triggerBeat();
    this.timerId = window.setInterval(() => {
      this.triggerBeat();
    }, 125);
  }

  public stop(): void {
    this.running = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }

  private triggerBeat(): void {
    if (!this.ctx || !this.running) return;
    const now = this.ctx.currentTime;
    const isTick = this.beatIndex % 2 === 0;
    this.beatIndex += 1;

    // Short metallic impulse for pallet fork unlock + impulse
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isTick ? 3450 : 2950, now);
    osc.frequency.exponentialRampToValueAtTime(1100, now + 0.018);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isTick ? 3800 : 3200, now);
    filter.Q.setValueAtTime(3.2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(isTick ? 0.045 : 0.036, now + 0.0015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.025);
  }
}

export const tickEngine = new MechanicalTickEngine();
