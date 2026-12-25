export const CONTROLS: ReadonlyArray<{ keys: string; action: string }> = [
  { keys: 'W A S D', action: 'Mover' },
  { keys: 'Shift / Ctrl', action: 'Correr (gasta estamina)' },
  { keys: 'Mouse', action: 'Mirar — a bola vai para onde você mira' },
  { keys: 'Clique esquerdo (chão)', action: 'Receber / manchete' },
  { keys: 'E (toque ou segure)', action: 'Levantar — um toque manda a bola alta; segurando, ela sai baixa e rápida' },
  { keys: 'Clique direito (chão)', action: 'Peixinho' },
  { keys: 'Espaço (segure e solte)', action: 'Pular — quanto mais segura, mais alto' },
  { keys: 'Clique esquerdo (ar, segure)', action: 'Cortar ao soltar — quanto mais segura, mais forte' },
  { keys: 'Clique direito (ar)', action: 'Bloquear' },
  {
    keys: 'Clique esquerdo (saque)',
    action:
      '1º lança a bola, 2º saca na hora certa: bola na cintura (no pulo, acima da cabeça). Cedo sai longa, tarde cai curta',
  },
  { keys: 'F5', action: 'Esconder / mostrar a mira (a previsão de onde a bola cai continua)' },
  { keys: 'ESC', action: 'Pausar / liberar o cursor' },
];

/** How charged moves, the serve and the rally pace work, shown under the list. */
export const CHARGE_NOTE =
  'O anel ao lado do seu jogador mostra a força. Mais força gasta mais estamina; cansado, você só carrega um pouco. Corte forte passa pela ponta das mãos do bloqueio, mas um bloqueio bem colocado e na hora certa devolve até o mais forte. Quem recebe cansado manda a bola torta. O saque adversário só pode ser recebido, nunca cortado ou bloqueado. A cada toque o rally fica um pouco mais rápido.';
