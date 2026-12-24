// The reader's own API key for a provider. It stays in this browser and goes only
// to that provider's API. By default it lasts until the tab closes.
import type { ProviderId } from "./providers";

const PREFIX = "lectrace:cloud-key:";

/**
 * The key as typed, without the spaces, line breaks and invisible characters a
 * copy can pick up (a wrapped terminal, a document). No provider's keys contain any.
 */
export function cleanKey(raw: string): string {
  return raw.replace(/[\s\u200B-\u200D\u2060\uFEFF]/g, "");
}

/** The end of a key, to compare with the provider's key list, which shows the same. */
export function keyHint(key: string): string {
  return key.length > 8 ? ` (the key ending in "${key.slice(-4)}")` : "";
}

export function loadKey(provider: ProviderId): string | null {
  return sessionStorage.getItem(PREFIX + provider) ?? localStorage.getItem(PREFIX + provider);
}

export function saveKey(provider: ProviderId, key: string, remember: boolean): void {
  forgetKey(provider);
  if (key) (remember ? localStorage : sessionStorage).setItem(PREFIX + provider, key);
}

export function forgetKey(provider: ProviderId): void {
  sessionStorage.removeItem(PREFIX + provider);
  localStorage.removeItem(PREFIX + provider);
}

export function isRemembered(provider: ProviderId): boolean {
  return localStorage.getItem(PREFIX + provider) !== null;
}
