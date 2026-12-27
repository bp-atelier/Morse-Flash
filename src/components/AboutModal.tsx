interface AboutModalProps {
  open: boolean;
  onClose: () => void;
}

export function AboutModal({ open, onClose }: AboutModalProps) {
  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="about-modal-title">About Morse Flash</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close about dialog">
            ×
          </button>
        </div>

        <div className="modal-body">
          <span className="offline-badge">100% Offline-First · Zero Backend</span>

          <p style={{ margin: 0 }}>
            <strong>Morse Flash</strong> translates text into ITU standard Morse code using a
            precision Web Audio lookahead clock synchronized with your device flashlight (or
            full-screen strobe fallback), sine-wave tone, and haptic vibration.
          </p>

          <p style={{ margin: 0 }}>
            <strong>Privacy Guarantee:</strong> No accounts, no analytics, no external fonts or
            scripts, and no network calls after install. Presets and preferences are stored only on
            this device.
          </p>

          <p style={{ margin: 0, color: 'var(--warning)' }}>
            <strong>Safety Note:</strong> Avoid aiming flashing light directly into eyes or using
            high-speed repeating strobes around individuals with photosensitive epilepsy. Leaving
            a camera LED on continuously can warm your device.
          </p>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="button" className="pill-btn primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
