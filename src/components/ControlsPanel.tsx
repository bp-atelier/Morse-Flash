import { useState } from 'react';
import type { HapticLevel, LightMode, StrobeColor } from '../bridge/types';
import { MAX_WPM, MIN_WPM } from '../engine/encoder';

interface ControlsPanelProps {
  wpm: number;
  volume: number;
  pitchHz: number;
  hapticLevel: HapticLevel;
  hasVibration: boolean;
  strobeColor: StrobeColor;
  screenEnabled: boolean;
  lightMode: LightMode;
  onChangeWpm: (wpm: number) => void;
  onChangeVolume: (vol: number) => void;
  onChangePitch: (hz: number) => void;
  onChangeHapticLevel: (level: HapticLevel) => void;
  onChangeStrobeColor: (color: StrobeColor) => void;
}

function getSpeedLabel(wpm: number): string {
  if (wpm <= 9) return 'Slow';
  if (wpm <= 16) return 'Normal';
  return 'Fast';
}

export function ControlsPanel({
  wpm,
  volume,
  pitchHz,
  hapticLevel,
  hasVibration,
  strobeColor,
  screenEnabled,
  lightMode,
  onChangeWpm,
  onChangeVolume,
  onChangePitch,
  onChangeHapticLevel,
  onChangeStrobeColor,
}: ControlsPanelProps) {
  const [open, setOpen] = useState(true);

  return (
    <section className="card" aria-label="Signal Settings">
      <button
        type="button"
        className="accordion-trigger"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
      >
        <span>
          Signal Controls
          {!open && (
            <span className="accordion-summary">
              {wpm} WPM · {volume}% · {pitchHz} Hz
            </span>
          )}
        </span>
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{
            transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.16s ease',
          }}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div className="controls-grid">
          <div className="control-row">
            <div className="control-header">
              <label htmlFor="ctrl-wpm">Speed</label>
              <span className="control-value">
                {wpm} WPM · {getSpeedLabel(wpm)}
              </span>
            </div>
            <input
              id="ctrl-wpm"
              type="range"
              min={MIN_WPM}
              max={MAX_WPM}
              step={1}
              value={wpm}
              onChange={(e) => onChangeWpm(Number(e.target.value))}
            />
          </div>

          <div className="control-row">
            <div className="control-header">
              <label htmlFor="ctrl-vol">Volume</label>
              <span className="control-value">{volume}%</span>
            </div>
            <input
              id="ctrl-vol"
              type="range"
              min={0}
              max={100}
              step={1}
              value={volume}
              onChange={(e) => onChangeVolume(Number(e.target.value))}
            />
          </div>

          <div className="control-row">
            <div className="control-header">
              <label htmlFor="ctrl-pitch">Pitch</label>
              <span className="control-value">{pitchHz} Hz</span>
            </div>
            <input
              id="ctrl-pitch"
              type="range"
              min={300}
              max={1000}
              step={10}
              value={pitchHz}
              onChange={(e) => onChangePitch(Number(e.target.value))}
            />
          </div>

          <div className="control-row">
            <div className="control-header">
              <span>Vibration</span>
              <span className="control-value" style={{ textTransform: 'capitalize' }}>
                {hapticLevel}
              </span>
            </div>
            <div className="segmented" role="group" aria-label="Vibration intensity">
              {(['off', 'crisp', 'strong'] as HapticLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  className={`segmented-btn${hapticLevel === lvl ? ' active' : ''}`}
                  onClick={() => onChangeHapticLevel(lvl)}
                >
                  {lvl === 'off' ? 'Off' : lvl === 'crisp' ? 'Crisp' : 'Strong'}
                </button>
              ))}
            </div>
            {!hasVibration && (
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                Vibration API is not supported by this browser/device.
              </span>
            )}
          </div>

          {(screenEnabled || lightMode !== 'hardware_torch') && (
            <div className="control-row">
              <div className="control-header">
                <span>Strobe Color</span>
                <span className="control-value" style={{ textTransform: 'capitalize' }}>
                  {strobeColor}
                </span>
              </div>
              <div className="segmented" role="group" aria-label="Screen strobe color">
                {(
                  [
                    { id: 'white', label: 'White', hex: '#ffffff' },
                    { id: 'amber', label: 'Amber', hex: '#ffb300' },
                    { id: 'red', label: 'Red', hex: '#ff1f1f' },
                  ] as const
                ).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`segmented-btn${strobeColor === c.id ? ' active' : ''}`}
                    onClick={() => onChangeStrobeColor(c.id)}
                  >
                    <span className="swatch-dot" style={{ backgroundColor: c.hex }} />
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
