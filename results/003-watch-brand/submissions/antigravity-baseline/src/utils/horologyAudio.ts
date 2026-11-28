/**
 * Pure Web Audio API horological acoustic synthesizer for Maison Valencour.
 * Initializes AudioContext lazily upon user gesture only.
 */

class HorologyAudioEngine {
  private ctx: AudioContext | null = null;
  private tickTimer: number | null = null;
  private tickIndex = 0;
  private currentHz = 3;
  private isTicking = false;
  private activeChimeTimeouts: number[] = [];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playEscapementBeat(isTick: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Short crisp metallic impulse (pallet-stone unlock + impulse)
    const bufferSize = Math.floor(ctx.sampleRate * 0.012);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.18));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(isTick ? 4200 : 3500, now);
    bandpass.Q.setValueAtTime(5.5, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.08, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.012);

    noise.connect(bandpass);
    bandpass.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);

    // 2. Subtle resonant brass wheel ring
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isTick ? 2850 : 2420, now);

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(0.025, now);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.014);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.016);
  }

  public startEscapementTick(hz: number) {
    this.currentHz = hz;
    this.stopEscapementTick();
    this.isTicking = true;
    const intervalMs = Math.max(80, Math.round(1000 / (hz * 2)));

    const step = () => {
      if (!this.isTicking) return;
      this.playEscapementBeat(this.tickIndex % 2 === 0);
      this.tickIndex += 1;
      this.tickTimer = window.setTimeout(step, intervalMs);
    };
    step();
  }

  public setEscapementHz(hz: number) {
    this.currentHz = hz;
    if (this.isTicking) {
      this.startEscapementTick(this.currentHz);
    }
  }

  public stopEscapementTick() {
    this.isTicking = false;
    if (this.tickTimer !== null) {
      window.clearTimeout(this.tickTimer);
      this.tickTimer = null;
    }
  }

  public playCrownWindingClick() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1600, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.025);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.Q.setValueAtTime(3, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  private strikeCathedralGong(freq: number, duration = 1.15, gainPeak = 0.14) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Fundamental + harmonic partials typical of hardened steel cathedral gongs
    const partials = [
      { mult: 1, amp: gainPeak },
      { mult: 2.02, amp: gainPeak * 0.42 },
      { mult: 3.14, amp: gainPeak * 0.22 },
      { mult: 4.95, amp: gainPeak * 0.09 },
    ];

    partials.forEach((p, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq * p.mult, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(p.amp, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration / (1 + idx * 0.45));

      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.05);
    });
  }

  public cancelMinuteRepeater() {
    this.activeChimeTimeouts.forEach((id) => window.clearTimeout(id));
    this.activeChimeTimeouts = [];
  }

  /**
   * Plays a genuine Swiss minute repeater chime sequence for the given Date.
   * Hours (low gong ~523Hz), Quarters (double high-low ~784Hz + 523Hz), Minutes (high gong ~784Hz).
   */
  public playMinuteRepeaterChime(
    date: Date,
    onEvent?: (status: { active: boolean; phase: 'hour' | 'quarter' | 'minute' | 'done'; text: string }) => void
  ): () => void {
    this.cancelMinuteRepeater();
    this.ensureContext();

    const hours12 = date.getHours() % 12 || 12;
    const totalMinutes = date.getMinutes();
    const quarters = Math.floor(totalMinutes / 15);
    const remMinutes = totalMinutes % 15;

    let offsetMs = 60;
    const LOW = 523.25; // C5 warm cathedral low gong
    const HIGH = 783.99; // G5 crystalline high gong

    for (let h = 1; h <= hours12; h++) {
      const t = offsetMs;
      const id = window.setTimeout(() => {
        this.strikeCathedralGong(LOW, 1.15, 0.14);
        onEvent?.({ active: true, phase: 'hour', text: `${hours12}h · ${quarters}q · ${remMinutes}m` });
      }, t);
      this.activeChimeTimeouts.push(id);
      offsetMs += 460;
    }

    if (quarters > 0) offsetMs += 180;

    for (let q = 1; q <= quarters; q++) {
      const t1 = offsetMs;
      const t2 = offsetMs + 210;
      this.activeChimeTimeouts.push(
        window.setTimeout(() => {
          this.strikeCathedralGong(HIGH, 0.85, 0.12);
          onEvent?.({ active: true, phase: 'quarter', text: `${hours12}h · ${quarters}q · ${remMinutes}m` });
        }, t1),
        window.setTimeout(() => {
          this.strikeCathedralGong(LOW, 1.0, 0.13);
        }, t2)
      );
      offsetMs += 660;
    }

    if (remMinutes > 0) offsetMs += 180;

    for (let m = 1; m <= remMinutes; m++) {
      const t = offsetMs;
      this.activeChimeTimeouts.push(
        window.setTimeout(() => {
          this.strikeCathedralGong(HIGH, 0.9, 0.12);
          onEvent?.({ active: true, phase: 'minute', text: `${hours12}h · ${quarters}q · ${remMinutes}m` });
        }, t)
      );
      offsetMs += 420;
    }

    this.activeChimeTimeouts.push(
      window.setTimeout(() => {
        onEvent?.({ active: false, phase: 'done', text: '' });
      }, offsetMs + 850)
    );

    return () => {
      this.cancelMinuteRepeater();
      onEvent?.({ active: false, phase: 'done', text: '' });
    };
  }
}

export const horologyAudio = new HorologyAudioEngine();
