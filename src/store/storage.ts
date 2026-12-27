import type { HapticLevel, StrobeColor } from '../bridge/types';
import { clampWpm, DEFAULT_WPM } from '../engine/encoder';

export type ThemeId = 'light' | 'dark' | 'night';

export interface AppSettings {
  theme: ThemeId;
  wpm: number;
  volume: number; // 0..100
  pitchHz: number; // 300..1000
  hapticLevel: HapticLevel;
  strobeColor: StrobeColor;
  lightEnabled: boolean;
  screenEnabled: boolean;
  soundEnabled: boolean;
  vibrateEnabled: boolean;
  loop: boolean;
  hasSeenDemo: boolean;
}

export interface StoredPreset {
  id: string;
  label: string;
  message: string;
  wpm: number;
  createdAt: number;
}

const SETTINGS_KEY = 'morse-flash:settings:v1';
const PRESETS_KEY = 'morse-flash:presets:v1';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  wpm: DEFAULT_WPM,
  volume: 75,
  pitchHz: 650,
  hapticLevel: 'crisp',
  strobeColor: 'white',
  lightEnabled: true,
  screenEnabled: false,
  soundEnabled: true,
  vibrateEnabled: true,
  loop: false,
  hasSeenDemo: false,
};

function safeGet(key: string): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, value);
    }
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function loadSettings(): AppSettings {
  const raw = safeGet(SETTINGS_KEY);
  if (!raw) return { ...DEFAULT_SETTINGS };

  try {
    const p = JSON.parse(raw) as Partial<AppSettings>;
    const theme: ThemeId =
      p.theme === 'light' || p.theme === 'dark' || p.theme === 'night'
        ? p.theme
        : DEFAULT_SETTINGS.theme;
    const hapticLevel: HapticLevel =
      p.hapticLevel === 'off' || p.hapticLevel === 'crisp' || p.hapticLevel === 'strong'
        ? p.hapticLevel
        : DEFAULT_SETTINGS.hapticLevel;
    const strobeColor: StrobeColor =
      p.strobeColor === 'white' || p.strobeColor === 'amber' || p.strobeColor === 'red'
        ? p.strobeColor
        : DEFAULT_SETTINGS.strobeColor;

    return {
      theme,
      wpm: clampWpm(typeof p.wpm === 'number' ? p.wpm : DEFAULT_SETTINGS.wpm),
      volume:
        typeof p.volume === 'number' && Number.isFinite(p.volume)
          ? Math.max(0, Math.min(100, Math.round(p.volume)))
          : DEFAULT_SETTINGS.volume,
      pitchHz:
        typeof p.pitchHz === 'number' && Number.isFinite(p.pitchHz)
          ? Math.max(300, Math.min(1000, Math.round(p.pitchHz)))
          : DEFAULT_SETTINGS.pitchHz,
      hapticLevel,
      strobeColor,
      lightEnabled: typeof p.lightEnabled === 'boolean' ? p.lightEnabled : DEFAULT_SETTINGS.lightEnabled,
      screenEnabled:
        typeof p.screenEnabled === 'boolean' ? p.screenEnabled : DEFAULT_SETTINGS.screenEnabled,
      soundEnabled: typeof p.soundEnabled === 'boolean' ? p.soundEnabled : DEFAULT_SETTINGS.soundEnabled,
      vibrateEnabled:
        typeof p.vibrateEnabled === 'boolean' ? p.vibrateEnabled : DEFAULT_SETTINGS.vibrateEnabled,
      loop: typeof p.loop === 'boolean' ? p.loop : DEFAULT_SETTINGS.loop,
      hasSeenDemo: typeof p.hasSeenDemo === 'boolean' ? p.hasSeenDemo : DEFAULT_SETTINGS.hasSeenDemo,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AppSettings): void {
  safeSet(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadUserPresets(): StoredPreset[] {
  const raw = safeGet(PRESETS_KEY);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is StoredPreset =>
          Boolean(
            item &&
              typeof item.id === 'string' &&
              typeof item.label === 'string' &&
              typeof item.message === 'string' &&
              typeof item.wpm === 'number',
          ),
      )
      .slice(0, 50)
      .map((item) => ({
        id: item.id,
        label: item.label.slice(0, 40),
        message: item.message.slice(0, 280),
        wpm: clampWpm(item.wpm),
        createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
      }));
  } catch {
    return [];
  }
}

export function saveUserPresets(presets: StoredPreset[]): void {
  safeSet(PRESETS_KEY, JSON.stringify(presets.slice(0, 50)));
}
