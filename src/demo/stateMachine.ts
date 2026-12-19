import {
  DEMO_TIMING,
  SENSOR_ORDER,
  SENSOR_SPECS,
  type DemoPhase,
  type SensorKey,
  type SensorReading,
  type SensorValues,
} from './config.ts';

export interface DemoState {
  phase: DemoPhase;
  isPaused: boolean;
  /** Elapsed simulation clock in ms. Strictly frozen on PAUSE and IDLE. */
  elapsedMs: number;
  /** Exact timestamp in ms of the last appended history sample. */
  lastSampleMs: number;
  /** Current live sensor reading (single source of truth for cards, gauge, tank). */
  currentReading: SensorReading;
  /** Full 0–30s purification curve + bounded rolling clean-water tail. */
  history: SensorReading[];
  /** Monotonic counter incremented on RESTART to allow chart animations/keys to reset cleanly. */
  runId: number;
}

export type DemoAction =
  | { type: 'START' }
  | { type: 'PAUSE' }
  | { type: 'RESUME' }
  | { type: 'RESTART' }
  | { type: 'TICK'; deltaMs: number };

/**
 * Smooth cubic ease-in-out curve mapping progress u ∈ [0, 1] -> [0, 1].
 * Ensures visible gradual acceleration and gentle settling with zero jumps.
 */
