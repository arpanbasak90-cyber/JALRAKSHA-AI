import React, { useMemo, useState } from 'react';
import {
  SENSOR_SPECS,
  type DemoPhase,
  type SensorKey,
  type SensorReading,
} from '../demo/config';
import { formatSensorValue } from '../demo/stateMachine';

interface LiveSensorChartProps {
  sensorKey: SensorKey;
  history: SensorReading[];
  currentReading: SensorReading;
  phase: DemoPhase;
}

const VIEW_W = 540;
const VIEW_H = 198;
const PAD = { top: 18, right: 18, bottom: 20, left: 48 };
const PLOT_W = VIEW_W - PAD.left - PAD.right;
const PLOT_H = VIEW_H - PAD.top - PAD.bottom;

/**
 * Smooth cubic Bezier path for silky real-time sensor curves.
 */
function buildSmoothPath(pts: Array<{ x: number; y: number }>): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  if (pts.length === 2) {
    return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)} L ${pts[1].x.toFixed(1)} ${pts[1].y.toFixed(1)}`;
  }

  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export const LiveSensorChart: React.FC<LiveSensorChartProps> = ({
  sensorKey,
  history,
  currentReading,
  phase,
}) => {
  const spec = SENSOR_SPECS[sensorKey];
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const areaGradId = `live-area-${sensorKey}`;
  const glowFilterId = `live-glow-${sensorKey}`;
  const lineGradId = `live-line-${sensorKey}`;

  const value = currentReading[sensorKey];
  const tone =
    phase === 'CLEAN_WATER'
      ? 'clean'
      : phase === 'TRANSITIONING'
        ? 'improving'
        : 'dirty';

  const accentHex =
    tone === 'clean' ? '#00e5ff' : tone === 'improving' ? '#38bdf8' : '#fb7185';

  // Exact single source of truth from simulation state.
  const points = useMemo(() => {
    if (history.length === 0) return [currentReading];
    const last = history[history.length - 1];
    if (last.elapsedMs === currentReading.elapsedMs) {
      return history;
    }
    return [...history, currentReading];
  }, [history, currentReading]);

  // Dynamic continuous X window with no visible time-limit markers.
  const latestMs = Math.max(1000, currentReading.elapsedMs);
  const xSpanMs = Math.max(30_000, latestMs * 1.04);

  const scaleX = (elapsedMs: number) =>
    PAD.left + Math.max(0, Math.min(1, elapsedMs / xSpanMs)) * PLOT_W;

  const scaleY = (val: number) => {
    const ratio = (val - spec.chartMin) / (spec.chartMax - spec.chartMin);
    return PAD.top + PLOT_H - Math.max(0, Math.min(1, ratio)) * PLOT_H;
  };

  const coords = useMemo(
    () =>
      points.map((pt) => ({
        x: scaleX(pt.elapsedMs),
        y: scaleY(pt[sensorKey]),
      })),
    [points, sensorKey, xSpanMs]
  );

  const { linePath, areaPath, lastPt } = useMemo(() => {
    if (coords.length === 0) {
      return { linePath: '', areaPath: '', lastPt: { x: PAD.left, y: PAD.top + PLOT_H / 2 } };
    }
    const last = coords[coords.length - 1];
    if (coords.length === 1) {
      return { linePath: '', areaPath: '', lastPt: last };
    }
    const dLine = buildSmoothPath(coords);
    const baselineY = PAD.top + PLOT_H;
    const dArea = `${dLine} L ${last.x.toFixed(1)} ${baselineY} L ${coords[0].x.toFixed(1)} ${baselineY} Z`;
    return { linePath: dLine, areaPath: dArea, lastPt: last };
  }, [coords]);

  const yTicks = useMemo(() => {
    const count = 4;
    return Array.from({ length: count + 1 }, (_, i) => {
      const tickVal = spec.chartMin + ((spec.chartMax - spec.chartMin) * i) / count;
      return {
        val: tickVal,
        y: scaleY(tickVal),
        label: sensorKey === 'ph' ? tickVal.toFixed(1) : Math.round(tickVal).toString(),
      };
    });
  }, [spec.chartMin, spec.chartMax, sensorKey]);

  const hovered = hoverIdx !== null ? points[hoverIdx] : null;
  const hoverCoord = hoverIdx !== null ? coords[hoverIdx] : null;

  const handleMouseMove = (e: React.MouseEvent<SVGRectElement>) => {
    if (coords.length === 0) return;
    const svg = e.currentTarget.ownerSVGElement;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const mouseX = ((e.clientX - rect.left) / rect.width) * VIEW_W;

    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < coords.length; i++) {
      const dist = Math.abs(coords[i].x - mouseX);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    setHoverIdx(bestIdx);
  };

  return (
    <article className="glass-chart-card">
      <div className="chart-head">
        <div className="chart-title-wrap">
          <h3 className="chart-name">{spec.label}</h3>
          <span className="chart-unit-chip">{spec.unit}</span>
        </div>
        <div className={`chart-readout tone-${tone}`}>
          {formatSensorValue(sensorKey, value)}
          <span>{spec.unit}</span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        className="live-chart-svg"
        role="img"
        aria-label={`Live ${spec.label} trend graph`}
      >
        <defs>
          <linearGradient id={lineGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={phase === 'CLEAN_WATER' ? '#3b82f6' : '#f43f5e'} />
            <stop offset="55%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor={accentHex} />
          </linearGradient>
          <linearGradient id={areaGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accentHex} stopOpacity="0.28" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
          </linearGradient>
          <filter id={glowFilterId} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Minimal horizontal gridlines */}
        {yTicks.map((tick) => (
          <g key={tick.val}>
            <line
              x1={PAD.left}
              y1={tick.y}
              x2={VIEW_W - PAD.right}
              y2={tick.y}
              stroke="rgba(148, 163, 184, 0.1)"
              strokeWidth="1"
            />
            <text
              x={PAD.left - 10}
              y={tick.y + 3.5}
              textAnchor="end"
              fontSize="10"
              fill="#64748b"
              fontFamily="JetBrains Mono, monospace"
            >
              {tick.label}
            </text>
          </g>
        ))}

        {/* Bottom baseline */}
        <line
          x1={PAD.left}
          y1={PAD.top + PLOT_H}
          x2={VIEW_W - PAD.right}
          y2={PAD.top + PLOT_H}
          stroke="rgba(56, 189, 248, 0.18)"
          strokeWidth="1"
        />

        {/* Smooth area & glowing curve */}
        {areaPath && <path d={areaPath} fill={`url(#${areaGradId})`} />}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke={`url(#${lineGradId})`}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter={`url(#${glowFilterId})`}
          />
        )}

        {/* Active tip glow dot */}
        <circle cx={lastPt.x} cy={lastPt.y} r="7" fill={accentHex} opacity="0.22" />
        <circle
          cx={lastPt.x}
          cy={lastPt.y}
          r="3.8"
          fill={accentHex}
          stroke="#050b18"
          strokeWidth="1.5"
        />

        {/* Hover crosshair */}
        {hovered && hoverCoord && (
          <g>
            <line
              x1={hoverCoord.x}
              y1={PAD.top}
              x2={hoverCoord.x}
              y2={PAD.top + PLOT_H}
              stroke="rgba(56, 189, 248, 0.35)"
              strokeDasharray="3 4"
              strokeWidth="1"
            />
            <circle
              cx={hoverCoord.x}
              cy={hoverCoord.y}
              r="4.5"
              fill="#f8fafc"
              stroke={accentHex}
              strokeWidth="2"
            />
            <g
              transform={`translate(${
                hoverCoord.x > VIEW_W - 130 ? hoverCoord.x - 108 : hoverCoord.x + 10
              }, ${Math.max(PAD.top, hoverCoord.y - 30)})`}
            >
              <rect
                width="98"
                height="26"
                rx="7"
                fill="rgba(4, 10, 24, 0.92)"
                stroke="rgba(56, 189, 248, 0.38)"
              />
              <text
                x="49"
                y="17"
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill="#e0f2fe"
                fontFamily="JetBrains Mono, monospace"
              >
                {formatSensorValue(sensorKey, hovered[sensorKey])} {spec.unit}
              </text>
            </g>
          </g>
        )}

        {/* Mouse interaction layer */}
        <rect
          x={PAD.left}
          y={PAD.top}
          width={PLOT_W}
          height={PLOT_H}
          fill="transparent"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverIdx(null)}
          style={{ cursor: 'crosshair' }}
        />
      </svg>
    </article>
  );
};
