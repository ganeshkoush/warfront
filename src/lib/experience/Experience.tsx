'use client';

import { createContext, startTransition, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { settingsStore, effectiveMotion, liveMotion, detectLowEnd, type Settings, type MotionPref, type Quality } from './settings';
import { progressStore, BADGES, type Progress } from './progress';
import { play as playCue, setAmbient, type Cue } from './sound';

export type { Settings, MotionPref, QualityPref, Quality } from './settings';
export { effectiveMotion } from './settings';

export type Variant = 'rocket' | 'flyby' | 'wave' | 'armour' | 'orbit' | 'reel' | 'map';
export interface LaunchRequest {
  href: string;
  variant: Variant;
  title: string;
  kicker?: string;
}

export interface Toast {
  id: number;
  title: string;
  detail: string;
}

interface Ctx {
  settings: Settings;
  setSetting: <K extends keyof Settings>(k: K, v: Settings[K]) => void;
  /** true whenever motion is not `full` (OS preference or the visitor's setting) */
  reducedMotion: boolean;
  /** Effective motion level: full / reduced / off */
  motion: MotionPref;
  /** Effective render quality */
  quality: Quality;
  /** Bumped when the visitor changes the motion setting; used to rebuild page animations */
  motionGen: number;
  progress: Progress;
  discover: (kind: 'country' | 'tech' | 'era' | 'chapter', id: string, meta?: { label?: string; region?: string }) => void;
  recordGame: (id: string, score: number) => void;
  markCompared: () => void;
  resetProgress: () => void;
  play: (c: Cue) => void;
  toasts: Toast[];
  pushToast: (t: Omit<Toast, 'id'>) => void;
  dismissToast: (id: number) => void;
  launch: LaunchRequest | null;
  startLaunch: (r: LaunchRequest) => void;
  endLaunch: () => void;
}

const ExperienceCtx = createContext<Ctx | null>(null);

const mq = '(prefers-reduced-motion: reduce)';
const subscribeMotion = (cb: () => void) => {
  const m = window.matchMedia(mq);
  m.addEventListener('change', cb);
  return () => m.removeEventListener('change', cb);
};

export function ExperienceProvider({ children }: { children: React.ReactNode }) {
  const settings = useSyncExternalStore(settingsStore.subscribe, settingsStore.get, settingsStore.server);
  const progress = useSyncExternalStore(progressStore.subscribe, progressStore.get, progressStore.server);
  const osReduced = useSyncExternalStore(subscribeMotion, () => window.matchMedia(mq).matches, () => false);
  // Device check, applied as a transition: if it flips quality to low, React re-renders the
  // affected sections in small interruptible slices instead of one long blocking update.
  const [lowEnd, setLowEnd] = useState(false);
  useEffect(() => {
    const low = detectLowEnd();
    if (low) startTransition(() => setLowEnd(true));
  }, []);
  const motion = effectiveMotion(settings.motion, osReduced);
  const reducedMotion = motion !== 'full';
  const quality: Quality = settings.quality === 'auto' ? (lowEnd ? 'low' : 'high') : settings.quality;
  const [motionGen, setMotionGen] = useState(0);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [launch, setLaunch] = useState<LaunchRequest | null>(null);
  const toastId = useRef(0);
  const soundOn = useRef(settings.sound);
  useEffect(() => {
    soundOn.current = settings.sound;
  }, [settings.sound]);

  // Keep <html data-motion / data-quality> in sync for CSS and for effects that read it.
  useEffect(() => {
    // liveMotion() reads storage directly, so this is right even during hydration,
    // when `motion` above still holds the server default.
    document.documentElement.dataset.motion = liveMotion();
    document.documentElement.dataset.quality = quality;
  }, [motion, quality]);

  useEffect(() => {
    setAmbient(settings.sound && settings.ambient);
  }, [settings.sound, settings.ambient]);

  const play = useCallback((c: Cue) => {
    if (soundOn.current) playCue(c);
  }, []);

  const setSetting = useCallback(<K extends keyof Settings>(k: K, v: Settings[K]) => {
    settingsStore.set((cur) => ({ ...cur, [k]: v }));
    if (k === 'sound' && v === true) playCue('tick'); // confirms the toggle, and is a user gesture
    if (k === 'motion') {
      // Write the new level before the page remounts so every effect reads it.
      document.documentElement.dataset.motion = effectiveMotion(v as MotionPref, window.matchMedia(mq).matches);
      // (the store was updated just above, so liveMotion() agrees with this value)
      setMotionGen((g) => g + 1);
    }
  }, []);

  const pushToast = useCallback(
    (t: Omit<Toast, 'id'>) => {
      const id = ++toastId.current;
      setToasts((cur) => [...cur.slice(-2), { ...t, id }]);
      play('achievement');
      window.setTimeout(() => setToasts((cur) => cur.filter((x) => x.id !== id)), 5200);
    },
    [play],
  );
  const dismissToast = useCallback((id: number) => setToasts((cur) => cur.filter((x) => x.id !== id)), []);

  /** Applies a progress update, then announces newly earned badges. */
  const commit = useCallback(
    (update: (p: Progress) => Progress, announce?: { title: string; detail: string }) => {
      const before = progressStore.get();
      const next = update(before);
      if (next === before) return;
      const earned = BADGES.filter((b) => !before.badges.includes(b.id) && b.test(next));
      progressStore.set({ ...next, badges: [...next.badges, ...earned.map((b) => b.id)] });
      if (announce) pushToast(announce);
      earned
        .filter((b) => !(announce && announce.title.toLowerCase() === b.title.toLowerCase()))
        .forEach((b) => pushToast({ title: b.title, detail: `Badge unlocked — ${b.detail}` }));
    },
    [pushToast],
  );

  const discover = useCallback<Ctx['discover']>(
    (kind, id, meta) => {
      const key = ({ country: 'countries', tech: 'tech', era: 'eras', chapter: 'chapters' } as const)[kind];
      commit(
        (p) => {
          if (p[key].includes(id)) return p;
          const n = { ...p, [key]: [...p[key], id] };
          if (kind === 'country' && meta?.region) n.regions = { ...p.regions, [id]: meta.region };
          return n;
        },
        kind === 'country' && meta?.label && meta.region
          ? { title: `${meta.region} explorer`, detail: `${meta.label} discovered` }
          : undefined,
      );
    },
    [commit],
  );

  const recordGame = useCallback<Ctx['recordGame']>(
    (id, score) => commit((p) => (p.games[id] !== undefined && p.games[id] >= score ? p : { ...p, games: { ...p.games, [id]: score } })),
    [commit],
  );
  const markCompared = useCallback(() => commit((p) => (p.compared ? p : { ...p, compared: true })), [commit]);
  const resetProgress = useCallback(() => progressStore.set({ ...progressStore.server() }), []);

  const startLaunch = useCallback((r: LaunchRequest) => setLaunch(r), []);
  const endLaunch = useCallback(() => setLaunch(null), []);

  const value = useMemo<Ctx>(
    () => ({
      settings,
      setSetting,
      reducedMotion,
      motion,
      quality,
      motionGen,
      progress,
      discover,
      recordGame,
      markCompared,
      resetProgress,
      play,
      toasts,
      pushToast,
      dismissToast,
      launch,
      startLaunch,
      endLaunch,
    }),
    [settings, setSetting, reducedMotion, motion, quality, motionGen, progress, discover, recordGame, markCompared, resetProgress, play, toasts, pushToast, dismissToast, launch, startLaunch, endLaunch],
  );

  return <ExperienceCtx.Provider value={value}>{children}</ExperienceCtx.Provider>;
}

export function useExperience(): Ctx {
  const c = useContext(ExperienceCtx);
  if (!c) throw new Error('useExperience outside provider');
  return c;
}
