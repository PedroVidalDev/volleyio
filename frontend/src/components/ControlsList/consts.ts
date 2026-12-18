export const CONTROLS: ReadonlyArray<{ keys: string; action: string }> = [
  { keys: 'W A S D', action: 'Mover' },
  { keys: 'Shift / Ctrl', action: 'Correr (gasta estamina)' },
  { keys: 'Mouse', action: 'Mirar — a bola vai para onde você mira' },
  { keys: 'Clique esquerdo (chão)', action: 'Receber / manchete' },
  { keys: 'E (segure e solte)', action: 'Levantar — quanto mais segura, mais alta a bola' },
  { keys: 'Clique direito (chão)', action: 'Peixinho' },
  { keys: 'Espaço (segure e solte)', action: 'Pular — quanto mais segura, mais alto' },
  { keys: 'Clique esquerdo (ar, segure)', action: 'Cortar ao soltar — quanto mais segura, mais forte' },
  { keys: 'Clique direito (ar)', action: 'Bloquear' },
  { keys: 'Clique esquerdo (saque)', action: '1º lança a bola, 2º saca' },
  { keys: 'ESC', action: 'Pausar / liberar o cursor' },
];

/** How charged moves and the rally pace work, shown under the list. */
export const CHARGE_NOTE =
  'O anel ao lado do seu jogador mostra a força. Mais força gasta mais estamina; cansado, você só carrega um pouco. Corte forte passa pelo bloqueio, e quem recebe cansado manda a bola torta. A cada toque o rally fica mais rápido.';
