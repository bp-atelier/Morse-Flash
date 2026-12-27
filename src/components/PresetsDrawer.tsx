import { useState } from 'react';
import { STARTER_PRESETS } from '../store/presets';
import type { StoredPreset } from '../store/storage';
import { buildShareUrl } from '../store/urlCodec';

interface PresetsDrawerProps {
  currentMessage: string;
  currentWpm: number;
  userPresets: StoredPreset[];
  onLoadPreset: (message: string, wpm: number) => void;
  onSavePreset: (message: string, wpm: number) => void;
  onDeletePreset: (id: string) => void;
}

export function PresetsDrawer({
  currentMessage,
  currentWpm,
  userPresets,
  onLoadPreset,
  onSavePreset,
  onDeletePreset,
}: PresetsDrawerProps) {
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2400);
  };

  const handleSave = () => {
    if (!currentMessage.trim()) {
      showToast('Enter a message first');
      return;
    }
    onSavePreset(currentMessage, currentWpm);
    showToast('Preset saved locally');
  };

  const handleShareSecret = async () => {
    const msg = currentMessage.trim() || 'SOS';
    const url = buildShareUrl({ message: msg, wpm: currentWpm, hide: true });
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        showToast('Secret blink link copied!');
        return;
      }
    } catch {
      // Fallback below
    }
    window.prompt('Copy this Secret Blink link:', url);
  };

  return (
    <section className="card" aria-label="Presets and Sharing">
      <div className="section-title-row">
        <h2 className="section-title">Quick Presets</h2>
        <button type="button" className="pill-btn small" onClick={handleSave}>
          + Save Current
        </button>
      </div>

      <div className="chip-grid">
        {STARTER_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className={`preset-chip${preset.tag === 'emergency' ? ' emergency' : ''}`}
            onClick={() => onLoadPreset(preset.message, preset.wpm)}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {userPresets.length > 0 && (
        <>
          <div className="section-title-row" style={{ marginTop: 14 }}>
            <h3 className="section-title">Saved</h3>
          </div>
          <div className="chip-grid">
            {userPresets.map((preset) => (
              <span key={preset.id} className="preset-chip">
                <button
                  type="button"
                  onClick={() => onLoadPreset(preset.message, preset.wpm)}
                  style={{ fontWeight: 600 }}
                >
                  {preset.label} · {preset.wpm}wpm
                </button>
                <button
                  type="button"
                  className="preset-delete"
                  onClick={() => onDeletePreset(preset.id)}
                  aria-label={`Delete preset ${preset.label}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </>
      )}

      <div className="share-row">
        <button type="button" className="pill-btn active" onClick={handleShareSecret}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="18" cy="5" r="3" />
            <circle cx="6" cy="12" r="3" />
            <circle cx="18" cy="19" r="3" />
            <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
            <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
          </svg>
          Share Secret Blink
        </button>
        {toast && <span className="toast-msg" role="status">{toast}</span>}
      </div>
    </section>
  );
}
