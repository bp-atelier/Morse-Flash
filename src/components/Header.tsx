import type { LightMode } from '../bridge/types';
import type { ThemeId } from '../store/storage';

interface HeaderProps {
  lightMode: LightMode;
  theme: ThemeId;
  onCycleTheme: () => void;
  onOpenGuide: () => void;
  onOpenAbout: () => void;
  guideActive: boolean;
}

const THEME_LABEL: Record<ThemeId, string> = {
  light: 'Light (Pastel Gloss)',
  dark: 'Dark (Dim Gothic)',
  night: 'Night Ops (Red-Shift)',
};

export function Header({
  lightMode,
  theme,
  onCycleTheme,
  onOpenGuide,
  onOpenAbout,
  guideActive,
}: HeaderProps) {
  const isTorch = lightMode === 'hardware_torch';

  return (
    <header className="app-header">
      <div className="brand-group">
        <div className="brand-mark" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <circle cx="6.5" cy="12" r="3" fill="var(--accent)" />
            <rect x="12" y="9" width="9" height="6" rx="3" fill="var(--text-primary)" />
          </svg>
        </div>
        <div className="brand-title-wrap">
          <h1 className="brand-title">Morse Flash</h1>
          <span className="status-pill" aria-live="polite">
            <span className={`status-dot${isTorch ? ' torch' : ''}`} />
            {isTorch ? 'LED Torch Ready' : 'Screen Strobe Mode'}
          </span>
        </div>
      </div>

      <div className="header-actions">
        <button
          type="button"
          className="icon-btn"
          onClick={onCycleTheme}
          title={`Theme: ${THEME_LABEL[theme]} (tap to cycle)`}
          aria-label={`Switch theme. Current: ${THEME_LABEL[theme]}`}
        >
          {theme === 'light' && (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
            </svg>
          )}
          {theme === 'dark' && (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          )}
          {theme === 'night' && (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
              <circle cx="12" cy="12" r="3" fill="currentColor" />
            </svg>
          )}
        </button>

        <button
          type="button"
          className={`icon-btn${guideActive ? ' active' : ''}`}
          onClick={onOpenGuide}
          title="Morse Guide"
          aria-label="Open Morse Guide"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
          </svg>
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onOpenAbout}
          title="About & Safety"
          aria-label="About Morse Flash"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 16v-4" />
            <path d="M12 8h.01" />
          </svg>
        </button>
      </div>
    </header>
  );
}
