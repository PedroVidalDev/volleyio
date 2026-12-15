import { POINTS_TO_WIN } from '@volleyio/shared';

import type { SocialDestination } from '@/colyseus/socialStore';

export function trainingSubtitle(teamSize: number): string {
  const allies = teamSize - 1;
  return `Você + ${allies} ${allies === 1 ? 'bot' : 'bots'} contra ${teamSize} bots · até ${POINTS_TO_WIN} pontos`;
}

export function destinationPath(destination: SocialDestination): string {
  return destination.kind === 'quick' ? `/quick/${destination.id}` : `/room/${destination.id}`;
}
