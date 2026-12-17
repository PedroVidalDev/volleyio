export type SoundName =
  | 'bump'
  | 'spike'
  | 'block'
  | 'dig'
  | 'dive'
  | 'jump'
  | 'serve'
  | 'net'
  | 'ground'
  | 'whistle'
  | 'whistleShort'
  | 'pointWon'
  | 'pointLost'
  | 'victory'
  | 'defeat'
  | 'stamina'
  | 'rankUp'
  | 'rankDown';

/** Volumes in 0..1; `muted` silences everything without losing the levels. */
export interface AudioMix {
  master: number;
  music: number;
  sfx: number;
  muted: boolean;
}

/** Schedules one procedural sound at time `t` (AudioContext seconds) into `out`. */
export type Synth = (ctx: AudioContext, out: AudioNode, t: number) => void;
