/** Props every simulation receives from the hub. */
export interface GameProps {
  /** seed for this round's content (the daily challenge passes the date's seed) */
  seed: number;
  /** set when playing as the daily challenge, e.g. "daily:2026-11-30" */
  daily?: string;
  onExit: () => void;
  /** restart with a new seed */
  onAgain: () => void;
}
