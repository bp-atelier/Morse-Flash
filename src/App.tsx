import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getHardwareBridge, type LightMode } from './bridge';
import { AboutModal } from './components/AboutModal';
import { ControlsPanel } from './components/ControlsPanel';
import { Header } from './components/Header';
import { MorseDisplay } from './components/MorseDisplay';
import { MorseGuide } from './components/MorseGuide';
import { PresetsDrawer } from './components/PresetsDrawer';
import { StrobeOverlay } from './components/StrobeOverlay';
import { TelegraphPad } from './components/TelegraphPad';
import { TransmitHero } from './components/TransmitHero';
import { AudioSynth } from './engine/audioSynth';
import { encodeMorse, type MorseTimelineEvent } from './engine/encoder';
import type { GuideEntry } from './engine/morseMap';
import { MorseScheduler } from './engine/scheduler';
import { createUserPreset } from './store/presets';
import {
  loadSettings,
  loadUserPresets,
  saveSettings,
  saveUserPresets,
  type AppSettings,
  type StoredPreset,
  type ThemeId,
} from './store/storage';
import { decodeShareHash } from './store/urlCodec';

type ActiveTab = 'transmit' | 'key' | 'guide';

const THEME_ORDER: ThemeId[] = ['dark', 'light', 'night'];
const THEME_META_COLOR: Record<ThemeId, string> = {
  light: '#f4eef7',
  dark: '#0e0d10',
  night: '#000000',
};
const MAX_CHARS = 280;

