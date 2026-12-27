import { useState } from 'react';
import { GUIDE_ENTRIES, type GuideCategory, type GuideEntry } from '../engine/morseMap';

interface MorseGuideProps {
  playingSymbol: string | null;
  onPreviewEntry: (entry: GuideEntry) => void;
}

const TABS: { id: GuideCategory; label: string }[] = [
  { id: 'emergency', label: 'Signals' },
  { id: 'letters', label: 'A–Z' },
  { id: 'numbers', label: '0–9' },
  { id: 'punctuation', label: 'Symbols' },
];

export function MorseGuide({ playingSymbol, onPreviewEntry }: MorseGuideProps) {
  const [category, setCategory] = useState<GuideCategory>('emergency');
  const entries = GUIDE_ENTRIES.filter((item) => item.category === category);

  return (
    <section className="card" aria-label="Morse Reference Guide">
      <div className="guide-tabs" role="tablist">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={category === tab.id}
            className={`guide-tab${category === tab.id ? ' active' : ''}`}
            onClick={() => setCategory(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className={`guide-grid${category === 'emergency' ? ' wide' : ''}`}>
        {entries.map((entry) => {
          const isPlaying = playingSymbol === entry.symbol;
          return (
            <button
              key={entry.symbol}
              type="button"
              className={`guide-tile${isPlaying ? ' playing' : ''}`}
              onClick={() => onPreviewEntry(entry)}
              title={entry.note || `Preview ${entry.symbol}`}
            >
              <span className="guide-symbol">{entry.symbol}</span>
              <span className="guide-code">{entry.code}</span>
              {category !== 'letters' && category !== 'numbers' && (
                <span className="guide-label">{entry.label}</span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
