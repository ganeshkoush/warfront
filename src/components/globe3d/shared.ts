/** Light types and constants shared by the tour (main bundle) and the 3D scene (lazy chunk). */
export interface View {
  lat: number;
  lon: number;
  dist: number;
}
export interface TourState {
  /** 0..1 while the tour is pinned, null otherwise */
  progress: number | null;
}
export const OVERVIEW_DIST = 4.6;
export const FOCUS_DIST = 2.9;
