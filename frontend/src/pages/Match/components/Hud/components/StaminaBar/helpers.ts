export function staminaColorClass(stamina: number, exhausted: boolean): string {
  if (exhausted) return 'bg-red-500 animate-pulse';
  if (stamina < 30) return 'bg-orange-400';
  if (stamina < 60) return 'bg-yellow-300';
  return 'bg-emerald-400';
}
