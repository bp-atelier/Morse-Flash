import { useCallback, useEffect, useRef, useState } from 'react';
import { decodeMorseSymbol } from '../engine/morseMap';
import { getUnitDurationMs } from '../engine/encoder';

interface TelegraphPadProps {
  wpm: number;
  onKeyDown: () => void;
  onKeyUp: (durationMs: number) => void;
  onSendDecodedToTransmitter: (text: string) => void;
}

export function TelegraphPad({
  wpm,
  onKeyDown,
  onKeyUp,
  onSendDecodedToTransmitter,
}: TelegraphPadProps) {
  const [pressed, setPressed] = useState(false);
  const [buffer, setBuffer] = useState('');
  const [decoded, setDecoded] = useState('');

  const pressStartRef = useRef<number | null>(null);
  const charTimerRef = useRef<number | null>(null);
  const wordTimerRef = useRef<number | null>(null);
  const bufferRef = useRef('');

  const unitMs = getUnitDurationMs(wpm);
  const dashThresholdMs = unitMs * 2;
  const charGapMs = Math.max(260, unitMs * 3.5);
  const wordGapMs = Math.max(650, unitMs * 7.5);

  const clearTimers = useCallback(() => {
    if (charTimerRef.current !== null) {
      window.clearTimeout(charTimerRef.current);
      charTimerRef.current = null;
    }
    if (wordTimerRef.current !== null) {
      window.clearTimeout(wordTimerRef.current);
      wordTimerRef.current = null;
    }
  }, []);

  const commitBuffer = useCallback(() => {
    const pat = bufferRef.current;
    if (!pat) return;
    const ch = decodeMorseSymbol(pat);
    bufferRef.current = '';
    setBuffer('');
    setDecoded((prev) => prev + ch);
  }, []);

  const handlePressStart = useCallback(() => {
    if (pressStartRef.current !== null) return;
    clearTimers();
    pressStartRef.current = performance.now();
    setPressed(true);
    onKeyDown();
  }, [clearTimers, onKeyDown]);

  const handlePressEnd = useCallback(() => {
    if (pressStartRef.current === null) return;
    const dur = performance.now() - pressStartRef.current;
    pressStartRef.current = null;
    setPressed(false);
    onKeyUp(dur);

    const symbol = dur >= dashThresholdMs ? '-' : '.';
    const next = bufferRef.current + symbol;
    bufferRef.current = next;
    setBuffer(next);

    clearTimers();
    charTimerRef.current = window.setTimeout(() => {
      commitBuffer();
      wordTimerRef.current = window.setTimeout(() => {
        setDecoded((prev) => (prev && !prev.endsWith(' ') ? `${prev} ` : prev));
      }, wordGapMs - charGapMs);
    }, charGapMs);
  }, [charGapMs, clearTimers, commitBuffer, dashThresholdMs, onKeyUp, wordGapMs]);

  useEffect(() => {
    return () => {
      clearTimers();
      if (pressStartRef.current !== null) {
        onKeyUp(0);
      }
    };
  }, [clearTimers, onKeyUp]);

  const handleClear = () => {
    clearTimers();
    bufferRef.current = '';
    setBuffer('');
    setDecoded('');
  };

  return (
    <section className="card telegraph-pad-wrap" aria-label="Manual Telegraph Key">
      <div className="decoded-box">
        <div className="decoded-text">
          {decoded || <span style={{ color: 'var(--text-muted)', fontSize: '0.88rem', fontWeight: 500 }}>Hold the key below to tap Morse…</span>}
        </div>
        <div className="decoded-buffer" aria-live="polite">
          {buffer ? `Current: ${buffer}` : `Dot < ${Math.round(dashThresholdMs)}ms · Dash ≥ ${Math.round(dashThresholdMs)}ms`}
        </div>
      </div>

      <button
        type="button"
        className={`telegraph-key-btn${pressed ? ' pressed' : ''}`}
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          handlePressStart();
        }}
        onPointerUp={handlePressEnd}
        onPointerCancel={handlePressEnd}
        onKeyDown={(e) => {
          if (e.code === 'Space' || e.code === 'Enter') {
            e.preventDefault();
            handlePressStart();
          }
        }}
        onKeyUp={(e) => {
          if (e.code === 'Space' || e.code === 'Enter') {
            e.preventDefault();
            handlePressEnd();
          }
        }}
        aria-label="Telegraph key pad. Press and hold to transmit."
      >
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
          <circle cx="12" cy="12" r="6" fill={pressed ? 'currentColor' : 'none'} />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3" strokeLinecap="round" />
        </svg>
        <span>{pressed ? 'SIGNAL ON' : 'HOLD TO KEY'}</span>
      </button>

      <div className="transport-row">
        <button type="button" className="pill-btn" onClick={handleClear}>
          Clear
        </button>
        <button
          type="button"
          className="pill-btn primary"
          disabled={!decoded.trim()}
          onClick={() => onSendDecodedToTransmitter(decoded.trim())}
        >
          Use in Transmitter
        </button>
      </div>
    </section>
  );
}
