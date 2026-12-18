/** Tab reached with an arrow key, wrapping around at both ends; null for any other key. */
export function tabAfterKey(key: string, current: number, total: number): number | null {
  if (key === 'ArrowRight') return (current + 1) % total;
  if (key === 'ArrowLeft') return (current - 1 + total) % total;
  return null;
}
