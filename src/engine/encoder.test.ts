import { describe, expect, it } from 'vitest';
import { encodeMorse, getUnitDurationMs } from './encoder';
import { decodeMorseSymbol } from './morseMap';

describe('Morse encoder & PARIS timing', () => {
  it('encodes "HELP" accurately', () => {
    const result = encodeMorse('HELP', 12);
    expect(result.morseString).toBe('.... . .-.. .--.');
    expect(result.unsupportedChars).toEqual([]);
  });

  it('uses exact PARIS timing units', () => {
    expect(getUnitDurationMs(12)).toBeCloseTo(100, 5);
    expect(getUnitDurationMs(20)).toBeCloseTo(60, 5);

    const sos = encodeMorse('SOS', 12);
    // S = . . . (1+1+1+1+1 = 5u)
    // char_gap = 3u
    // O = - - - (3+1+3+1+3 = 11u)
    // char_gap = 3u
    // S = 5u
    // Total = 27u = 2700ms at 12 WPM
    expect(sos.totalDurationMs).toBeCloseTo(2700, 5);
    expect(sos.morseString).toBe('... --- ...');
  });

  it('handles spaces as 7u word gaps', () => {
    const result = encodeMorse('E E', 12);
    expect(result.morseString).toBe('. / .');
    // dot (1u) + word_gap (7u) + dot (1u) = 9u = 900ms
    expect(result.totalDurationMs).toBeCloseTo(900, 5);
    expect(result.events.some((e) => e.type === 'word_gap' && e.durationMs === 700)).toBe(true);
  });

  it('tracks unsupported characters without crashing', () => {
    const result = encodeMorse('HI ~#', 12);
    expect(result.morseString).toBe('.... ..');
    expect(result.unsupportedChars).toEqual(['~', '#']);
  });

  it('decodes morse symbols back to characters', () => {
    expect(decodeMorseSymbol('.-')).toBe('A');
    expect(decodeMorseSymbol('...')).toBe('S');
    expect(decodeMorseSymbol('---')).toBe('O');
    expect(decodeMorseSymbol('.----')).toBe('1');
  });
});
