'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { formatClock } from '../format';
import { useToast } from './ToastProvider';

const TICK_MS = 500;
const MS_PER_MINUTE = 60_000;
const APP_TITLE = 'Throughline';

interface FocusSession {
  readonly initiativeId: string;
  readonly totalMs: number;
  readonly elapsedBeforeMs: number;
  /** Epoch ms when the clock last started running; null while paused. */
  readonly startedAt: number | null;
}

interface FocusApi {
  session: FocusSession | null;
  elapsedMs: number;
  remainingMs: number;
  running: boolean;
  /** Returns false when a different initiative is already being timed. */
  start(initiativeId: string, minutes: number): boolean;
  togglePause(): void;
  /** Stops the timer and returns what was worked, in whole minutes (at least one). */
  finish(): { initiativeId: string; minutes: number } | null;
  cancel(): void;
}

const idle: FocusApi = {
  session: null, elapsedMs: 0, remainingMs: 0, running: false,
  start: () => false, togglePause: () => undefined, finish: () => null, cancel: () => undefined,
};
const FocusContext = createContext<FocusApi>(idle);

function playChime(context: AudioContext | null): void {
  if (!context) return;
  try {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = 660;
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.25, context.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.9);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 1);
  } catch {
    /* sound is a nicety */
  }
}

export function FocusProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [session, setSession] = useState<FocusSession | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const audio = useRef<AudioContext | null>(null);
  const announced = useRef(false);

  const elapsedMs = session ? session.elapsedBeforeMs + (session.startedAt === null ? 0 : now - session.startedAt) : 0;
  const remainingMs = session ? session.totalMs - elapsedMs : 0;

  useEffect(() => {
    if (!session) return undefined;
    const id = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(id);
  }, [session]);

  useEffect(() => {
    if (!session) {
      document.title = APP_TITLE;
      return;
    }
    document.title = `${remainingMs < 0 ? '+' : ''}${formatClock(Math.abs(remainingMs))} · ${APP_TITLE}`;
    if (remainingMs <= 0 && !announced.current) {
      announced.current = true;
      toast.show('Time is up. Finish and log it when you are ready.');
      playChime(audio.current);
    }
  }, [session, remainingMs, toast]);

  const release = useCallback(() => {
    void audio.current?.close().catch(() => undefined);
    audio.current = null;
    announced.current = false;
    setSession(null);
  }, []);

  const api = useMemo<FocusApi>(() => ({
    session, elapsedMs, remainingMs, running: session?.startedAt != null,
    start(initiativeId, minutes) {
      if (session) return session.initiativeId === initiativeId;
      try { audio.current = new AudioContext(); } catch { audio.current = null; }
      announced.current = false;
      setNow(Date.now());
      setSession({ initiativeId, totalMs: minutes * MS_PER_MINUTE, elapsedBeforeMs: 0, startedAt: Date.now() });
      return true;
    },
    togglePause() {
      setSession((current) => {
        if (!current) return current;
        const at = Date.now();
        return current.startedAt === null
          ? { ...current, startedAt: at }
          : { ...current, elapsedBeforeMs: current.elapsedBeforeMs + (at - current.startedAt), startedAt: null };
      });
    },
    finish() {
      if (!session) return null;
      const result = { initiativeId: session.initiativeId, minutes: Math.max(1, Math.round(elapsedMs / MS_PER_MINUTE)) };
      release();
      return result;
    },
    cancel: release,
  }), [session, elapsedMs, remainingMs, release]);

  return <FocusContext.Provider value={api}>{children}</FocusContext.Provider>;
}

export const useFocus = (): FocusApi => useContext(FocusContext);
