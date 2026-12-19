export type DemoPhase = 'IDLE' | 'DIRTY_HOLD' | 'TRANSITIONING' | 'CLEAN_WATER';

export type SensorKey = 'ph' | 'tds' | 'turbidity' | 'temperature';

export interface SensorValues {
  ph: number;
  tds: number;
  turbidity: number;
  temperature: number;
}

export interface SensorReading extends SensorValues {
  /** Elapsed simulation time in milliseconds (frozen while paused). */
  elapsedMs: number;
  /** Elapsed simulation time in seconds, rounded to 1 decimal for display. */
  timeSec: number;
  /** Active state-machine phase when this sample was produced. */
  phase: DemoPhase;
}

export interface SensorSpec {
  key: SensorKey;
  label: string;
  shortLabel: string;
  unit: string;
  decimals: number;
  dirtyTarget: number;
  cleanTarget: number;
  /** Maximum slight fluctuation amplitude during dirty hold. */
  dirtyJitter: number;
  /** Maximum slight fluctuation amplitude during clean water maintenance. */
  cleanJitter: number;
  /** Fixed chart Y-axis minimum for clear visual comparison. */
  chartMin: number;
  /** Fixed chart Y-axis maximum for clear visual comparison. */
  chartMax: number;
  /** Safe drinking-water guideline range text. */
  safeRangeLabel: string;
  /** Safe zone bounds for the horizontal indicator bar. */
  safeMin: number;
  safeMax: number;
  /** Bar range bounds for the horizontal indicator bar. */
  barMin: number;
  barMax: number;
  /** Direction of improvement: 'up' (pH 5.2->7.2) or 'down' (TDS/Turb/Temp). */
  direction: 'up' | 'down';
  description: string;
}

export const DEMO_TIMING = {
  /** Exact 5-second dirty-water hold so students can explain readings to faculty. */
  DIRTY_HOLD_MS: 5_000,
  /** 25-second smooth transition (within the required 20–30 second window). */
  TRANSITION_MS: 25_000,
  /** Total duration until clean-water target stage begins (5s + 25s = 30s). */
  TOTAL_TO_CLEAN_MS: 30_000,
  /** Internal timer interval in milliseconds (10 Hz for fluid numbers & progress). */
  TICK_INTERVAL_MS: 100,
  /** Maximum delta allowed per tick so tab throttling cannot skip the 5s hold. */
  MAX_TICK_DELTA_MS: 250,
  /** Interval at which readings are appended to live chart history. */
  HISTORY_SAMPLE_MS: 400,
  /** Maximum number of clean-water tail samples retained after the 30s curve. */
  MAX_CLEAN_TAIL_SAMPLES: 120,
} as const;

export const SENSOR_ORDER: readonly SensorKey[] = [
  'ph',
  'tds',
  'turbidity',
  'temperature',
] as const;

