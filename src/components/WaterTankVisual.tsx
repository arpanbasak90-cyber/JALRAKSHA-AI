import React from 'react';
import {
  FILTER_STAGES,
  type DemoPhase,
  type SensorReading,
} from '../demo/config';
import {
  computeWaterQualityIndex,
  easeInOutCubic,
  getTransitionProgress,
} from '../demo/stateMachine';
import { CheckCircle2, Droplet, Filter } from 'lucide-react';

interface WaterTankVisualProps {
  phase: DemoPhase;
  isPaused: boolean;
  elapsedMs: number;
  reading: SensorReading;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function lerpRgb(
  c1: [number, number, number],
  c2: [number, number, number],
  t: number
): string {
  const r = Math.round(lerp(c1[0], c2[0], t));
  const g = Math.round(lerp(c1[1], c2[1], t));
  const b = Math.round(lerp(c1[2], c2[2], t));
  return `rgb(${r}, ${g}, ${b})`;
}

// Deterministic particle coordinates for sediment & oxygen bubbles.
const SEDIMENT_PARTICLES = Array.from({ length: 24 }, (_, idx) => {
  const seed = idx * 1.6180339;
  return {
    id: idx,
    cx: 26 + ((seed * 197) % 188),
    cy: 76 + ((seed * 113) % 118),
    r: 1.8 + ((idx * 7) % 4) * 0.75,
    delay: (idx * 0.31) % 3,
    dur: 3.2 + (idx % 5) * 0.55,
  };
});

const CLEAN_BUBBLES = Array.from({ length: 14 }, (_, idx) => {
  const seed = (idx + 3) * 2.134;
  return {
    id: idx,
    cx: 32 + ((seed * 151) % 176),
    r: 2 + (idx % 3) * 1.1,
    delay: (idx * 0.42) % 3.2,
    dur: 2.8 + (idx % 4) * 0.65,
  };
});

export const WaterTankVisual: React.FC<WaterTankVisualProps> = ({
  phase,
  isPaused,
  elapsedMs,
  reading,
}) => {
  const wqi = computeWaterQualityIndex(reading);
  const rawProgress = getTransitionProgress(elapsedMs);
  const clarity = easeInOutCubic(rawProgress); // 0 = murky dirty, 1 = crystal clear

  // Interpolate realistic water colors: brown/rust -> olive-amber -> crisp cyan/emerald.
  const waterTop =
    clarity < 0.5
      ? lerpRgb([164, 88, 30], [122, 134, 72], clarity * 2)
      : lerpRgb([122, 134, 72], [34, 211, 238], (clarity - 0.5) * 2);

  const waterBottom =
    clarity < 0.5
      ? lerpRgb([96, 42, 16], [58, 92, 68], clarity * 2)
      : lerpRgb([58, 92, 68], [16, 185, 129], (clarity - 0.5) * 2);

  const waterOpacity = lerp(0.94, 0.74, clarity);
  const sedimentOpacity = Math.max(0, 1 - clarity * 1.12);
  const bubbleOpacity = phase === 'IDLE' || phase === 'DIRTY_HOLD' ? 0.08 : lerp(0.15, 0.85, clarity);

  const tone =
    phase === 'CLEAN_WATER'
      ? 'clean'
      : phase === 'TRANSITIONING'
        ? 'improving'
        : 'dirty';

  const wqiCircumference = 2 * Math.PI * 38;
  const wqiDashOffset = wqiCircumference * (1 - wqi / 100);

  const animationClass = isPaused || phase === 'IDLE' ? 'anim-paused' : 'anim-running';

  return (
    <section className={`panel tank-panel tone-${tone}`} aria-label="Water quality visualization">
      <div className="panel-header">
        <div className="panel-title-group">
          <Droplet size={18} />
          <h2>Live Water Quality Visualization</h2>
        </div>
        <span className="micro-sim-label">SIMULATED DATA</span>
      </div>

      <div className="tank-body">
        <div className="tank-svg-wrap">
          <svg
            viewBox="0 0 240 230"
            className={`tank-svg ${animationClass}`}
            role="img"
            aria-label={`Animated water tank at ${Math.round(clarity * 100)}% visual clarity`}
          >
            <defs>
              <linearGradient id="waterGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={waterTop} stopOpacity={waterOpacity} />
                <stop offset="100%" stopColor={waterBottom} stopOpacity={Math.min(0.96, waterOpacity + 0.08)} />
              </linearGradient>
              <linearGradient id="glassReflect" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
                <stop offset="22%" stopColor="#ffffff" stopOpacity="0.04" />
                <stop offset="82%" stopColor="#ffffff" stopOpacity="0" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0.14" />
              </linearGradient>
              <clipPath id="tankClip">
                <rect x="20" y="34" width="200" height="172" rx="16" />
              </clipPath>
            </defs>

            {/* Inlet / outlet pipes */}
            <rect x="2" y="54" width="20" height="12" rx="3" fill="#334155" />
            <rect x="218" y="168" width="20" height="12" rx="3" fill="#334155" />
            <line
              x1="4"
              y1="60"
              x2="22"
              y2="60"
              stroke={phase === 'DIRTY_HOLD' ? '#f97316' : phase === 'CLEAN_WATER' ? '#22d3ee' : '#f59e0b'}
              strokeWidth="4"
              strokeDasharray="6 6"
              className="pipe-flow"
            />
            <line
              x1="218"
              y1="174"
              x2="236"
              y2="174"
              stroke={clarity > 0.6 ? '#22d3ee' : waterTop}
              strokeWidth="4"
              strokeDasharray="6 6"
              className="pipe-flow"
            />

            {/* Tank back wall */}
            <rect
              x="20"
              y="34"
              width="200"
              height="172"
              rx="16"
              fill="#0b1322"
              stroke="rgba(148, 163, 184, 0.25)"
              strokeWidth="2"
            />

            {/* Clipped animated water interior */}
            <g clipPath="url(#tankClip)">
              {/* Water body with gentle wave top */}
              <g className="wave-shift">
                <path
                  d="M -60 72 Q -30 62 0 72 T 60 72 T 120 72 T 180 72 T 240 72 T 300 72 T 360 72 L 360 220 L -60 220 Z"
                  fill="url(#waterGrad)"
                />
                <path
                  d="M -60 72 Q -30 62 0 72 T 60 72 T 120 72 T 180 72 T 240 72 T 300 72 T 360 72"
                  fill="none"
                  stroke="rgba(255,255,255,0.42)"
                  strokeWidth="2"
                />
              </g>

              {/* Murky turbidity particles fading as water clears */}
              <g style={{ opacity: sedimentOpacity, transition: 'opacity 300ms linear' }}>
                {SEDIMENT_PARTICLES.map((p) => (
                  <circle
                    key={p.id}
                    cx={p.cx}
                    cy={p.cy}
                    r={p.r}
                    fill={p.id % 2 === 0 ? '#5c2d0e' : '#b45309'}
                    className="sediment-drift"
                    style={{
                      animationDelay: `-${p.delay}s`,
                      animationDuration: `${p.dur}s`,
                    }}
                  />
                ))}
              </g>

              {/* Rising clean-water aeration bubbles */}
              <g style={{ opacity: bubbleOpacity, transition: 'opacity 300ms linear' }}>
                {CLEAN_BUBBLES.map((b) => (
                  <circle
                    key={b.id}
                    cx={b.cx}
                    cy={196}
                    r={b.r}
                    fill="rgba(255, 255, 255, 0.55)"
                    stroke="rgba(165, 243, 252, 0.85)"
                    strokeWidth="0.8"
                    className="bubble-rise"
                    style={{
                      animationDelay: `-${b.delay}s`,
                      animationDuration: `${b.dur}s`,
                    }}
                  />
                ))}
              </g>

              {/* Glass reflection sheen */}
              <rect x="20" y="34" width="200" height="172" fill="url(#glassReflect)" />

              {/* Measurement tick marks */}
              {[95, 125, 155, 185].map((y, i) => (
                <g key={y} opacity="0.45">
                  <line x1="204" y1={y} x2="216" y2={y} stroke="#e2e8f0" strokeWidth="1.2" />
                  <text
                    x="200"
                    y={y + 3}
                    textAnchor="end"
                    fontSize="8"
                    fill="#e2e8f0"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {(4 - i) * 25}%
                  </text>
                </g>
              ))}
            </g>

            {/* Tank frame overlay & base stand */}
            <rect
              x="20"
              y="34"
              width="200"
              height="172"
              rx="16"
              fill="none"
              stroke={
                tone === 'clean'
                  ? 'rgba(34, 211, 238, 0.55)'
                  : tone === 'improving'
                    ? 'rgba(251, 191, 36, 0.5)'
                    : 'rgba(249, 115, 22, 0.55)'
              }
              strokeWidth="2"
            />
            <rect x="34" y="206" width="172" height="10" rx="5" fill="#1e293b" />

            {/* Top tank status caption */}
            <text
              x="120"
              y="22"
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              letterSpacing="1.2"
              fill={tone === 'clean' ? '#22d3ee' : tone === 'improving' ? '#fbbf24' : '#fb923c'}
            >
              {`CLARITY ${Math.round(clarity * 100)}% · ${reading.turbidity.toFixed(1)} NTU`}
            </text>
          </svg>
        </div>

        {/* Right side: WQI Gauge + Filter Cartridge Stage Matrix */}
        <div className="tank-metrics">
          <div className="wqi-card">
            <svg viewBox="0 0 96 96" className="wqi-svg" aria-label={`Water quality index ${wqi} out of 100`}>
              <circle
                cx="48"
                cy="48"
                r="38"
                fill="none"
                stroke="rgba(148, 163, 184, 0.16)"
                strokeWidth="9"
              />
              <circle
                cx="48"
                cy="48"
                r="38"
                fill="none"
                stroke={
                  tone === 'clean' ? '#22d3ee' : tone === 'improving' ? '#f59e0b' : '#f97316'
                }
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={wqiCircumference}
                strokeDashoffset={wqiDashOffset}
                transform="rotate(-90 48 48)"
                style={{ transition: 'stroke-dashoffset 220ms ease, stroke 260ms ease' }}
              />
              <text
                x="48"
                y="46"
                textAnchor="middle"
                fill="#f8fafc"
                fontSize="24"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                {wqi}
              </text>
              <text
                x="48"
                y="62"
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="9"
                fontWeight="600"
                letterSpacing="0.8"
              >
                WQI / 100
              </text>
            </svg>
            <div className="wqi-meta">
              <span className={`wqi-label tone-${tone}`}>
                {phase === 'CLEAN_WATER'
                  ? 'GOOD WATER'
                  : phase === 'TRANSITIONING'
                    ? 'IMPROVING'
                    : 'POOR WATER'}
              </span>
              <p className="wqi-desc">
                Composite index calculated live from pH, TDS, turbidity &amp; temperature.
              </p>
            </div>
          </div>

          <div className="filters-box">
            <div className="filters-header">
              <Filter size={13} />
              <span>Multi-Stage Filtration Pipeline</span>
            </div>
            <div className="filters-list">
              {FILTER_STAGES.map((stage) => {
                const isActive =
                  phase === 'CLEAN_WATER' ||
                  (phase === 'TRANSITIONING' && rawProgress >= stage.threshold);
                return (
                  <div
                    key={stage.id}
                    className={`filter-chip ${isActive ? 'is-active' : ''}`}
                  >
                    <span className="filter-dot">
                      {isActive ? <CheckCircle2 size={13} /> : null}
                    </span>
                    <div className="filter-text">
                      <strong>{stage.label}</strong>
                      <span>{stage.role}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
