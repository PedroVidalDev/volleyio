/** Short on purpose: each pair is one line in a two-column grid. */
export const CONTROLS: ReadonlyArray<{ keys: string; action: string }> = [
  { keys: 'W A S D', action: 'Mover' },
  { keys: 'Shift', action: 'Correr' },
  { keys: 'Mouse', action: 'Mirar' },
  { keys: 'Espaço', action: 'Pular' },
  { keys: 'Clique esq.', action: 'Receber' },
  { keys: 'Clique dir.', action: 'Peixinho' },
  { keys: 'No ar: esq.', action: 'Cortar' },
  { keys: 'No ar: dir.', action: 'Bloquear' },
  { keys: 'No saque: esq.', action: 'Sacar' },
  { keys: 'E', action: 'Levantar' },
  { keys: 'F5', action: 'Esconder a mira' },
  { keys: 'ESC', action: 'Pausar' },
];

/** How charged moves, the serve and the rally pace work. */
export const CONTROL_TIPS: ReadonlyArray<{ title: string; text: string }> = [
  {
    title: 'Força',
    text: 'segure e solte Espaço (pulo) ou o clique no ar (corte). O anel mostra a carga; mais força gasta mais estamina.',
  },
  { title: 'Levantar', text: 'um toque em E manda a bola alta; segurando, ela sai baixa e rápida.' },
  {
    title: 'Sacar',
    text: 'o 1º clique lança, o 2º bate com a bola na cintura (no pulo, acima da cabeça). Cedo sai longa, tarde cai curta.',
  },
  {
    title: 'Defender',
    text: 'o saque adversário só pode ser recebido. Bloqueio na hora certa devolve até o corte mais forte. Cansado, o passe sai torto.',
  },
  { title: 'Rally', text: 'a bola fica um pouco mais rápida a cada toque.' },
];
