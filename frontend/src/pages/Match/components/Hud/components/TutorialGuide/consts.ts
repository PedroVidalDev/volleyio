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
    title: 'Pule',
    moves: [{ keys: ['Espaço'], text: 'para pular' }],
    hints: {},
  },
  {
    label: 'Saque',
    title: 'Saque',
    goal: 'Faça a bola cair dentro da quadra laranja.',
    moves: [
      { keys: ['Clique esquerdo'], text: 'lança a bola para cima' },
      { keys: ['Clique esquerdo'], text: 'de novo, quando ela descer: a bola vai para onde você mira' },
    ],
    hints: {
      [TutorialMiss.ServeFault]:
        'Não valeu: a bola tem que passar a rede e cair dentro da quadra laranja. Mire no meio dela.',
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
      { keys: ['Clique esquerdo'], text: 'quando a bola chegar' },
    ],
    hints: {
      [TutorialMiss.Dropped]: 'A bola caiu. Clique quando ela estiver chegando em você.',
      [TutorialMiss.SetTooFar]: 'Mire mais perto da rede, na faixa amarela do seu lado.',
      [TutorialMiss.WrongTouch]: 'Levante com os pés no chão: só o clique esquerdo, sem pular.',
    },
  },
  {
    label: 'Bloqueio',
    title: 'Bloqueio',
    goal: 'O atacante laranja vai cortar: pare a bola na rede.',
    moves: [
      { keys: ['A ou D'], text: 'fique na frente do atacante' },
      { keys: ['Espaço', 'Clique direito'], text: 'pule junto com ele e bloqueie no alto' },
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
      { keys: ['Espaço', 'Clique esquerdo'], text: 'pule e bata no alto, mirando na quadra laranja' },
    ],
    hints: {
      [TutorialMiss.Dropped]: 'Pule um pouco antes de a bola chegar e clique no alto.',
      [TutorialMiss.WrongTouch]: 'Para cortar, pule antes de clicar.',
    },
  },
];
