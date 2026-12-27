export type LightMode = 'hardware_torch' | 'screen_strobe' | 'none';
export type HapticLevel = 'off' | 'crisp' | 'strong';
export type StrobeColor = 'white' | 'amber' | 'red';

export interface HardwareCapabilities {
  hasHardwareTorch: boolean;
  hasVibration: boolean;
  activeLightMode: LightMode;
}

export interface HardwareBridge {
  probeCapabilities(): Promise<HardwareCapabilities>;
  acquireTorch(): Promise<boolean>;
  setTorch(on: boolean): Promise<void>;
  releaseTorch(): Promise<void>;
  vibrate(durationMs: number, level: HapticLevel): void;
  stopVibration(): void;
}
