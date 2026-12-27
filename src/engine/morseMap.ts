export type GuideCategory = 'emergency' | 'letters' | 'numbers' | 'punctuation';

export interface GuideEntry {
  symbol: string;
  label: string;
  code: string;
  note?: string;
  category: GuideCategory;
  isProsign?: boolean;
}

export const MORSE_MAP: Readonly<Record<string, string>> = {
  // Letters
  A: '.-',
  B: '-...',
  C: '-.-.',
  D: '-..',
  E: '.',
  F: '..-.',
  G: '--.',
  H: '....',
  I: '..',
  J: '.---',
  K: '-.-',
  L: '.-..',
  M: '--',
  N: '-.',
  O: '---',
  P: '.--.',
  Q: '--.-',
  R: '.-.',
  S: '...',
  T: '-',
  U: '..-',
  V: '...-',
  W: '.--',
  X: '-..-',
  Y: '-.--',
  Z: '--..',
  // Numbers
  '0': '-----',
  '1': '.----',
  '2': '..---',
  '3': '...--',
  '4': '....-',
  '5': '.....',
  '6': '-....',
  '7': '--...',
  '8': '---..',
  '9': '----.',
  // Punctuation
  '.': '.-.-.-',
  ',': '--..--',
  '?': '..--..',
  "'": '.----.',
  '!': '-.-.--',
  '/': '-..-.',
  '(': '-.--.',
  ')': '-.--.-',
  '&': '.-...',
  ':': '---...',
  ';': '-.-.-.',
  '=': '-...-',
  '+': '.-.-.',
  '-': '-....-',
  '_': '..--.-',
  '"': '.-..-.',
  '$': '...-..-',
  '@': '.--.-.',
};

/** Reverse lookup map from Morse pattern (e.g. ".-") to character (e.g. "A"). */
export const REVERSE_MORSE_MAP: Readonly<Record<string, string>> = Object.freeze(
  Object.entries(MORSE_MAP).reduce<Record<string, string>>((acc, [char, code]) => {
    if (!(code in acc)) {
      acc[code] = char;
    }
    return acc;
  }, {}),
);

export function decodeMorseSymbol(pattern: string): string {
  return REVERSE_MORSE_MAP[pattern] ?? '?';
}

export const GUIDE_ENTRIES: readonly GuideEntry[] = [
  // Emergency & Signals
  { symbol: 'SOS', label: 'Distress', code: '... --- ...', note: 'International distress signal', category: 'emergency', isProsign: true },
  { symbol: 'CQ', label: 'Calling Any', code: '-.-. --.-', note: 'General call to all stations', category: 'emergency', isProsign: true },
  { symbol: 'MAYDAY', label: 'Mayday', code: '-- .- -.-- -.. .- -.--', note: 'Life-threatening emergency', category: 'emergency', isProsign: true },
  { symbol: 'HELP', label: 'Help', code: '.... . .-.. .--.', note: 'Request immediate assistance', category: 'emergency', isProsign: true },
  { symbol: 'K', label: 'Over / Go Ahead', code: '-.-', note: 'Invitation to transmit', category: 'emergency' },
  { symbol: 'R', label: 'Received / Roger', code: '.-.', note: 'Message received', category: 'emergency' },
  { symbol: 'QSL', label: 'Acknowledge', code: '--.- ... .-..', note: 'Confirm receipt', category: 'emergency', isProsign: true },
  { symbol: '73', label: 'Best Regards', code: '--... ...--', note: 'Friendly sign-off', category: 'emergency', isProsign: true },

  // Letters A-Z
  ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((ch): GuideEntry => ({
    symbol: ch,
    label: ch,
    code: MORSE_MAP[ch],
    category: 'letters',
  })),

  // Numbers 0-9
  ...'0123456789'.split('').map((ch): GuideEntry => ({
    symbol: ch,
    label: ch,
    code: MORSE_MAP[ch],
    category: 'numbers',
  })),

  // Punctuation
  { symbol: '.', label: 'Period', code: MORSE_MAP['.'], category: 'punctuation' },
  { symbol: ',', label: 'Comma', code: MORSE_MAP[','], category: 'punctuation' },
  { symbol: '?', label: 'Question', code: MORSE_MAP['?'], category: 'punctuation' },
  { symbol: '!', label: 'Exclamation', code: MORSE_MAP['!'], category: 'punctuation' },
  { symbol: "'", label: 'Apostrophe', code: MORSE_MAP["'"], category: 'punctuation' },
  { symbol: '"', label: 'Quote', code: MORSE_MAP['"'], category: 'punctuation' },
  { symbol: '/', label: 'Slash', code: MORSE_MAP['/'], category: 'punctuation' },
  { symbol: '(', label: 'Open Paren', code: MORSE_MAP['('], category: 'punctuation' },
  { symbol: ')', label: 'Close Paren', code: MORSE_MAP[')'], category: 'punctuation' },
  { symbol: ':', label: 'Colon', code: MORSE_MAP[':'], category: 'punctuation' },
  { symbol: ';', label: 'Semicolon', code: MORSE_MAP[';'], category: 'punctuation' },
  { symbol: '=', label: 'Equals', code: MORSE_MAP['='], category: 'punctuation' },
  { symbol: '+', label: 'Plus', code: MORSE_MAP['+'], category: 'punctuation' },
  { symbol: '-', label: 'Hyphen', code: MORSE_MAP['-'], category: 'punctuation' },
  { symbol: '_', label: 'Underscore', code: MORSE_MAP['_'], category: 'punctuation' },
  { symbol: '&', label: 'Ampersand', code: MORSE_MAP['&'], category: 'punctuation' },
  { symbol: '$', label: 'Dollar', code: MORSE_MAP['$'], category: 'punctuation' },
  { symbol: '@', label: 'At Sign', code: MORSE_MAP['@'], category: 'punctuation' },
];
