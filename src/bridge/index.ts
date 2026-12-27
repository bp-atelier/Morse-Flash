import type { HardwareBridge } from './types';
import { WebHardwareBridge } from './webBridge';

export type { HapticLevel, HardwareBridge, HardwareCapabilities, LightMode, StrobeColor } from './types';

let activeBridge: HardwareBridge | null = null;

/**
 * Factory returning the active platform HardwareBridge.
 * Currently returns WebHardwareBridge; Capacitor APK builds can swap in
 * a native CapacitorHardwareBridge here without touching React components.
 */
export function getHardwareBridge(): HardwareBridge {
  if (!activeBridge) {
    activeBridge = new WebHardwareBridge();
  }
  return activeBridge;
}
