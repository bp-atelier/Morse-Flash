import type { EncodedMorse } from '../engine/encoder';

interface MorseDisplayProps {
  encoded: EncodedMorse;
  activeCharIndex: number;
  activeSymbolIndex: number;
  isPlaying: boolean;
  progressPct: number;
  elapsedMs: number;
  masked: boolean;
}

function formatSeconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

export function MorseDisplay({
  encoded,
  activeCharIndex,
  activeSymbolIndex,
  isPlaying,
  progressPct,
  elapsedMs,
  masked,
}: MorseDisplayProps) {
  const hasContent = encoded.chars.length > 0;

  return (
    <div className="morse-display" aria-label="Morse code preview">
      <div className="morse-stream">
        {!hasContent && (
          <span className="morse-empty">
            Type a message above or tap Transmit to preview SOS.
          </span>
        )}

        {hasContent &&
          encoded.chars.map((item) => {
            if (item.isSpace) {
              return (
                <span key={item.charIndex} className="morse-word-sep" aria-hidden="true">
                  /
                </span>
              );
            }

            if (!item.supported) {
              return (
                <span
                  key={item.charIndex}
                  className="morse-char-group unsupported"
                  title={`Unsupported character: ${item.char}`}
                >
                  <span className="morse-char-label">{masked ? '•' : item.char}</span>
                  <span className="morse-symbols-row" />
                </span>
              );
            }

            const isCharActive = isPlaying && activeCharIndex === item.charIndex;

            return (
              <span
                key={item.charIndex}
                className={`morse-char-group${isCharActive ? ' active' : ''}`}
              >
                <span className="morse-char-label">{masked ? '•' : item.char.toUpperCase()}</span>
                <span className="morse-symbols-row">
                  {item.morse.split('').map((sym, offset) => {
                    const globalIdx = item.symbolStart + offset;
                    const isSymActive = isPlaying && activeSymbolIndex === globalIdx;
                    return (
                      <span
                        key={offset}
                        className={`${sym === '.' ? 'morse-sym-dot' : 'morse-sym-dash'}${
                          isSymActive ? ' active' : ''
                        }`}
                      />
                    );
                  })}
                </span>
              </span>
            );
          })}
      </div>

      <div className="progress-track" aria-hidden="true">
        <div
          className="progress-fill"
          style={{ width: `${Math.max(0, Math.min(100, progressPct))}%` }}
        />
      </div>

      <div className="morse-footer">
        <span>
          {encoded.wpm} WPM · {Math.round(encoded.unitMs)}ms dot
        </span>
        <span>
          {isPlaying ? `${formatSeconds(elapsedMs)} / ` : ''}
          {formatSeconds(encoded.totalDurationMs)}
        </span>
      </div>
    </div>
  );
}
