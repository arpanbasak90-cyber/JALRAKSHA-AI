import { useCallback, useEffect, useReducer, useRef } from 'react';
import { DEMO_TIMING } from './config';
import {
  createInitialState,
  demoReducer,
  isRunningPhase,
  type DemoState,
} from './stateMachine';

export interface UseDemoSimulationResult {
  state: DemoState;
  start: () => void;
  pause: () => void;
  resume: () => void;
  restart: () => void;
  isRunning: boolean;
}

/**
 * Controlled single-timer React hook wrapping the finite state machine.
 *
 * Guarantees:
 * - At most one `setInterval` exists at any moment (guarded by timerRef).
 * - Cleans up interval immediately on pause, idle, unmount, or StrictMode remount.
 * - Uses monotonic `performance.now()` delta tracking anchored only while running,
 *   so pausing freezes elapsedMs, sensor readings, and graph points exactly.
 */
export function useDemoSimulation(): UseDemoSimulationResult {
  const [state, dispatch] = useReducer(demoReducer, undefined, createInitialState);
  const timerRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number | null>(null);

  const isRunning = isRunningPhase(state);

  const clearActiveTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    lastFrameTimeRef.current = null;
  }, []);

  useEffect(() => {
    // Always clear any previous timer before deciding to start a new one.
    clearActiveTimer();

    if (!isRunning) {
      return undefined;
    }

    lastFrameTimeRef.current = performance.now();

    timerRef.current = window.setInterval(() => {
      const now = performance.now();
      const prev = lastFrameTimeRef.current ?? now;
      lastFrameTimeRef.current = now;

      const deltaMs = now - prev;
      if (deltaMs > 0) {
        dispatch({ type: 'TICK', deltaMs });
      }
    }, DEMO_TIMING.TICK_INTERVAL_MS);

    return clearActiveTimer;
  }, [isRunning, clearActiveTimer]);

  const start = useCallback(() => {
    dispatch({ type: 'START' });
  }, []);

  const pause = useCallback(() => {
    clearActiveTimer();
    dispatch({ type: 'PAUSE' });
  }, [clearActiveTimer]);

  const resume = useCallback(() => {
    dispatch({ type: 'RESUME' });
  }, []);

  const restart = useCallback(() => {
    // Immediately clear existing interval & reset anchor before starting a fresh run.
    clearActiveTimer();
    dispatch({ type: 'RESTART' });
  }, [clearActiveTimer]);

  return {
    state,
    start,
    pause,
    resume,
    restart,
    isRunning,
  };
}
