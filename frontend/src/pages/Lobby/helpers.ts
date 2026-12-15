import { POINTS_TO_WIN } from '@volleyio/shared';

export function trainingSubtitle(teamSize: number): string {
  const allies = teamSize - 1;
  return `Você + ${allies} ${allies === 1 ? 'bot' : 'bots'} contra ${teamSize} bots · até ${POINTS_TO_WIN} pontos`;
}
