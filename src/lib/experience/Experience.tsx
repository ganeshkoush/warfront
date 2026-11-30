'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createStore } from './store';
import { progressStore, BADGES, type Progress } from './progress';
import { play as playCue, setAmbient, type Cue } from './sound';

export interface Settings {
  /** UI sound effects — off until the visitor opts in */
  sound: boolean;
  /** Quiet ambient drone — separate opt-in */
  ambient: boolean;
  /** Custom cursor on fine-pointer devices */
  cursor: boolean;
  /** Full cinematic chapter transitions (also off when the OS asks for reduced motion) */
  cinematic: boolean;
}

const DEFAULT_SETTINGS: Settings = { sound: false, ambient: false, cursor: true, cinematic: true };
const settingsStore = createStore<Settings>('warfront:settings:v1', DEFAULT_SETTINGS, (v) => {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<Settings>;
  return {
    sound: o.sound === true,
    ambient: o.ambient === true,
    cursor: o.cursor !== false,
    cinematic: o.cinematic !== false,
  };
});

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
  reducedMotion: boolean;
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
  const reducedMotion = useSyncExternalStore(subscribeMotion, () => window.matchMedia(mq).matches, () => false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [launch, setLaunch] = useState<LaunchRequest | null>(null);
  const toastId = useRef(0);
  const soundOn = useRef(settings.sound);
  useEffect(() => {
    soundOn.current = settings.sound;
  }, [settings.sound]);

  useEffect(() => {
    setAmbient(settings.sound && settings.ambient);
  }, [settings.sound, settings.ambient]);

  const play = useCallback((c: Cue) => {
    if (soundOn.current) playCue(c);
  }, []);

  const setSetting = useCallback(<K extends keyof Settings>(k: K, v: Settings[K]) => {
    settingsStore.set((cur) => ({ ...cur, [k]: v }));
    if (k === 'sound' && v === true) playCue('tick'); // confirms the toggle, and is a user gesture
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
    [settings, setSetting, reducedMotion, progress, discover, recordGame, markCompared, resetProgress, play, toasts, pushToast, dismissToast, launch, startLaunch, endLaunch],
  );

  return <ExperienceCtx.Provider value={value}>{children}</ExperienceCtx.Provider>;
}

export function useExperience(): Ctx {
  const c = useContext(ExperienceCtx);
  if (!c) throw new Error('useExperience outside provider');
  return c;
}
