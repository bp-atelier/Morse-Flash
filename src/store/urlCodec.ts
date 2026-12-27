import { clampWpm, DEFAULT_WPM } from '../engine/encoder';

export interface SharedBlinkPayload {
  message: string;
  wpm: number;
  hide: boolean;
}

function encodeBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decodeBase64Utf8(b64: string): string | null {
  try {
    const normalized = b64.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(normalized);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

/**
 * Generates a zero-backend shareable URL hash:
 *   #m=<base64>&wpm=<wpm>&hide=1
 */
export function encodeShareHash(payload: SharedBlinkPayload): string {
  const params = new URLSearchParams();
  params.set('m', encodeBase64Utf8(payload.message.slice(0, 280)));
  params.set('wpm', String(clampWpm(payload.wpm)));
  if (payload.hide) {
    params.set('hide', '1');
  }
  return `#${params.toString()}`;
}

export function buildShareUrl(payload: SharedBlinkPayload): string {
  if (typeof window === 'undefined') return encodeShareHash(payload);
  const base = `${window.location.origin}${window.location.pathname}${window.location.search}`;
  return `${base}${encodeShareHash(payload)}`;
}

export function decodeShareHash(hash: string): SharedBlinkPayload | null {
  const clean = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!clean) return null;

  const params = new URLSearchParams(clean);
  const encodedMsg = params.get('m');
  if (!encodedMsg) return null;

  const decoded = decodeBase64Utf8(encodedMsg);
  if (decoded === null || !decoded.trim()) return null;

  const rawWpm = Number(params.get('wpm'));
  const wpm = Number.isFinite(rawWpm) && rawWpm > 0 ? clampWpm(rawWpm) : DEFAULT_WPM;
  const hide = params.get('hide') === '1' || params.get('hide') === 'true';

  return {
    message: decoded.slice(0, 280),
    wpm,
    hide,
  };
}
