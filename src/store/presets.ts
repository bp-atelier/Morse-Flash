import type { StoredPreset } from './storage';

export interface StarterPreset {
  id: string;
  label: string;
  message: string;
  wpm: number;
  tag?: 'emergency' | 'social';
}

export const STARTER_PRESETS: readonly StarterPreset[] = [
  { id: 'starter-sos', label: 'SOS', message: 'SOS', wpm: 12, tag: 'emergency' },
  { id: 'starter-help', label: 'HELP', message: 'HELP', wpm: 12, tag: 'emergency' },
  { id: 'starter-brb', label: 'BRB', message: 'BRB', wpm: 14, tag: 'social' },
  { id: 'starter-food', label: 'FOOD', message: 'FOOD', wpm: 12, tag: 'social' },
  { id: 'starter-come-here', label: 'COME HERE', message: 'COME HERE', wpm: 12, tag: 'social' },
  { id: 'starter-battery-low', label: 'BATTERY LOW', message: 'BATTERY LOW', wpm: 14, tag: 'emergency' },
  { id: 'starter-gg', label: 'GG', message: 'GG', wpm: 16, tag: 'social' },
];

export function createUserPreset(message: string, wpm: number, customLabel?: string): StoredPreset {
  const cleaned = message.trim().slice(0, 280);
  const label = (customLabel?.trim() || cleaned).slice(0, 28) || 'Preset';
  return {
    id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    label,
    message: cleaned,
    wpm,
    createdAt: Date.now(),
  };
}
