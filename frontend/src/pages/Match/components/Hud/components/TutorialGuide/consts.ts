import { TutorialMiss } from '@volleyio/shared';

import type { TutorialStepCopy } from './types';

/** Indexed by TutorialStep. */
export const TUTORIAL_STEPS: readonly TutorialStepCopy[] = [
  {
    label: 'Andar',
    title: 'Ande pela quadra',
    moves: [
      { keys: ['W A S D'], text: 'para andar' },
      { keys: ['Mouse'], text: 'para olhar e mirar' },
    ],
    hints: {},
  },
  {
    label: 'Correr',
    title: 'Dê uma corrida',
    moves: [{ keys: ['Shift', 'W A S D'], text: 'segure Shift enquanto anda para correr (gasta estamina)' }],
    hints: {},
  },
  {
    label: 'Pular',
    title: 'Pule alto',
    goal: 'Quanto mais tempo você segura, mais alto o pulo (e mais estamina gasta).',
    moves: [{ keys: ['Espaço'], text: 'segure até o anel ao lado do jogador encher e solte para pular' }],
    hints: {
      [TutorialMiss.WeakJump]: 'Pulo baixo! Segure o Espaço por mais tempo antes de soltar.',
    },
  },
  {
    label: 'Saque',
    title: 'Saque',
    goal: 'Faça a bola cair dentro da quadra laranja.',
    moves: [
      { keys: ['Clique esquerdo'], text: 'lança a bola para cima' },
      {
        keys: ['Clique esquerdo'],
        text: 'de novo, com a bola na altura da cintura: ela vai para onde você mira (cedo sai longa, tarde cai curta)',
      },
    ],
    hints: {
      [TutorialMiss.ServeFault]:
        'Não valeu: a bola tem que passar a rede e cair dentro da quadra laranja. Mire no meio dela e bata com a bola na cintura: cedo ela sai longa, tarde cai curta.',
    },
  },
  {
    label: 'Recepção',
    title: 'Recepção',
    goal: 'Lá vem o saque adversário!',
    moves: [
      { keys: ['W A S D'], text: 'vá até o alvo amarelo, onde a bola vai cair' },
      { keys: ['Clique esquerdo'], text: 'quando ela chegar: manchete' },
    ],
    hints: {
      [TutorialMiss.Dropped]: 'A bola caiu. Fique em cima do alvo amarelo e clique um instante antes de ela chegar.',
    },
  },
  {
    label: 'Peixinho',
    title: 'Peixinho',
    goal: 'A bola vem baixa e longe: andando não dá tempo.',
    moves: [{ keys: ['A ou D', 'Clique direito'], text: 'mergulhe na direção da bola' }],
    hints: {
      [TutorialMiss.Dropped]: 'Não deu! Mergulhe assim que vir para onde a bola vai.',
      [TutorialMiss.WrongTouch]: 'Isso foi uma manchete: mergulhe com o clique direito.',
    },
  },
  {
    label: 'Levantamento',
    title: 'Levantamento',
    goal: 'Um colega passou a bola para você: levante para o ataque.',
    moves: [
      { keys: ['Mouse'], text: 'mire na faixa amarela, perto da rede' },
      { keys: ['E'], text: 'toque quando a bola chegar (segurando antes, ela sai baixa e rápida)' },
    ],
    hints: {
      [TutorialMiss.Dropped]: 'A bola caiu. Toque E quando ela chegar em você.',
      [TutorialMiss.SetTooFar]: 'Mire mais perto da rede, na faixa amarela do seu lado.',
      [TutorialMiss.WrongTouch]: 'Isso não foi um levantamento: use a tecla E, com os pés no chão.',
    },
  },
  {
    label: 'Bloqueio',
    title: 'Bloqueio',
    goal: 'O atacante laranja vai cortar: pare a bola na rede.',
    moves: [
      { keys: ['A ou D'], text: 'fique na frente do atacante' },
      { keys: ['Espaço', 'Clique direito'], text: 'solte o pulo junto com ele e bloqueie no alto' },
    ],
    hints: {
      [TutorialMiss.Dropped]: 'Passou! Pule quando o atacante pular e clique direito no ar.',
      [TutorialMiss.WrongTouch]: 'Bloqueio é no ar: pule e use o clique direito, colado na rede.',
    },
  },
  {
    label: 'Corte',
    title: 'Corte',
    goal: 'Levantaram para você: finalize o ataque.',
    moves: [
      { keys: ['W A S D'], text: 'corra até a bola' },
      { keys: ['Espaço'], text: 'segure e solte para pular' },
      { keys: ['Clique esquerdo'], text: 'no ar, segure e solte quando a bola chegar: mais tempo, corte mais forte' },
    ],
    hints: {
      [TutorialMiss.Dropped]: 'Pule um pouco antes de a bola chegar, segure o clique e solte no alto.',
      [TutorialMiss.WrongTouch]: 'Para cortar, pule antes: o clique no ar é o corte.',
    },
  },
];
