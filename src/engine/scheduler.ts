import { AudioSynth } from './audioSynth';
import type { EncodedMorse, MorseTimelineEvent } from './encoder';

export interface SchedulerCallbacks {
  onEventStart: (event: MorseTimelineEvent) => void;
  onSignalOn: (event: MorseTimelineEvent) => void;
  onSignalOff: () => void;
  onProgress: (elapsedMs: number, totalMs: number, loopCount: number) => void;
  onComplete: () => void;
}

export interface SchedulerOptions {
  loop: boolean;
  soundEnabled: boolean;
  volume: number;      // 0..1
  pitchHz: number;     // 300..1000
}

const LOOKAHEAD_SEC = 0.1;
const TIMER_INTERVAL_MS = 20;

/**
 * Web Audio lookahead clock scheduler.
 * Schedules audio directly on AudioContext.currentTime while dispatching
 * synchronized light, haptic, and UI events using requestAnimationFrame.
 */
export class MorseScheduler {
  private audio: AudioSynth;
  private callbacks: SchedulerCallbacks;
  private options: SchedulerOptions;

  private running = false;
  private encoded: EncodedMorse | null = null;
  private startCtxTime = 0;
  private startPerfTime = 0;
  private useAudioClock = false;

  private nextAudioEventIdx = 0;
  private nextVisualEventIdx = 0;
  private loopCount = 0;
  private lastSignalOn = false;

  private audioTimerId: number | null = null;
  private rafId: number | null = null;

  constructor(audio: AudioSynth, callbacks: SchedulerCallbacks, options: SchedulerOptions) {
    this.audio = audio;
    this.callbacks = callbacks;
    this.options = { ...options };
  }

  public updateOptions(partial: Partial<SchedulerOptions>): void {
    this.options = { ...this.options, ...partial };
  }

  /**
   * Seamlessly switches the active encoded timeline (e.g. when the Speed slider
   * changes mid-transmission) while preserving playback position and audio/visual sync.
   */
  public updateEncoded(newEncoded: EncodedMorse): void {
    if (!this.running || !this.encoded) return;
    if (newEncoded.events.length === 0 || newEncoded.totalDurationMs <= 0) return;

    const oldEncoded = this.encoded;
    const nowSec = this.getCurrentTimeSec();
    const oldTotalSec = oldEncoded.totalDurationMs / 1000;
    const oldLoopGapSec = (oldEncoded.unitMs * 7) / 1000;
    const oldBaseStart = this.getLoopBaseStartSec(this.loopCount, oldTotalSec, oldLoopGapSec);
    const oldElapsedSec = nowSec - oldBaseStart;

    const newTotalSec = newEncoded.totalDurationMs / 1000;
    const newLoopGapSec = (newEncoded.unitMs * 7) / 1000;

    // Preserve proportional position within the message or within the trailing loop gap
    let newElapsedSec = 0;
    let nextIdx = 0;
    if (oldElapsedSec >= oldTotalSec) {
      const gapRatio =
        oldLoopGapSec > 0 ? Math.min(1, (oldElapsedSec - oldTotalSec) / oldLoopGapSec) : 0;
      newElapsedSec = newTotalSec + gapRatio * newLoopGapSec;
      nextIdx = newEncoded.events.length;
    } else if (oldElapsedSec > 0) {
      const ratio = oldTotalSec > 0 ? Math.min(1, oldElapsedSec / oldTotalSec) : 0;
      newElapsedSec = ratio * newTotalSec;
      const newElapsedMs = newElapsedSec * 1000;
      // Start scheduling at the next event that has not already passed
      nextIdx = newEncoded.events.findIndex((ev) => ev.startMs >= newElapsedMs);
      if (nextIdx === -1) nextIdx = newEncoded.events.length;
    }

    // Cancel future tones scheduled at the old speed so they don't overlap
    this.audio.stopAll();
    if (this.lastSignalOn) {
      this.lastSignalOn = false;
      this.callbacks.onSignalOff();
    }

    this.encoded = newEncoded;
    const newStartSec = nowSec - this.loopCount * (newTotalSec + newLoopGapSec) - newElapsedSec;
    if (this.useAudioClock) {
      this.startCtxTime = newStartSec;
      this.startPerfTime =
        performance.now() -
        (this.loopCount * (newTotalSec + newLoopGapSec) + newElapsedSec) * 1000;
    } else {
      this.startPerfTime = newStartSec * 1000;
    }

    this.audioLoopOffset = this.loopCount;
    this.nextAudioEventIdx = nextIdx;
    this.nextVisualEventIdx = nextIdx;

    this.pumpAudioLookahead();
  }

  public get isRunning(): boolean {
    return this.running;
  }

  public start(encoded: EncodedMorse): void {
    this.stop(false);
    if (encoded.events.length === 0 || encoded.totalDurationMs <= 0) {
      this.callbacks.onComplete();
      return;
    }

    this.encoded = encoded;
    this.running = true;
    this.nextAudioEventIdx = 0;
    this.nextVisualEventIdx = 0;
    this.loopCount = 0;
    this.audioLoopOffset = 0;
    this.lastSignalOn = false;

    const ctx = this.audio.ensureContext();
    this.useAudioClock = Boolean(ctx && ctx.state === 'running');

    // Small initial lead-in so first event audio & light stay crisp
    const leadInSec = 0.02;
    this.startCtxTime = ctx ? ctx.currentTime + leadInSec : 0;
    this.startPerfTime = performance.now() + leadInSec * 1000;

    this.pumpAudioLookahead();
    this.audioTimerId = window.setInterval(() => this.pumpAudioLookahead(), TIMER_INTERVAL_MS);
    this.rafId = window.requestAnimationFrame(() => this.tickVisual());
  }

