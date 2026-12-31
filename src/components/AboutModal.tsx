import { useState } from 'react';

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
}

const ABOUT_CONFIG = {
  websiteUrl: 'https://bp-atelier.github.io',
  buyMeACoffeeUrl: 'https://buymeacoffee.com/beeshoepew',
  upiQrImage: `${import.meta.env.BASE_URL}upi-qr.png`,
  payeeName: 'Bishal Poonia',
  upiId: '7742059898@ptsbi',
  paymentNote: 'Tip for Morse Flash',
  supportedApps: 'GPay · PhonePe · Paytm · BHIM',
};

export function AboutModal({ open, onClose }: AboutModalProps) {
  const [view, setView] = useState<'about' | 'tip'>('about');
  const [copied, setCopied] = useState(false);
  const [qrFailed, setQrFailed] = useState(false);

  if (!open) return null;

  const upiDeepLink = `upi://pay?pa=${encodeURIComponent(
    ABOUT_CONFIG.upiId,
  )}&pn=${encodeURIComponent(ABOUT_CONFIG.payeeName)}&tn=${encodeURIComponent(
    ABOUT_CONFIG.paymentNote,
  )}&cu=INR`;

  const handleClose = () => {
    setView('about');
    onClose();
  };

  async function handleCopyUpi() {
    try {
      await navigator.clipboard.writeText(ABOUT_CONFIG.upiId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      onClick={handleClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        {view === 'about' ? (
          <>
            <div className="modal-header">
              <h2 id="about-modal-title">About Morse Flash</h2>
              <button type="button" className="icon-btn" onClick={handleClose} aria-label="Close about dialog">
                ×
              </button>
            </div>

            <div className="modal-body">
              <span className="offline-badge">100% Offline-First · Zero Backend</span>

              <p style={{ margin: 0 }}>
                <strong>Morse Flash</strong> translates text into ITU standard Morse code using a
                precision Web Audio lookahead clock synchronized with your device flashlight (or
                screen strobe toggle), sine-wave tone, and haptic vibration.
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

            <div className="about-actions">
              <a
                href={ABOUT_CONFIG.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="pill-btn about-action-btn"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M2 12h20" />
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
                My Website
              </a>

              <button
                type="button"
                className="pill-btn primary about-action-btn"
                onClick={() => setView('tip')}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                </svg>
                Send a Tip
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setView('about')}
                  aria-label="Back to about"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m12 19-7-7 7-7" />
                    <path d="M19 12H5" />
                  </svg>
                </button>
                <div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                    With Gratitude
                  </div>
                  <h2 id="about-modal-title">Send a Tip</h2>
                </div>
              </div>
              <button type="button" className="icon-btn" onClick={handleClose} aria-label="Close about dialog">
                ×
              </button>
            </div>

            <div className="modal-body" style={{ maxHeight: '72vh', overflowY: 'auto' }}>
              <p style={{ margin: 0 }}>
                Thank you for even opening this page. Morse Flash is completely free and ad-free.
                If it has been useful to you, any small tip helps keep it alive and growing.
              </p>

              <div className="tip-qr-card">
                {!qrFailed ? (
                  <img
                    src={ABOUT_CONFIG.upiQrImage}
                    alt="UPI QR code for sending a tip"
                    className="tip-qr-img"
                    onError={() => setQrFailed(true)}
                  />
                ) : (
                  <div className="tip-qr-fallback">QR code unavailable offline</div>
                )}
                <div className="tip-qr-apps">{ABOUT_CONFIG.supportedApps}</div>
              </div>

              <div className="tip-details-card">
                <div className="tip-detail-row">
                  <span className="tip-detail-label">Payee Name</span>
                  <span className="tip-detail-value">{ABOUT_CONFIG.payeeName}</span>
                </div>

                <div className="tip-detail-row">
                  <span className="tip-detail-label">UPI ID</span>
                  <div className="tip-upi-copy">
                    <span className="tip-detail-value" style={{ fontFamily: 'ui-monospace, monospace' }}>
                      {ABOUT_CONFIG.upiId}
                    </span>
                    <button
                      type="button"
                      className={`pill-btn small${copied ? ' active' : ''}`}
                      onClick={() => void handleCopyUpi()}
                      aria-label="Copy UPI ID"
                    >
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>

                <div className="tip-detail-row">
                  <span className="tip-detail-label">Note</span>
                  <span className="tip-detail-value">{ABOUT_CONFIG.paymentNote}</span>
                </div>
              </div>

              <div className="about-actions">
                <a href={upiDeepLink} className="pill-btn primary about-action-btn">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect width="14" height="20" x="5" y="2" rx="2" ry="2" />
                    <path d="M12 18h.01" />
                  </svg>
                  Open UPI App
                </a>

                <a
                  href={ABOUT_CONFIG.buyMeACoffeeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pill-btn about-action-btn"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
                    <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
                    <line x1="6" x2="6" y1="2" y2="4" />
                    <line x1="10" x2="10" y1="2" y2="4" />
                    <line x1="14" x2="14" y1="2" y2="4" />
                  </svg>
                  Buy Me a Coffee
                </a>
              </div>

              <p style={{ margin: 0, textAlign: 'center', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Thank you sincerely for your kindness and support.
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
