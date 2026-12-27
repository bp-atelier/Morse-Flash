import { MORSE_MAP } from './morseMap';

export type MorseEventType = 'dot' | 'dash' | 'intra_gap' | 'char_gap' | 'word_gap';

export interface MorseTimelineEvent {
  id: number;
  charIndex: number;   // Index in original input string (for karaoke highlight)
  symbolIndex: number; // Index in rendered Morse string
  type: MorseEventType;
  isOn: boolean;       // true for dot/dash, false for gaps
  startMs: number;
  durationMs: number;
}

export interface EncodedSymbol {
  char: string;
  charIndex: number;
  morse: string;
  supported: boolean;
  isSpace: boolean;
  symbolStart: number; // Start index in morseString
  symbolEnd: number;   // Exclusive end index in morseString
}

export interface EncodedMorse {
  input: string;
  morseString: string; // e.g. ".... . .-.. .--." with " / " between words
  unitMs: number;
  wpm: number;
  totalDurationMs: number;
  events: MorseTimelineEvent[];
  chars: EncodedSymbol[];
  unsupportedChars: string[];
}

export const MIN_WPM = 5;
export const MAX_WPM = 30;
export const DEFAULT_WPM = 12;

export function clampWpm(wpm: number): number {
  if (!Number.isFinite(wpm)) return DEFAULT_WPM;
  return Math.max(MIN_WPM, Math.min(MAX_WPM, Math.round(wpm)));
}

/** Standard PARIS timing: 1 dot unit = 1200 / WPM ms. */
export function getUnitDurationMs(wpm: number): number {
  return 1200 / clampWpm(wpm);
}

/**
 * Encodes plain text into a rendered Morse string and a deterministic
 * PARIS-timed timeline of dots, dashes, and gaps.
 */
export function encodeMorse(input: string, wpm: number = DEFAULT_WPM): EncodedMorse {
  const safeWpm = clampWpm(wpm);
  const unitMs = getUnitDurationMs(safeWpm);
  const events: MorseTimelineEvent[] = [];
  const chars: EncodedSymbol[] = [];
  const unsupportedSet = new Set<string>();

  let morseParts: string[] = [];
  let morseCursor = 0;
  let timeMs = 0;
  let nextEventId = 0;

  let pendingWordGap = false;
  let hasEmittedChar = false;
  let pendingSpaceCharIndex = -1;

  for (let i = 0; i < input.length; i++) {
    const rawChar = input[i];

    // Collapse consecutive whitespace into a single word gap
    if (/\s/.test(rawChar)) {
      if (hasEmittedChar && !pendingWordGap) {
        pendingWordGap = true;
        pendingSpaceCharIndex = i;
      }
      chars.push({
        char: rawChar,
        charIndex: i,
        morse: '',
        supported: true,
        isSpace: true,
        symbolStart: morseCursor,
        symbolEnd: morseCursor,
      });
      continue;
    }

    const upper = rawChar.toUpperCase();
    const code = MORSE_MAP[upper];

    if (!code) {
      unsupportedSet.add(rawChar);
      chars.push({
        char: rawChar,
        charIndex: i,
        morse: '',
        supported: false,
        isSpace: false,
        symbolStart: morseCursor,
        symbolEnd: morseCursor,
      });
      continue;
    }

    // Emit gap before this character if we already emitted a previous one
    if (hasEmittedChar) {
      if (pendingWordGap) {
        const sep = ' / ';
        const gapDuration = unitMs * 7;
        events.push({
          id: nextEventId++,
          charIndex: pendingSpaceCharIndex,
          symbolIndex: morseCursor + 1,
          type: 'word_gap',
          isOn: false,
          startMs: timeMs,
          durationMs: gapDuration,
        });
        timeMs += gapDuration;
        morseParts.push(sep);
        morseCursor += sep.length;
        pendingWordGap = false;
      } else {
        const sep = ' ';
        const gapDuration = unitMs * 3;
        events.push({
          id: nextEventId++,
          charIndex: i,
          symbolIndex: morseCursor,
          type: 'char_gap',
          isOn: false,
          startMs: timeMs,
          durationMs: gapDuration,
        });
        timeMs += gapDuration;
        morseParts.push(sep);
        morseCursor += sep.length;
      }
    }

    const symbolStart = morseCursor;

    for (let s = 0; s < code.length; s++) {
      if (s > 0) {
        const intraDuration = unitMs;
        events.push({
          id: nextEventId++,
          charIndex: i,
          symbolIndex: morseCursor,
          type: 'intra_gap',
          isOn: false,
          startMs: timeMs,
          durationMs: intraDuration,
        });
        timeMs += intraDuration;
      }

      const isDot = code[s] === '.';
      const dur = isDot ? unitMs : unitMs * 3;
      events.push({
        id: nextEventId++,
        charIndex: i,
        symbolIndex: morseCursor,
        type: isDot ? 'dot' : 'dash',
        isOn: true,
        startMs: timeMs,
        durationMs: dur,
      });
      timeMs += dur;
      morseParts.push(code[s]);
      morseCursor += 1;
    }

    chars.push({
      char: rawChar,
      charIndex: i,
      morse: code,
      supported: true,
      isSpace: false,
      symbolStart,
      symbolEnd: morseCursor,
    });

    hasEmittedChar = true;
  }

  return {
    input,
    morseString: morseParts.join(''),
    unitMs,
    wpm: safeWpm,
    totalDurationMs: timeMs,
    events,
    chars,
    unsupportedChars: Array.from(unsupportedSet),
  };
}