  public stop(emitComplete = false): void {
    const wasRunning = this.running;
    this.running = false;

    if (this.audioTimerId !== null) {
      window.clearInterval(this.audioTimerId);
      this.audioTimerId = null;
    }
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    this.audio.stopAll();
    if (this.lastSignalOn || wasRunning) {
      this.lastSignalOn = false;
      this.callbacks.onSignalOff();
    }

    if (emitComplete && wasRunning) {
      this.callbacks.onComplete();
    }
  }

  private getCurrentTimeSec(): number {
    if (this.useAudioClock) {
      const ctx = this.audio.ensureContext();
      if (ctx && ctx.state === 'running') {
        return ctx.currentTime;
      }
      this.useAudioClock = false;
    }
    return performance.now() / 1000;
  }

  private getStartTimeSec(): number {
    return this.useAudioClock ? this.startCtxTime : this.startPerfTime / 1000;
  }

  private pumpAudioLookahead(): void {
    if (!this.running || !this.encoded) return;
    if (!this.useAudioClock) {
      const ctx = this.audio.ensureContext();
      if (ctx && ctx.state === 'running') {
        // Sync audio clock seamlessly if context just resumed
        const elapsedSec = Math.max(0, performance.now() / 1000 - this.startPerfTime / 1000);
        this.startCtxTime = ctx.currentTime - elapsedSec;
        this.useAudioClock = true;
      } else {
        return;
      }
    }

    const nowSec = this.getCurrentTimeSec();
    const horizonSec = nowSec + LOOKAHEAD_SEC;
    const totalSec = this.encoded.totalDurationMs / 1000;
    const loopGapSec = this.encoded.unitMs * 7 / 1000;
    const events = this.encoded.events;

    while (this.running) {
      if (this.nextAudioEventIdx >= events.length) {
        if (!this.options.loop) break;
        // Schedule next loop after word gap.
        // Only reset nextAudioEventIdx once the next loop enters the lookahead
        // horizon; otherwise the next tick re-schedules the tail event on top
        // of itself, making the last code sound extra loud.
        const nextLoopStart = this.getLoopBaseStartSec(this.audioLoopOffset + 1, totalSec, loopGapSec);
        if (nextLoopStart > horizonSec) break;
        this.audioLoopOffset++;
        this.nextAudioEventIdx = 0;
        continue;
      }

      const ev = events[this.nextAudioEventIdx];
      const baseStart = this.getLoopBaseStartSec(this.audioLoopOffset, totalSec, loopGapSec);
      const evStartSec = baseStart + ev.startMs / 1000;

      if (evStartSec > horizonSec) break;

      if (ev.isOn && this.options.soundEnabled && this.options.volume > 0 && evStartSec >= nowSec - 0.03) {
        this.audio.scheduleTone(
          Math.max(evStartSec, nowSec),
          ev.durationMs / 1000,
          this.options.pitchHz,
          this.options.volume,
        );
      }

      this.nextAudioEventIdx++;
    }
  }

  private audioLoopOffset = 0;

  private getLoopBaseStartSec(loopIndex: number, totalSec: number, loopGapSec: number): number {
    return this.getStartTimeSec() + loopIndex * (totalSec + loopGapSec);
  }

  private tickVisual(): void {
    if (!this.running || !this.encoded) return;

    const nowSec = this.getCurrentTimeSec();
    const totalMs = this.encoded.totalDurationMs;
    const totalSec = totalMs / 1000;
    const loopGapSec = this.encoded.unitMs * 7 / 1000;
    const events = this.encoded.events;

    const baseStart = this.getLoopBaseStartSec(this.loopCount, totalSec, loopGapSec);
    const elapsedInLoopMs = (nowSec - baseStart) * 1000;

    if (elapsedInLoopMs >= 0) {
      while (this.nextVisualEventIdx < events.length) {
        const ev = events[this.nextVisualEventIdx];
        if (elapsedInLoopMs < ev.startMs) break;

        this.callbacks.onEventStart(ev);
        if (ev.isOn) {
          this.lastSignalOn = true;
          this.callbacks.onSignalOn(ev);
        } else if (this.lastSignalOn) {
          this.lastSignalOn = false;
          this.callbacks.onSignalOff();
        }
        this.nextVisualEventIdx++;
      }

      this.callbacks.onProgress(Math.min(elapsedInLoopMs, totalMs), totalMs, this.loopCount);
    }

    if (elapsedInLoopMs >= totalMs) {
      if (this.lastSignalOn) {
        this.lastSignalOn = false;
        this.callbacks.onSignalOff();
      }

      if (this.options.loop) {
        if (elapsedInLoopMs >= totalMs + loopGapSec * 1000) {
          this.loopCount++;
          this.nextVisualEventIdx = 0;
        }
      } else {
        this.stop(true);
        return;
      }
    }

    this.rafId = window.requestAnimationFrame(() => this.tickVisual());
  }
}