export const SENSOR_SPECS: Record<SensorKey, SensorSpec> = {
  ph: {
    key: 'ph',
    label: 'pH Level',
    shortLabel: 'pH',
    unit: 'pH',
    decimals: 2,
    dirtyTarget: 5.2,
    cleanTarget: 7.2,
    dirtyJitter: 0.08,
    cleanJitter: 0.05,
    chartMin: 4.5,
    chartMax: 8.0,
    safeRangeLabel: '6.5 – 8.5 pH',
    safeMin: 6.5,
    safeMax: 8.5,
    barMin: 4.5,
    barMax: 8.5,
    direction: 'up',
    description: 'Acidity / alkalinity balance of the water sample',
  },
  tds: {
    key: 'tds',
    label: 'Total Dissolved Solids',
    shortLabel: 'TDS',
    unit: 'ppm',
    decimals: 0,
    dirtyTarget: 1200,
    cleanTarget: 180,
    dirtyJitter: 18,
    cleanJitter: 6,
    chartMin: 0,
    chartMax: 1400,
    safeRangeLabel: '50 – 300 ppm',
    safeMin: 50,
    safeMax: 300,
    barMin: 0,
    barMax: 1400,
    direction: 'down',
    description: 'Concentration of dissolved salts, minerals & contaminants',
  },
  turbidity: {
    key: 'turbidity',
    label: 'Turbidity',
    shortLabel: 'Turbidity',
    unit: 'NTU',
    decimals: 1,
    dirtyTarget: 450,
    cleanTarget: 1.5,
    dirtyJitter: 10,
    cleanJitter: 0.15,
    chartMin: 0,
    chartMax: 520,
    safeRangeLabel: '0 – 5 NTU',
    safeMin: 0,
    safeMax: 5,
    barMin: 0,
    barMax: 500,
    direction: 'down',
    description: 'Suspended particulate cloudiness measured optically',
  },
  temperature: {
    key: 'temperature',
    label: 'Temperature',
    shortLabel: 'Temp',
    unit: '°C',
    decimals: 1,
    dirtyTarget: 29.0,
    cleanTarget: 25.0,
    dirtyJitter: 0.22,
    cleanJitter: 0.15,
    chartMin: 23,
    chartMax: 31,
    safeRangeLabel: '20 – 26 °C',
    safeMin: 20,
    safeMax: 26,
    barMin: 20,
    barMax: 32,
    direction: 'down',
    description: 'Thermal condition of the monitored water stream',
  },
};

export interface StagePresentation {
  phase: DemoPhase;
  statusText: string;
  stageLabel: string;
  shortLabel: string;
  summary: string;
  tone: 'dirty' | 'improving' | 'clean' | 'ready';
}

export const STAGE_PRESENTATION: Record<DemoPhase, StagePresentation> = {
  IDLE: {
    phase: 'IDLE',
    statusText: 'POOR WATER QUALITY',
    stageLabel: 'READY — DIRTY WATER BASELINE',
    shortLabel: 'Ready',
    summary:
      'Press START DEMONSTRATION to hold the dirty-water baseline for 5 seconds, then observe the gradual 25-second purification transition.',
    tone: 'ready',
  },
  DIRTY_HOLD: {
    phase: 'DIRTY_HOLD',
    statusText: 'POOR WATER QUALITY',
    stageLabel: 'DIRTY WATER DETECTED',
    shortLabel: 'Stage 1 · Dirty Water',
    summary:
      'Holding dirty-water readings for 5.0 seconds so contaminants (acidic pH, high TDS & turbidity) can be explained clearly before filtration begins.',
    tone: 'dirty',
  },
  TRANSITIONING: {
    phase: 'TRANSITIONING',
    statusText: 'WATER QUALITY IMPROVING',
    stageLabel: 'WATER QUALITY IMPROVING',
    shortLabel: 'Stage 2 · Transition',
    summary:
      'Multi-stage filtration is actively purifying the sample. All four sensor parameters are interpolating smoothly toward clean-water targets.',
    tone: 'improving',
  },
  CLEAN_WATER: {
    phase: 'CLEAN_WATER',
    statusText: 'GOOD WATER QUALITY',
    stageLabel: 'CLEAN WATER ACHIEVED',
    shortLabel: 'Stage 3 · Clean Water',
    summary:
      'Purification demonstration complete. All four parameters are now stabilized near safe clean-water targets with gentle continuous fluctuations.',
    tone: 'clean',
  },
};

export const FILTER_STAGES = [
  { id: 'sediment', label: 'Sediment', threshold: 0.08, role: 'Removes suspended mud & silt' },
  { id: 'carbon', label: 'Activated Carbon', threshold: 0.34, role: 'Reduces odor, organics & acidity' },
  { id: 'ro', label: 'RO / UF Membrane', threshold: 0.64, role: 'Drops TDS & dissolved solids' },
  { id: 'uv', label: 'UV Disinfection', threshold: 0.9, role: 'Final optical & microbial polish' },
] as const;
