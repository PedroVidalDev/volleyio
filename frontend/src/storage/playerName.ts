const PLAYER_NAME_KEY = 'volleyio@playerName';

export function getPlayerName(): string {
  try {
    return localStorage.getItem(PLAYER_NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

export function savePlayerName(name: string): void {
  try {
    localStorage.setItem(PLAYER_NAME_KEY, name);
  } catch {
    // Storage unavailable (private mode): the name simply won't persist.
  }
}
