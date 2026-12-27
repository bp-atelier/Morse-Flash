/**
 * Pure Web Audio API Morse tone synthesizer.
 * Uses a 5ms linear attack/release envelope on every dot/dash to eliminate click artifacts.
 */

const RAMP_SECONDS = 0.005;

export class AudioSynth {
  private ctx: AudioContext | null = null;
  private activeNodes: Set<AudioScheduledSourceNode> = new Set();
  private liveOsc: OscillatorNode | null = null;
  private liveGain: GainNode | null = null;

  public ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  public async unlock(): Promise<AudioContext | null> {
    const ctx = this.ensureContext();
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // Ignore resume rejection if triggered outside user gesture
      }
    }
    return ctx;
  }

  public get currentTime(): number {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  /**
   * Schedules a single enveloped tone at an exact AudioContext time.
   */
  public scheduleTone(
    startTimeSec: number,
    durationSec: number,
    frequencyHz: number,
    volume: number,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || volume <= 0 || durationSec <= 0) return;

    const peak = Math.max(0, Math.min(1, volume)) * 0.4;
    const ramp = Math.min(RAMP_SECONDS, durationSec * 0.35);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequencyHz, startTimeSec);

    gain.gain.value = 0;
    gain.gain.setValueAtTime(0, startTimeSec);
    gain.gain.linearRampToValueAtTime(peak, startTimeSec + ramp);
    gain.gain.setValueAtTime(peak, Math.max(startTimeSec + ramp, startTimeSec + durationSec - ramp));
    gain.gain.linearRampToValueAtTime(0, startTimeSec + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    this.activeNodes.add(osc);
    osc.onended = () => {
      this.activeNodes.delete(osc);
      osc.disconnect();
      gain.disconnect();
    };

    osc.start(startTimeSec);
    osc.stop(startTimeSec + durationSec + 0.01);
  }

  /** Starts a continuous tone for the manual Telegraph Pad. */
  public startLiveTone(frequencyHz: number, volume: number): void {
    const ctx = this.ensureContext();
    if (!ctx || volume <= 0) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    this.stopLiveTone();

    const now = ctx.currentTime;
    const peak = Math.max(0, Math.min(1, volume)) * 0.4;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequencyHz, now);

    gain.gain.value = 0;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(peak, now + RAMP_SECONDS);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);

    this.liveOsc = osc;
    this.liveGain = gain;
  }

  public stopLiveTone(): void {
    const ctx = this.ctx;
    const osc = this.liveOsc;
    const gain = this.liveGain;
    this.liveOsc = null;
    this.liveGain = null;

    if (!ctx || !osc || !gain) return;
    const now = ctx.currentTime;
    try {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(0, now + RAMP_SECONDS);
      osc.stop(now + RAMP_SECONDS + 0.01);
    } catch {
      // Oscillator may already be stopped
    }
  }

  public stopAll(): void {
    this.stopLiveTone();
    const ctx = this.ctx;
    for (const node of this.activeNodes) {
      try {
        node.stop(ctx ? ctx.currentTime : 0);
      } catch {
        // Ignore already-stopped nodes
      }
      node.disconnect();
    }
    this.activeNodes.clear();
  }
}
