/** What the player should know about choosing a match, by role. */
export function partyHint(isLeader: boolean): string {
  if (!isLeader) return 'O líder escolhe a partida e você entra junto automaticamente.';
  return 'Busque uma partida rápida ou crie uma sala: sua party entra junto. Passe o código para mais gente entrar.';
}
