import { Bot, UsersRound, Zap } from 'lucide-react';

/** What a guest can play right away. */
export const GUEST_FEATURES = [
  { icon: Zap, label: 'Partida rápida amistosa' },
  { icon: Bot, label: 'Treino com bots' },
  { icon: UsersRound, label: 'Party e sala privada' },
] as const;