export function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [userPresets, setUserPresets] = useState<StoredPreset[]>(() => loadUserPresets());
  const [message, setMessage] = useState('');
  const [activeTab, setActiveTab] = useState<ActiveTab>('transmit');
  const [aboutOpen, setAboutOpen] = useState(false);

  // Decode Challenge Mode (from #m=...&hide=1)
  const [challengeActive, setChallengeActive] = useState(false);
  const [challengeGuess, setChallengeGuess] = useState('');
  const [challengeFeedback, setChallengeFeedback] = useState<string | null>(null);

  // Hardware & playback state
  const [lightMode, setLightMode] = useState<LightMode>('none');
  const [hasVibration, setHasVibration] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSignalOn, setIsSignalOn] = useState(false);
  const [strobeActive, setStrobeActive] = useState(false);
  const [activeCharIndex, setActiveCharIndex] = useState(-1);
  const [activeSymbolIndex, setActiveSymbolIndex] = useState(-1);
  const [progressPct, setProgressPct] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [previewSymbol, setPreviewSymbol] = useState<string | null>(null);

  const bridgeRef = useRef(getHardwareBridge());
  const audioRef = useRef<AudioSynth | null>(null);
  const schedulerRef = useRef<MorseScheduler | null>(null);
  const settingsRef = useRef(settings);
  const lightModeRef = useRef(lightMode);

  settingsRef.current = settings;
  lightModeRef.current = lightMode;

  const encoded = useMemo(() => encodeMorse(message, settings.wpm), [message, settings.wpm]);

  // Persist settings & apply theme
  useEffect(() => {
    saveSettings(settings);
    document.documentElement.setAttribute('data-theme', settings.theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', THEME_META_COLOR[settings.theme]);
    }
  }, [settings]);

  // Persist user presets
  useEffect(() => {
    saveUserPresets(userPresets);
  }, [userPresets]);

  // Probe hardware capabilities on mount
  useEffect(() => {
    let mounted = true;
    void bridgeRef.current.probeCapabilities().then((caps) => {
      if (mounted) {
        setLightMode(caps.activeLightMode);
        setHasVibration(caps.hasVibration);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  // Load shared URL hash (#m=...&wpm=...&hide=1)
  useEffect(() => {
    const applyHash = () => {
      const payload = decodeShareHash(window.location.hash);
      if (!payload) return;
      setMessage(payload.message);
      setSettings((prev) => ({ ...prev, wpm: payload.wpm }));
      setChallengeActive(payload.hide);
      setChallengeGuess('');
      setChallengeFeedback(null);
      setActiveTab('transmit');
    };
    applyHash();
    window.addEventListener('hashchange', applyHash);
    return () => window.removeEventListener('hashchange', applyHash);
  }, []);

  const stopAllOutput = useCallback(() => {
    schedulerRef.current?.stop(false);
    audioRef.current?.stopAll();
    bridgeRef.current.stopVibration();
    void bridgeRef.current.setTorch(false);
    void bridgeRef.current.releaseTorch();
    setIsPlaying(false);
    setIsSignalOn(false);
    setStrobeActive(false);
    setActiveCharIndex(-1);
    setActiveSymbolIndex(-1);
    setPreviewSymbol(null);
  }, []);

  // Initialize audio synth and scheduler once
  useEffect(() => {
    const audio = new AudioSynth();
    audioRef.current = audio;

    const scheduler = new MorseScheduler(
      audio,
      {
        onEventStart: (ev: MorseTimelineEvent) => {
          setActiveCharIndex(ev.charIndex);
          setActiveSymbolIndex(ev.symbolIndex);
        },
        onSignalOn: (ev: MorseTimelineEvent) => {
          const s = settingsRef.current;
          setIsSignalOn(true);
          if (s.lightEnabled && lightModeRef.current === 'hardware_torch') {
            void bridgeRef.current.setTorch(true);
          }
          if (s.screenEnabled) {
            setStrobeActive(true);
          }
          if (s.vibrateEnabled && s.hapticLevel !== 'off') {
            bridgeRef.current.vibrate(ev.durationMs, s.hapticLevel);
          }
        },
        onSignalOff: () => {
          setIsSignalOn(false);
          setStrobeActive(false);
          void bridgeRef.current.setTorch(false);
        },
        onProgress: (elMs: number, totMs: number) => {
          setElapsedMs(elMs);
          setProgressPct(totMs > 0 ? (elMs / totMs) * 100 : 0);
        },
        onComplete: () => {
          setIsPlaying(false);
          setIsSignalOn(false);
          setStrobeActive(false);
          setActiveCharIndex(-1);
          setActiveSymbolIndex(-1);
          setProgressPct(0);
          setElapsedMs(0);
          setPreviewSymbol(null);
          void bridgeRef.current.setTorch(false);
          void bridgeRef.current.releaseTorch();
          bridgeRef.current.stopVibration();
        },
      },
      {
        loop: settingsRef.current.loop,
        soundEnabled: settingsRef.current.soundEnabled,
        volume: settingsRef.current.volume / 100,
        pitchHz: settingsRef.current.pitchHz,
      },
    );

    schedulerRef.current = scheduler;

    const onVisibility = () => {
      if (document.hidden) {
        stopAllOutput();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', stopAllOutput);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', stopAllOutput);
      scheduler.stop(false);
      audio.stopAll();
      void bridgeRef.current.setTorch(false);
      void bridgeRef.current.releaseTorch();
    };
  }, [stopAllOutput]);

  // Keep scheduler options synced live
  useEffect(() => {
    schedulerRef.current?.updateOptions({
      loop: settings.loop,
      soundEnabled: settings.soundEnabled,
      volume: settings.volume / 100,
      pitchHz: settings.pitchHz,
    });
  }, [settings.loop, settings.soundEnabled, settings.volume, settings.pitchHz]);

  // Keep scheduler speed (WPM) synced live mid-transmission
  useEffect(() => {
    if (schedulerRef.current?.isRunning && encoded.events.length > 0) {
      schedulerRef.current.updateEncoded(encoded);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.wpm]);

  const startTransmission = useCallback(
    async (textToSend: string, options?: { forceNoLoop?: boolean; previewSym?: string }) => {
      const audio = audioRef.current;
      const scheduler = schedulerRef.current;
      if (!audio || !scheduler) return;

      await audio.unlock();

      const targetEncoded = encodeMorse(textToSend, settingsRef.current.wpm);
      if (targetEncoded.events.length === 0) return;

      if (settingsRef.current.lightEnabled) {
        const hasTorch = await bridgeRef.current.acquireTorch();
        const mode: LightMode = hasTorch ? 'hardware_torch' : 'none';
        setLightMode(mode);
        lightModeRef.current = mode;
      }

      scheduler.updateOptions({
        loop: options?.forceNoLoop ? false : settingsRef.current.loop,
        soundEnabled: settingsRef.current.soundEnabled,
        volume: settingsRef.current.volume / 100,
        pitchHz: settingsRef.current.pitchHz,
      });

      setPreviewSymbol(options?.previewSym ?? null);
      setIsPlaying(true);
      setProgressPct(0);
      setElapsedMs(0);
      scheduler.start(targetEncoded);
    },
    [],
  );

  const handleToggleTransmit = useCallback(() => {
    if (isPlaying) {
      stopAllOutput();
      return;
    }

    const effective = message.trim() ? message : 'SOS';
    if (!message.trim()) {
      setMessage('SOS');
    }
    if (!settings.hasSeenDemo) {
      setSettings((prev) => ({ ...prev, hasSeenDemo: true }));
    }
    void startTransmission(effective);
  }, [isPlaying, message, settings.hasSeenDemo, startTransmission, stopAllOutput]);

  const handleCycleTheme = () => {
    setSettings((prev) => {
      const idx = THEME_ORDER.indexOf(prev.theme);
      return { ...prev, theme: THEME_ORDER[(idx + 1) % THEME_ORDER.length] };
    });
  };

  const handleLoadPreset = (presetMsg: string, presetWpm: number) => {
    stopAllOutput();
    setMessage(presetMsg);
    setChallengeActive(false);
    setSettings((prev) => ({ ...prev, wpm: presetWpm }));
    setActiveTab('transmit');
  };

  const handleSavePreset = (presetMsg: string, presetWpm: number) => {
    const newPreset = createUserPreset(presetMsg, presetWpm);
    setUserPresets((prev) => [newPreset, ...prev].slice(0, 50));
  };

  const handleDeletePreset = (id: string) => {
    setUserPresets((prev) => prev.filter((p) => p.id !== id));
  };

  const handlePreviewGuideEntry = (entry: GuideEntry) => {
    if (isPlaying && previewSymbol === entry.symbol) {
      stopAllOutput();
      return;
    }
    void startTransmission(entry.symbol, { forceNoLoop: true, previewSym: entry.symbol });
  };

  const handleTelegraphDown = useCallback(() => {
    const s = settingsRef.current;
    if (s.soundEnabled) {
      audioRef.current?.startLiveTone(s.pitchHz, s.volume / 100);
    }
    if (s.lightEnabled && lightModeRef.current === 'hardware_torch') {
      void bridgeRef.current.setTorch(true);
    }
    if (s.screenEnabled) {
      setStrobeActive(true);
    }
    if (s.vibrateEnabled && s.hapticLevel !== 'off') {
      bridgeRef.current.vibrate(120, s.hapticLevel);
    }
    setIsSignalOn(true);
  }, []);

  const handleTelegraphUp = useCallback(() => {
    audioRef.current?.stopLiveTone();
    void bridgeRef.current.setTorch(false);
    bridgeRef.current.stopVibration();
    setStrobeActive(false);
    setIsSignalOn(false);
  }, []);

  const handleCheckGuess = () => {
    const target = message.trim().toUpperCase();
    const guess = challengeGuess.trim().toUpperCase();
    if (!guess) return;
    if (guess === target) {
      setChallengeActive(false);
      setChallengeFeedback('Correct! Decoded.');
    } else {
      setChallengeFeedback('Not quite — watch the blinks again!');
    }
  };

  return (
    <>
      <StrobeOverlay
        active={strobeActive && settings.screenEnabled}
        color={settings.strobeColor}
        onEmergencyStop={stopAllOutput}
      />

      <main className="app-shell">
        <Header
          lightMode={lightMode}
          theme={settings.theme}
          onCycleTheme={handleCycleTheme}
          onOpenGuide={() => setActiveTab((prev) => (prev === 'guide' ? 'transmit' : 'guide'))}
          onOpenAbout={() => setAboutOpen(true)}
          guideActive={activeTab === 'guide'}
        />

        <nav className="mode-tabs" aria-label="Workspace modes">
          <button
            type="button"
            className={`mode-tab${activeTab === 'transmit' ? ' active' : ''}`}
            onClick={() => setActiveTab('transmit')}
          >
            Transmit
          </button>
          <button
            type="button"
            className={`mode-tab${activeTab === 'key' ? ' active' : ''}`}
            onClick={() => {
              stopAllOutput();
              setActiveTab('key');
            }}
          >
            Telegraph Key
          </button>
          <button
            type="button"
            className={`mode-tab${activeTab === 'guide' ? ' active' : ''}`}
            onClick={() => setActiveTab('guide')}
          >
            Guide
          </button>
        </nav>

        {activeTab === 'transmit' && (
          <>
            {challengeActive && (
              <div className="challenge-banner" role="status">
                <span>
                  <strong>Decode Challenge:</strong> Watch the blinks and guess the message!
                </span>
                <button
                  type="button"
                  className="pill-btn small"
                  onClick={() => setChallengeActive(false)}
                >
                  Reveal
                </button>
              </div>
            )}

            <section className="card" aria-label="Message Input">
              {challengeActive ? (
                <div className="masked-box">
                  <div className="masked-dots" aria-label="Hidden message">
                    {'•'.repeat(Math.min(12, Math.max(3, message.trim().length)))}
                  </div>
                  <div className="guess-row">
                    <input
                      type="text"
                      className="guess-input"
                      placeholder="Type your guess…"
                      value={challengeGuess}
                      onChange={(e) => setChallengeGuess(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleCheckGuess();
                      }}
                    />
                    <button type="button" className="pill-btn primary small" onClick={handleCheckGuess}>
                      Check
                    </button>
                  </div>
                  {challengeFeedback && (
                    <span style={{ fontSize: '0.76rem', color: 'var(--warning)' }}>
                      {challengeFeedback}
                    </span>
                  )}
                </div>
              ) : (
                <>
                  <div className="input-wrap">
                    <textarea
                      className="message-input"
                      maxLength={MAX_CHARS}
                      placeholder="Type message… (e.g. SOS)"
                      value={message}
                      onChange={(e) => {
                        if (isPlaying) stopAllOutput();
                        setMessage(e.target.value);
                      }}
                      aria-label="Message to convert to Morse code"
                    />
                    {message && (
                      <button
                        type="button"
                        className="clear-btn"
                        onClick={() => {
                          stopAllOutput();
                          setMessage('');
                        }}
                        aria-label="Clear message"
                      >
                        ×
                      </button>
                    )}
                  </div>
                  <div className="input-meta">
                    <span>
                      {encoded.unsupportedChars.length > 0 ? (
                        <span className="unsupported-note">
                          Ignored: {encoded.unsupportedChars.join(' ')}
                        </span>
                      ) : (
                        'ITU Morse · PARIS timing'
                      )}
                    </span>
                    <span>
                      {message.length}/{MAX_CHARS}
                    </span>
                  </div>
                </>
              )}

              <MorseDisplay
                encoded={encoded}
                activeCharIndex={activeCharIndex}
                activeSymbolIndex={activeSymbolIndex}
                isPlaying={isPlaying}
                progressPct={progressPct}
                elapsedMs={elapsedMs}
                masked={challengeActive}
              />
            </section>

            {!message && !settings.hasSeenDemo && (
              <div className="demo-cta">
                <span>First time here? Try a synchronized SOS blink.</span>
                <button
                  type="button"
                  className="pill-btn primary small"
                  onClick={() => {
                    setMessage('SOS');
                    setSettings((prev) => ({ ...prev, hasSeenDemo: true }));
                    void startTransmission('SOS');
                  }}
                >
                  Try SOS Demo
                </button>
              </div>
            )}

            <TransmitHero
              isPlaying={isPlaying}
              isSignalOn={isSignalOn}
              canTransmit={encoded.events.length > 0}
              loop={settings.loop}
              wpm={settings.wpm}
              lightEnabled={settings.lightEnabled}
              screenEnabled={settings.screenEnabled}
              soundEnabled={settings.soundEnabled}
              vibrateEnabled={settings.vibrateEnabled}
              onToggleTransmit={handleToggleTransmit}
              onToggleLoop={() => setSettings((p) => ({ ...p, loop: !p.loop }))}
              onToggleLight={() => {
                setSettings((p) => {
                  const next = !p.lightEnabled;
                  if (!next) {
                    void bridgeRef.current.setTorch(false);
                  } else if (isPlaying) {
                    void bridgeRef.current.acquireTorch().then((hasTorch) => {
                      const mode: LightMode = hasTorch ? 'hardware_torch' : 'none';
                      setLightMode(mode);
                      lightModeRef.current = mode;
                    });
                  }
                  return { ...p, lightEnabled: next };
                });
              }}
              onToggleScreen={() => {
                setSettings((p) => {
                  const next = !p.screenEnabled;
                  if (!next) setStrobeActive(false);
                  return { ...p, screenEnabled: next };
                });
              }}
              onToggleSound={() => setSettings((p) => ({ ...p, soundEnabled: !p.soundEnabled }))}
              onToggleVibrate={() => {
                setSettings((p) => {
                  const next = !p.vibrateEnabled;
                  const nextLevel = next && p.hapticLevel === 'off' ? 'crisp' : p.hapticLevel;
                  if (next) {
                    bridgeRef.current.vibrate(35, nextLevel);
                  } else {
                    bridgeRef.current.stopVibration();
                  }
                  return { ...p, vibrateEnabled: next, hapticLevel: nextLevel };
                });
              }}
            />

            <ControlsPanel
              wpm={settings.wpm}
              volume={settings.volume}
              pitchHz={settings.pitchHz}
              hapticLevel={settings.hapticLevel}
              hasVibration={hasVibration}
              strobeColor={settings.strobeColor}
              screenEnabled={settings.screenEnabled}
              lightMode={lightMode}
              onChangeWpm={(wpm) => setSettings((p) => ({ ...p, wpm }))}
              onChangeVolume={(volume) => setSettings((p) => ({ ...p, volume }))}
              onChangePitch={(pitchHz) => setSettings((p) => ({ ...p, pitchHz }))}
              onChangeHapticLevel={(hapticLevel) => {
                if (hapticLevel !== 'off') {
                  bridgeRef.current.vibrate(35, hapticLevel);
                } else {
                  bridgeRef.current.stopVibration();
                }
                setSettings((p) => ({
                  ...p,
                  hapticLevel,
                  vibrateEnabled: hapticLevel !== 'off',
                }));
              }}
              onChangeStrobeColor={(strobeColor) => setSettings((p) => ({ ...p, strobeColor }))}
            />

            <PresetsDrawer
              currentMessage={message}
              currentWpm={settings.wpm}
              userPresets={userPresets}
              onLoadPreset={handleLoadPreset}
              onSavePreset={handleSavePreset}
              onDeletePreset={handleDeletePreset}
            />
          </>
        )}

        {activeTab === 'key' && (
          <TelegraphPad
            wpm={settings.wpm}
            onKeyDown={handleTelegraphDown}
            onKeyUp={handleTelegraphUp}
            onSendDecodedToTransmitter={(text) => {
              setMessage(text);
              setChallengeActive(false);
              setActiveTab('transmit');
            }}
          />
        )}

        {activeTab === 'guide' && (
          <MorseGuide
            playingSymbol={previewSymbol}
            onPreviewEntry={handlePreviewGuideEntry}
          />
        )}
      </main>

      <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </>
  );
}
export default App;
