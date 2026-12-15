export const CONTROLS: ReadonlyArray<{ keys: string; action: string }> = [
  { keys: 'W A S D', action: 'Mover' },
  { keys: 'Shift / Ctrl', action: 'Correr (gasta estamina)' },
  { keys: 'Mouse', action: 'Mirar — a bola vai para onde você mira' },
  { keys: 'Clique esquerdo (chão)', action: 'Receber / manchete' },
  { keys: 'Clique direito (chão)', action: 'Peixinho' },
  { keys: 'Espaço (segure)', action: 'Pular (segurar = pulo mais alto)' },
  { keys: 'Clique esquerdo (ar)', action: 'Cortar' },
  { keys: 'Clique direito (ar)', action: 'Bloquear' },
  { keys: 'Clique esquerdo (saque)', action: '1º lança a bola, 2º saca' },
  { keys: 'ESC', action: 'Pausar / liberar o cursor' },
];
