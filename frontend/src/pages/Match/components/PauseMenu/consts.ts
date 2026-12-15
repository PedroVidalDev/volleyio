import type { MatchMode } from '../../types';

export const PAUSE_COPY: Record<MatchMode, { title: string; intro: string; paused: string; exit: string }> = {
  training: {
    title: 'Treino com Bots',
    intro: 'Você e seus bots aliados (Azul) contra um time de bots (Laranja). Clique em jogar para capturar o mouse.',
    paused: 'O treino fica congelado enquanto o menu estiver aberto.',
    exit: 'Sair para o lobby',
  },
  private: {
    title: 'Partida privada',
    intro: 'Seus amigos e os bots estão em quadra. Clique em jogar para capturar o mouse.',
    paused: 'A partida continua rolando enquanto o menu estiver aberto — volte rápido!',
    exit: 'Sair da sala',
  },
  public: {
    title: 'Partida rápida',
    intro: 'Jogadores online e bots estão em quadra. Clique em jogar para capturar o mouse.',
    paused: 'A partida continua rolando enquanto o menu estiver aberto — volte rápido!',
    exit: 'Sair da partida',
  },
};
