import type { HapticLevel, HardwareBridge, HardwareCapabilities, LightMode } from './types';

interface TorchTrackCapabilities extends MediaTrackCapabilities {
  torch?: boolean;
}

interface TorchConstraintSet extends MediaTrackConstraintSet {
  torch?: boolean;
}

/**
 * Browser implementation of HardwareBridge.
 * Uses rear-camera torch constraint when supported, otherwise signals fallback
 * to full-screen strobe mode. Guarantees zero stuck-LED via visibility/pagehide hooks.
 */
export class WebHardwareBridge implements HardwareBridge {
  private stream: MediaStream | null = null;
  private track: MediaStreamTrack | null = null;
  private torchSupported = false;
  private torchOn = false;
  private activeLightMode: LightMode = 'screen_strobe';
  private lifecycleBound = false;

  constructor() {
    this.bindSafetyListeners();
  }

  private bindSafetyListeners(): void {
    if (this.lifecycleBound || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    this.lifecycleBound = true;

    const emergencyOff = () => {
      void this.setTorch(false);
      void this.releaseTorch();
      this.stopVibration();
    };

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        emergencyOff();
      }
    });
    window.addEventListener('pagehide', emergencyOff);
    window.addEventListener('beforeunload', emergencyOff);
  }

  public async probeCapabilities(): Promise<HardwareCapabilities> {
    const hasVibration =
      typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

    const hasMediaDevices =
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);

    const hasHardwareTorch = this.torchSupported || (hasMediaDevices && this.track !== null);

    return {
      hasHardwareTorch,
      hasVibration,
      activeLightMode: this.activeLightMode,
    };
  }

  public async acquireTorch(): Promise<boolean> {
    if (this.track && this.torchSupported && this.track.readyState === 'live') {
      this.activeLightMode = 'hardware_torch';
      return true;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      this.torchSupported = false;
      this.activeLightMode = 'screen_strobe';
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });

      const videoTrack = stream.getVideoTracks()[0];
      if (!videoTrack) {
        stream.getTracks().forEach((t) => t.stop());
        this.torchSupported = false;
        this.activeLightMode = 'screen_strobe';
        return false;
      }

      const caps = (typeof videoTrack.getCapabilities === 'function'
        ? videoTrack.getCapabilities()
        : {}) as TorchTrackCapabilities;

      if (caps.torch === false) {
        stream.getTracks().forEach((t) => t.stop());
        this.torchSupported = false;
        this.activeLightMode = 'none';
        return false;
      }

      // Some mobile browsers omit `torch` from getCapabilities() even when the
      // constraint works. Probe it directly before giving up.
      if (!caps.torch) {
        try {
          const probeOn: TorchConstraintSet = { torch: true };
          const probeOff: TorchConstraintSet = { torch: false };
          await videoTrack.applyConstraints({ advanced: [probeOn] });
          await videoTrack.applyConstraints({ advanced: [probeOff] });
        } catch {
          stream.getTracks().forEach((t) => t.stop());
          this.torchSupported = false;
          this.activeLightMode = 'none';
          return false;
        }
      }

      this.stream = stream;
      this.track = videoTrack;
      this.torchSupported = true;
      this.activeLightMode = 'hardware_torch';
      return true;
    } catch {
      this.torchSupported = false;
      this.activeLightMode = 'none';
      return false;
    }
  }

  public async setTorch(on: boolean): Promise<void> {
    if (!this.track || !this.torchSupported || this.track.readyState !== 'live') {
      this.torchOn = false;
      return;
    }
    if (this.torchOn === on) return;

    try {
      const constraint: TorchConstraintSet = { torch: on };
      await this.track.applyConstraints({ advanced: [constraint] });
      this.torchOn = on;
    } catch {
      this.torchOn = false;
      this.activeLightMode = 'screen_strobe';
    }
  }

  public async releaseTorch(): Promise<void> {
    const track = this.track;
    const stream = this.stream;
    this.track = null;
    this.stream = null;
    this.torchOn = false;

    if (track && track.readyState === 'live' && this.torchSupported) {
      try {
        const constraint: TorchConstraintSet = { torch: false };
        await track.applyConstraints({ advanced: [constraint] });
      } catch {
        // Track may already be stopping
      }
    }

    if (stream) {
      stream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // Ignore stop errors
        }
      });
    } else if (track) {
      try {
        track.stop();
      } catch {
        // Ignore stop errors
      }
    }
  }

  public vibrate(durationMs: number, level: HapticLevel): void {
    if (level === 'off') return;
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    if (durationMs <= 0) return;

    const mapped =
      level === 'crisp'
        ? Math.max(25, Math.round(durationMs * 0.85))
        : Math.max(40, Math.round(durationMs * 1.15));

    try {
      navigator.vibrate(mapped);
    } catch {
      // Ignore vibration failures
    }
  }

  public stopVibration(): void {
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    try {
      navigator.vibrate(0);
    } catch {
      // Ignore vibration failures
    }
  }
}