export function easeInOutCubic(u: number): number {
  const t = Math.max(0, Math.min(1, u));
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Deterministic multi-harmonic micro-fluctuation in [-1, 1].
 * Uses pure trigonometric waves keyed to elapsed simulation time so every
 * demonstration restart is 100% repeatable and free of wild random jumps.
 */
function deterministicWave(elapsedSec: number, key: SensorKey): number {
  const phaseOffsets: Record<SensorKey, [number, number, number]> = {
    ph: [0.3, 1.7, 2.9],
    tds: [1.1, 0.4, 3.8],
    turbidity: [2.2, 1.3, 0.7],
    temperature: [0.8, 2.6, 1.9],
  };
  const [p1, p2, p3] = phaseOffsets[key];
  const wave =
    0.55 * Math.sin(elapsedSec * 1.45 + p1) +
    0.3 * Math.sin(elapsedSec * 2.75 + p2) +
    0.15 * Math.sin(elapsedSec * 4.1 + p3);
  return Math.max(-1, Math.min(1, wave));
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Determine the exact state-machine phase from elapsed simulation time.
 */
export function resolvePhaseForElapsed(elapsedMs: number): Exclude<DemoPhase, 'IDLE'> {
  if (elapsedMs < DEMO_TIMING.DIRTY_HOLD_MS) {
    return 'DIRTY_HOLD';
  }
  if (elapsedMs < DEMO_TIMING.TOTAL_TO_CLEAN_MS) {
    return 'TRANSITIONING';
  }
  return 'CLEAN_WATER';
}

/**
 * Compute normalized transition progress ∈ [0, 1] for Stage 2 (5s -> 30s).
 */
export function getTransitionProgress(elapsedMs: number): number {
  if (elapsedMs <= DEMO_TIMING.DIRTY_HOLD_MS) return 0;
  if (elapsedMs >= DEMO_TIMING.TOTAL_TO_CLEAN_MS) return 1;
  return (elapsedMs - DEMO_TIMING.DIRTY_HOLD_MS) / DEMO_TIMING.TRANSITION_MS;
}

/**
 * Compute overall demonstration progress ∈ [0, 1] from 0s -> 30s.
 */
export function getOverallProgress(elapsedMs: number): number {
  return Math.max(0, Math.min(1, elapsedMs / DEMO_TIMING.TOTAL_TO_CLEAN_MS));
}

/**
 * Pure, deterministic reading generator keyed strictly to `elapsedMs`.
 */
export function computeReadingAtElapsed(
  elapsedMs: number,
  explicitPhase?: DemoPhase
): SensorReading {
  const safeMs = Math.max(0, elapsedMs);
  const phase = explicitPhase ?? resolvePhaseForElapsed(safeMs);
  const elapsedSec = safeMs / 1000;
  const rawProgress = getTransitionProgress(safeMs);
  const easedProgress = easeInOutCubic(rawProgress);

  const values: SensorValues = {
    ph: 0,
    tds: 0,
    turbidity: 0,
    temperature: 0,
  };

  for (const key of SENSOR_ORDER) {
    const spec = SENSOR_SPECS[key];
    const baseValue =
      spec.dirtyTarget + (spec.cleanTarget - spec.dirtyTarget) * easedProgress;

    // Slight continuous fluctuations around the curve, tapering smoothly from dirtyJitter to cleanJitter.
    const jitterAmp =
      spec.dirtyJitter + (spec.cleanJitter - spec.dirtyJitter) * easedProgress;

    // During transition, use a modest extra realistic ripple (up to +25%) that fades completely at t=30s.
    const transitionRippleBoost =
      phase === 'TRANSITIONING' ? 1 + 0.25 * Math.sin(rawProgress * Math.PI) : 1;

    const fluctuated =
      baseValue + deterministicWave(elapsedSec, key) * jitterAmp * transitionRippleBoost;

    // Guard against unphysical values (e.g. negative turbidity or TDS).
    const clamped =
      key === 'turbidity'
        ? Math.max(0.8, fluctuated)
        : key === 'tds'
          ? Math.max(120, fluctuated)
          : fluctuated;

    values[key] = roundTo(clamped, spec.decimals);
  }

  return {
    ...values,
    elapsedMs: safeMs,
    timeSec: roundTo(elapsedSec, 1),
    phase,
  };
}

/**
 * Compute a realistic 0–100 Water Quality Index directly from the live reading.
 */
export function computeWaterQualityIndex(reading: SensorValues): number {
  const normalizePenalty = (val: number, clean: number, dirty: number): number => {
    const span = Math.abs(dirty - clean);
    if (span === 0) return 0;
    const dist = Math.abs(val - clean);
    return Math.max(0, Math.min(1, dist / span));
  };

  const phScore = 1 - normalizePenalty(reading.ph, 7.2, 5.2);
  const tdsScore = 1 - normalizePenalty(reading.tds, 180, 1200);
  const turbScore = 1 - normalizePenalty(reading.turbidity, 1.5, 450);
  const tempScore = 1 - normalizePenalty(reading.temperature, 25, 29);

  // Weighted heavily on turbidity, TDS, and pH as in real drinking-water WQI.
  const weighted = 0.28 * phScore + 0.3 * tdsScore + 0.32 * turbScore + 0.1 * tempScore;
  return Math.round(Math.max(4, Math.min(99, 10 + weighted * 88)));
}

/**
 * Initial state before the user presses START DEMONSTRATION.
 * Shows the dirty-water baseline reading at t=0 ready to begin.
 */
export function createInitialState(): DemoState {
  const baseline = computeReadingAtElapsed(0, 'IDLE');
  return {
    phase: 'IDLE',
    isPaused: false,
    elapsedMs: 0,
    lastSampleMs: 0,
    currentReading: baseline,
    history: [baseline],
    runId: 0,
  };
}

/**
 * Helper to create a clean fresh active run starting at Stage 1 (DIRTY_HOLD, t=0).
 */
function createStartedState(runId: number): DemoState {
  const firstReading = computeReadingAtElapsed(0, 'DIRTY_HOLD');
  return {
    phase: 'DIRTY_HOLD',
    isPaused: false,
    elapsedMs: 0,
    lastSampleMs: 0,
    currentReading: firstReading,
    history: [firstReading],
    runId,
  };
}

/**
 * Preserve the entire 0–30s dirty-to-clean demonstration history permanently
 * while capping the trailing clean-water samples so memory stays bounded.
 */
function appendHistoryBounded(
  history: SensorReading[],
  sample: SensorReading
): SensorReading[] {
  const core: SensorReading[] = [];
  const cleanTail: SensorReading[] = [];

  for (const pt of history) {
    if (pt.elapsedMs <= DEMO_TIMING.TOTAL_TO_CLEAN_MS) {
      core.push(pt);
    } else {
      cleanTail.push(pt);
    }
  }

  if (sample.elapsedMs <= DEMO_TIMING.TOTAL_TO_CLEAN_MS) {
    core.push(sample);
  } else {
    cleanTail.push(sample);
    if (cleanTail.length > DEMO_TIMING.MAX_CLEAN_TAIL_SAMPLES) {
      cleanTail.splice(0, cleanTail.length - DEMO_TIMING.MAX_CLEAN_TAIL_SAMPLES);
    }
  }

  return core.concat(cleanTail);
}

/**
 * Pure finite-state-machine reducer governing the live demonstration.
 */
export function demoReducer(state: DemoState, action: DemoAction): DemoState {
  switch (action.type) {
    case 'START': {
      // Prevent accidentally resetting an active 5-second hold if START is clicked twice.
      if (state.phase !== 'IDLE') {
        return state;
      }
      return createStartedState(state.runId + 1);
    }

    case 'PAUSE': {
      if (state.phase === 'IDLE' || state.isPaused) {
        return state;
      }
      return {
        ...state,
        isPaused: true,
      };
    }

    case 'RESUME': {
      if (state.phase === 'IDLE' || !state.isPaused) {
        return state;
      }
      return {
        ...state,
        isPaused: false,
      };
    }

    case 'RESTART': {
      return createStartedState(state.runId + 1);
    }

    case 'TICK': {
      // Strictly ignore ticks when IDLE or PAUSED so timer, readings & graphs freeze completely.
      if (state.phase === 'IDLE' || state.isPaused) {
        return state;
      }
      const clampedDelta = Math.max(
        0,
        Math.min(DEMO_TIMING.MAX_TICK_DELTA_MS, action.deltaMs)
      );
      if (clampedDelta === 0) {
        return state;
      }

      const nextElapsedMs = state.elapsedMs + clampedDelta;
      const nextPhase = resolvePhaseForElapsed(nextElapsedMs);
      const nextReading = computeReadingAtElapsed(nextElapsedMs, nextPhase);

      const phaseChanged = nextPhase !== state.phase;
      const shouldAppendSample =
        phaseChanged || nextElapsedMs - state.lastSampleMs >= DEMO_TIMING.HISTORY_SAMPLE_MS;

      let nextHistory = state.history;
      let nextLastSampleMs = state.lastSampleMs;

      if (shouldAppendSample) {
        // When crossing a phase boundary, also pin exact boundary point if not yet sampled.
        if (
          phaseChanged &&
          nextPhase === 'TRANSITIONING' &&
          state.lastSampleMs < DEMO_TIMING.DIRTY_HOLD_MS
        ) {
          const boundaryReading = computeReadingAtElapsed(
            DEMO_TIMING.DIRTY_HOLD_MS,
            'DIRTY_HOLD'
          );
          nextHistory = appendHistoryBounded(nextHistory, boundaryReading);
        } else if (
          phaseChanged &&
          nextPhase === 'CLEAN_WATER' &&
          state.lastSampleMs < DEMO_TIMING.TOTAL_TO_CLEAN_MS
        ) {
          const boundaryReading = computeReadingAtElapsed(
            DEMO_TIMING.TOTAL_TO_CLEAN_MS,
            'CLEAN_WATER'
          );
          nextHistory = appendHistoryBounded(nextHistory, boundaryReading);
        }

        nextHistory = appendHistoryBounded(nextHistory, nextReading);
        nextLastSampleMs = nextElapsedMs;
      }

      return {
        ...state,
        phase: nextPhase,
        elapsedMs: nextElapsedMs,
        lastSampleMs: nextLastSampleMs,
        currentReading: nextReading,
        history: nextHistory,
      };
    }

    default:
      return state;
  }
}

/**
 * Helper predicates & formatters used across UI components.
 */
export function isRunningPhase(state: DemoState): boolean {
  return state.phase !== 'IDLE' && !state.isPaused;
}

export function formatClock(elapsedMs: number): string {
  const totalTenths = Math.floor(Math.max(0, elapsedMs) / 100);
  const tenths = totalTenths % 10;
  const totalSeconds = Math.floor(totalTenths / 10);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${tenths}`;
}

export function formatSensorValue(key: SensorKey, value: number): string {
  return value.toFixed(SENSOR_SPECS[key].decimals);
}
