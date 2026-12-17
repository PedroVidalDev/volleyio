const TOKEN_KEY = 'volleyio@token';

export function saveToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Storage unavailable (private mode): the session lasts until the tab closes.
  }
}

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function removeToken(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Nothing to remove.
  }
}

/**
 * The guest a still-valid guest token belongs to, or null (account token, expired or unreadable).
 * Read without checking the signature: the server verifies the token on every connection.
 */
export function decodeGuest(token: string): { id: string; name: string } | null {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    // The claims are UTF-8 JSON (names may have accents): atob alone yields raw bytes.
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    const claims: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (typeof claims !== 'object' || claims === null) return null;
    const { sub, name, guest, exp } = claims as Record<string, unknown>;
    const valid = guest === true && typeof sub === 'string' && typeof name === 'string' && typeof exp === 'number';
    return valid && exp * 1000 > Date.now() ? { id: sub, name } : null;
  } catch {
    return null;
  }
}
