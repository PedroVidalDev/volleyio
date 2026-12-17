export interface RankChangeStageProps {
  /** Rank points before and after the match (in different divisions). */
  from: number;
  to: number;
  onClose: () => void;
}

/** Both scenes show the old badge giving way to the new one. */
export interface RankSceneProps {
  from: number;
  to: number;
}
