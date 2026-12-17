/** What the player should know about choosing a match, by role (private rooms are only for accounts). */
export function partyHint(isLeader: boolean, withGuest: boolean): string {
  if (!isLeader) return 'O líder escolhe a partida e você entra junto automaticamente.';
  const modes = withGuest ? 'Busque uma partida rápida' : 'Busque uma partida rápida ou crie uma sala';
  return `${modes}: sua party entra junto. Passe o código para mais gente entrar.`;
}
