import { ArrowDownRight, ArrowUpFromDot, BrickWall, Flame, Hand, Volleyball } from 'lucide-react';

import type { TutorialLesson } from './types';

/** The lesson panel, labelled by whichever tab is selected. */
export const TUTORIAL_PANEL_ID = 'tutorial-lesson';

export const TUTORIAL_INTRO =
  'Mova com W A S D e mire com o mouse: o anel branco no chão marca para onde vai o seu próximo toque. ' +
  'Cada time tem até 3 toques, e ninguém toca duas vezes seguidas.';

/** The fundamentals in the order a rally uses them. */
export const TUTORIAL_LESSONS: readonly TutorialLesson[] = [
  {
    id: 'serve',
    title: 'Saque',
    icon: Volleyball,
    summary: 'Começa cada ponto. Quem saca fica atrás da linha de fundo, e o saque não pode ser bloqueado.',
    moves: [
      { keys: ['Clique esquerdo'], text: 'Lança a bola para cima.' },
      { keys: ['Clique esquerdo'], text: 'De novo, ainda no chão: saque alto e seguro, que cai onde você mira.' },
      { keys: ['Espaço', 'Clique esquerdo'], text: 'Ou pule e clique no ar: saque viagem, rápido e forte.' },
    ],
    tip:
      'No saque viagem, mire no fundo da quadra: mirando perto da rede, a bola para nela. ' +
      'Saque que não passa a rede ou cai fora, ou bola lançada que cai sem você sacar, é ponto do outro time.',
  },
  {
    id: 'receive',
    title: 'Recepção',
    icon: Hand,
    summary: 'O primeiro toque do seu time: segura o saque ou o ataque adversário e manda a bola alta para um colega.',
    moves: [
      {
        keys: ['W A S D'],
        text: 'Corra até o alvo no chão: ele marca onde a bola vai cair e fecha conforme ela chega.',
      },
      { keys: ['Mouse'], text: 'Mire num colega perto da rede.' },
      {
        keys: ['Clique esquerdo'],
        text: 'No chão, com a bola chegando à sua frente: manchete. A bola sobe alta até a mira.',
      },
    ],
    tip:
      'Clique um instante antes da bola chegar: a manchete fica ativa só por um momento. ' +
      'Segurando Shift ou Ctrl você corre, gastando estamina.',
  },
  {
    id: 'dive',
    title: 'Peixinho',
    icon: ArrowDownRight,
    summary: 'Para a bola que você não alcança andando: um mergulho rápido que salva a bola baixa.',
    moves: [
      { keys: ['W A S D', 'Clique direito'], text: 'No chão: mergulha para onde você anda (parado, para a frente).' },
      { keys: ['Mouse'], text: 'A bola sobe mais baixa e mais curta que na manchete: mire num colega perto de você.' },
    ],
    tip: 'Gasta bastante estamina e você leva um instante para levantar. Com a estamina baixa, o peixinho não sai.',
  },
  {
    id: 'set',
    title: 'Levantamento',
    icon: ArrowUpFromDot,
    summary: 'O segundo toque: deixa a bola no alto, perto da rede, para um colega cortar.',
    moves: [
      { keys: ['W A S D'], text: 'Fique embaixo da bola que veio da recepção.' },
      { keys: ['Mouse'], text: 'Mire a um ou dois passos da rede, na frente de quem vai atacar.' },
      { keys: ['Clique esquerdo'], text: 'No chão: é a mesma manchete da recepção, só muda a mira.' },
    ],
    tip:
      'Quem levanta não corta em seguida, porque ninguém toca duas vezes seguidas. ' +
      'Quanto mais longe a mira, mais alta a bola sobe, e mais tempo o atacante tem para chegar.',
  },
  {
    id: 'block',
    title: 'Bloqueio',
    icon: BrickWall,
    summary: 'Uma parede na rede contra o corte adversário. Não conta como toque: depois dele, seu time ainda tem 3.',
    moves: [
      {
        keys: ['W A S D'],
        text: 'Fique colado na rede, na frente de quem vai atacar. Um anel vermelho com "!" mostra onde o corte vai cair.',
      },
      { keys: ['Espaço'], text: 'Pule junto com o atacante.' },
      { keys: ['Clique direito'], text: 'No ar: ergue as mãos por quase um segundo.' },
    ],
    tip:
      'Bola no meio das mãos volta direto para o chão deles; na ponta, ela sobe e continua no seu lado. ' +
      'Saque não pode ser bloqueado.',
  },
  {
    id: 'spike',
    title: 'Corte',
    icon: Flame,
    summary: 'O ataque: uma bola rápida e forte, de cima para baixo, no chão do adversário.',
    moves: [
      { keys: ['W A S D'], text: 'Corra para a bola levantada perto da rede.' },
      { keys: ['Espaço'], text: 'Pule. Segurando a tecla, você pula mais alto.' },
      { keys: ['Clique esquerdo'], text: 'No ar, com a bola acima e à sua frente: corta.' },
      { keys: ['Mouse'], text: 'Mire num espaço vazio da defesa: a bola vai reta e rápida até lá.' },
    ],
    tip:
      'É um clique por pulo: acerte o tempo da bola chegando no alto do seu pulo. ' + 'Pular e cortar gastam estamina.',
  },
];
