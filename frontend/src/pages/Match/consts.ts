import { PointReason, Team } from '@volleyio/shared';
import type { MatchMode } from './types';

export const TEAM_LABEL: Record<number, string> = {
  [Team.A]: 'Azul',
  [Team.B]: 'Laranja',
};

export const TEAM_TEXT_CLASS: Record<number, string> = {
  [Team.A]: 'text-team-a',
  [Team.B]: 'text-team-b',
};

export const POINT_REASON_LABEL: Record<number, string> = {
  [PointReason.None]: '',
  [PointReason.BallIn]: 'Bola no chão',
  [PointReason.BallOut]: 'Bola fora',
  [PointReason.AntennaOut]: 'Bola por fora da antena',
  [PointReason.FourTouches]: 'Quatro toques',
  [PointReason.DoubleTouch]: 'Dois toques seguidos',
  [PointReason.ServeFault]: 'Erro de saque',
};

export const CANVAS_CAMERA = { fov: 70, near: 0.1, far: 220, position: [0, 6, -16] as [number, number, number] };
export const CANVAS_DPR: [number, number] = [1, 2];
export const CANVAS_GL = { antialias: true, powerPreference: 'high-performance' as const };

export const CONNECTING_LABEL: Record<MatchMode, string> = {
  training: 'Criando sala de treino…',
  private: 'Entrando na partida…',
  public: 'Entrando na partida rápida…',
};
