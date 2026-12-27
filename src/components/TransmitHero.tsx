interface TransmitHeroProps {
  isPlaying: boolean;
  isSignalOn: boolean;
  canTransmit: boolean;
  loop: boolean;
  wpm: number;
  lightEnabled: boolean;
  screenEnabled: boolean;
  soundEnabled: boolean;
  vibrateEnabled: boolean;
  onToggleTransmit: () => void;
  onToggleLoop: () => void;
  onToggleLight: () => void;
  onToggleScreen: () => void;
  onToggleSound: () => void;
  onToggleVibrate: () => void;
}

export function TransmitHero({
  isPlaying,
  isSignalOn,
  canTransmit,
  loop,
  wpm,
  lightEnabled,
  screenEnabled,
  soundEnabled,
  vibrateEnabled,
  onToggleTransmit,
  onToggleLoop,
  onToggleLight,
  onToggleScreen,
  onToggleSound,
  onToggleVibrate,
}: TransmitHeroProps) {
  const showLoopSafety = loop && wpm > 15;

  return (
    <section className="card hero-deck" aria-label="Transmission Controls">
      <div className="hero-btn-outer">
        <div
          className={`hero-ring${isPlaying ? ' transmitting' : ''}${isSignalOn ? ' lit' : ''}`}
          aria-hidden="true"
        />
        <button
          type="button"
          className={`hero-btn${isPlaying ? ' active' : ''}${isSignalOn ? ' lit' : ''}`}
          onClick={onToggleTransmit}
          aria-label={isPlaying ? 'Stop transmission' : 'Start Morse transmission'}
          aria-pressed={isPlaying}
        >
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            {isPlaying ? (
              <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" />
            ) : (
              <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" fill="currentColor" stroke="none" />
            )}
          </svg>
          <span className="hero-btn-label">{isPlaying ? 'Stop' : 'Transmit'}</span>
          <span className="hero-btn-sub">
            {isPlaying ? (isSignalOn ? 'SIGNAL ON' : 'GAP') : canTransmit ? `${wpm} WPM` : 'Tap for SOS'}
          </span>
        </button>
      </div>

      <div className="transport-row">
        <button
          type="button"
          className={`pill-btn${isPlaying ? ' danger' : ' primary'}`}
          onClick={onToggleTransmit}
        >
          {isPlaying ? 'Stop' : 'Play'}
        </button>

        <button
          type="button"
          className={`pill-btn${loop ? ' active' : ''}`}
          onClick={onToggleLoop}
          aria-pressed={loop}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m17 2 4 4-4 4" />
            <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
            <path d="m7 22-4-4 4-4" />
            <path d="M21 13v1a4 4 0 0 1-4 4H3" />
          </svg>
          Repeat
        </button>

        <button
          type="button"
          className={`pill-btn${lightEnabled ? ' active' : ''}`}
          onClick={onToggleLight}
          aria-pressed={lightEnabled}
          title="Camera flashlight / LED torch"
        >
          Light
        </button>

        <button
          type="button"
          className={`pill-btn${screenEnabled ? ' active' : ''}`}
          onClick={onToggleScreen}
          aria-pressed={screenEnabled}
          title="Display screen strobe"
        >
          Screen
        </button>

        <button
          type="button"
          className={`pill-btn${soundEnabled ? ' active' : ''}`}
          onClick={onToggleSound}
          aria-pressed={soundEnabled}
        >
          Sound
        </button>

        <button
          type="button"
          className={`pill-btn${vibrateEnabled ? ' active' : ''}`}
          onClick={onToggleVibrate}
          aria-pressed={vibrateEnabled}
        >
          Vibrate
        </button>
      </div>

      {showLoopSafety && (
        <div className="safety-note" role="status">
          Repeat is active above 15 WPM — avoid prolonged flashing near sensitive eyes or hot LEDs.
        </div>
      )}
    </section>
  );
}
