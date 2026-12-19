import React, { useMemo, useState } from 'react';
import {
  DEMO_TIMING,
  SENSOR_SPECS,
  STAGE_PRESENTATION,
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

const VIEW_WIDTH = 520;
const VIEW_HEIGHT = 205;
const PAD = { top: 20, right: 20, bottom: 32, left: 52 };
const PLOT_W = VIEW_WIDTH - PAD.left - PAD.right;
const PLOT_H = VIEW_HEIGHT - PAD.top - PAD.bottom;

export const LiveSensorChart: React.FC<LiveSensorChartProps> = ({
  sensorKey,
  history,
  currentReading,
  phase,
}) => {
  const spec = SENSOR_SPECS[sensorKey];
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const gradId = `chart-area-${sensorKey}`;
  const strokeGradId = `chart-stroke-${sensorKey}`;

  // Determine dynamic X-axis window:
  // Always frame 0 -> 35s during the demo; gently expand as CLEAN_WATER runs past 35s.
  const latestSec = currentReading.elapsedMs / 1000;
  const xMinSec = 0;
  const xMaxSec = Math.max(35, Math.ceil((latestSec + 3) / 5) * 5);

  const scaleX = (sec: number) =>
    PAD.left + ((sec - xMinSec) / (xMaxSec - xMinSec)) * PLOT_W;

  const scaleY = (val: number) => {
    const ratio = (val - spec.chartMin) / (spec.chartMax - spec.chartMin);
    return PAD.top + PLOT_H - Math.max(0, Math.min(1, ratio)) * PLOT_H;
  };

  // Combine history with the exact live current reading so the line tip is 100% locked to the card.
  const points = useMemo(() => {
    if (history.length === 0) return [currentReading];
    const last = history[history.length - 1];
    if (last.elapsedMs === currentReading.elapsedMs) {
      return history;
    }
    return [...history, currentReading];
  }, [history, currentReading]);

  const { linePath, areaPath, lastX, lastY } = useMemo(() => {
    const coords = points.map((pt) => ({
      x: scaleX(pt.elapsedMs / 1000),
      y: scaleY(pt[sensorKey]),
    }));

    if (coords.length === 1) {
      const { x, y } = coords[0];
      return {
        linePath: `M ${x} ${y}`,
        areaPath: '',
        lastX: x,
        lastY: y,
      };
    }

    const dLine = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');

    const baselineY = PAD.top + PLOT_H;
    const dArea = `${dLine} L ${coords[coords.length - 1].x.toFixed(1)} ${baselineY} L ${coords[0].x.toFixed(1)} ${baselineY} Z`;

    return {
      linePath: dLine,
      areaPath: dArea,
      lastX: coords[coords.length - 1].x,
      lastY: coords[coords.length - 1].y,
    };
  }, [points, sensorKey, xMaxSec]);

  // Compute Y-axis grid ticks (4 equal intervals).
  const yTicks = useMemo(() => {
    const count = 4;
    return Array.from({ length: count + 1 }, (_, i) => {
      const val = spec.chartMin + ((spec.chartMax - spec.chartMin) * i) / count;
      return {
        val,
        y: scaleY(val),
        label: sensorKey === 'ph' ? val.toFixed(1) : Math.round(val).toString(),
      };
    });
  }, [spec.chartMin, spec.chartMax, sensorKey]);

  // Compute X-axis ticks (always include 0, 5, 30 if visible, and nicely spaced ticks).
  const xTicks = useMemo(() => {
    const step = xMaxSec <= 40 ? 5 : xMaxSec <= 90 ? 10 : 15;
    const ticks: number[] = [];
    for (let t = 0; t <= xMaxSec; t += step) {
      ticks.push(t);
    }
    return ticks;
  }, [xMaxSec]);

  // Color progression across the actual plotted span so Dirty->Improving->Clean is visible on the line itself!
  const endSec = Math.max(0.1, latestSec);
  const stopDirtyPct = Math.min(100, (DEMO_TIMING.DIRTY_HOLD_MS / 1000 / endSec) * 100);
  const stopCleanPct = Math.min(100, (DEMO_TIMING.TOTAL_TO_CLEAN_MS / 1000 / endSec) * 100);

  const stage5X = scaleX(5);
  const stage30X = scaleX(30);
  const targetY = scaleY(spec.cleanTarget);

  const currentTone =
    phase === 'CLEAN_WATER'
      ? 'clean'
      : phase === 'TRANSITIONING'
        ? 'improving'
        : 'dirty';

  const latestDotColor =
    currentTone === 'clean' ? '#22d3ee' : currentTone === 'improving' ? '#f59e0b' : '#f97316';

  const hoveredPoint = hoverIdx !== null ? points[hoverIdx] : null;
  const hoverX = hoveredPoint ? scaleX(hoveredPoint.elapsedMs / 1000) : 0;
  const hoverY = hoveredPoint ? scaleY(hoveredPoint[sensorKey]) : 0;

  const handleMouseMove = (e: React.MouseEvent<SVGRectElement>) => {
    if (points.length === 0) return;
    const svg = e.currentTarget.ownerSVGElement;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const mouseX = ((e.clientX - rect.left) / rect.width) * VIEW_WIDTH;

    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < points.length; i++) {
      const px = scaleX(points[i].elapsedMs / 1000);
      const d = Math.abs(px - mouseX);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    setHoverIdx(bestIdx);
  };

  return (
    <article className="panel chart-card">
      <div className="chart-header">
        <div>
          <h3 className="chart-title">
            {spec.label} <span className="chart-unit-muted">({spec.unit})</span>
          </h3>
          <p className="chart-subtitle">
            Target: {formatSensorValue(sensorKey, spec.cleanTarget)} {spec.unit} · SIMULATED DATA
          </p>
        </div>
        <div className={`chart-live-value tone-${currentTone} tabular`}>
          {formatSensorValue(sensorKey, currentReading[sensorKey])}{' '}
          <span>{spec.unit}</span>
        </div>
      </div>

      <div className="chart-svg-wrap">
        <svg
          viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
          className="chart-svg"
          role="img"
          aria-label={`Live ${spec.label} graph showing simulated water quality progression`}
        >
          <defs>
            <linearGradient id={strokeGradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#f97316" />
              <stop offset={`${stopDirtyPct.toFixed(1)}%`} stopColor="#fb923c" />
              <stop
                offset={`${Math.min(100, (stopDirtyPct + stopCleanPct) / 2).toFixed(1)}%`}
                stopColor={latestSec < 5 ? '#fb923c' : '#facc15'}
              />
              <stop
                offset="100%"
                stopColor={latestSec < 5 ? '#f97316' : latestSec < 30 ? '#34d399' : '#22d3ee'}
              />
            </linearGradient>

            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={latestDotColor} stopOpacity="0.28" />
              <stop offset="100%" stopColor={latestDotColor} stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal Y gridlines */}
          {yTicks.map((tick) => (
            <g key={tick.val}>
              <line
                x1={PAD.left}
                y1={tick.y}
                x2={VIEW_WIDTH - PAD.right}
                y2={tick.y}
                stroke="rgba(148, 163, 184, 0.14)"
                strokeWidth="1"
              />
              <text
                x={PAD.left - 8}
                y={tick.y + 4}
                textAnchor="end"
                fontSize="10"
                fill="#94a3b8"
                fontFamily="JetBrains Mono, monospace"
              >
                {tick.label}
              </text>
            </g>
          ))}

          {/* X-axis tick labels */}
          {xTicks.map((t) => {
            const x = scaleX(t);
            return (
              <text
                key={t}
                x={x}
                y={VIEW_HEIGHT - 10}
                textAnchor="middle"
                fontSize="10"
                fill="#64748b"
                fontFamily="JetBrains Mono, monospace"
              >
                {t}s
              </text>
            );
          })}

          {/* Vertical Stage boundary markers: 5s and 30s */}
          {stage5X <= VIEW_WIDTH - PAD.right && (
            <g>
              <line
                x1={stage5X}
                y1={PAD.top}
                x2={stage5X}
                y2={PAD.top + PLOT_H}
                stroke="rgba(251, 146, 60, 0.45)"
                strokeDasharray="3 4"
                strokeWidth="1.2"
              />
              <text
                x={stage5X + 4}
                y={PAD.top + 10}
                fontSize="8.5"
                fill="#fdba74"
                fontWeight="600"
              >
                5s Ramp
              </text>
            </g>
          )}
          {stage30X <= VIEW_WIDTH - PAD.right && (
            <g>
              <line
                x1={stage30X}
                y1={PAD.top}
                x2={stage30X}
                y2={PAD.top + PLOT_H}
                stroke="rgba(34, 211, 238, 0.45)"
                strokeDasharray="3 4"
                strokeWidth="1.2"
              />
              <text
                x={stage30X - 4}
                y={PAD.top + 10}
                textAnchor="end"
                fontSize="8.5"
                fill="#67e8f9"
                fontWeight="600"
              >
                30s Clean
              </text>
            </g>
          )}

          {/* Clean-water target reference line */}
          <line
            x1={PAD.left}
            y1={targetY}
            x2={VIEW_WIDTH - PAD.right}
            y2={targetY}
            stroke="rgba(34, 211, 238, 0.55)"
            strokeDasharray="5 4"
            strokeWidth="1.2"
          />

          {/* Plot area & live line */}
          {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
          {points.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke={`url(#${strokeGradId})`}
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Active latest sample marker */}
          <circle cx={lastX} cy={lastY} r="7" fill={latestDotColor} opacity="0.24" />
          <circle cx={lastX} cy={lastY} r="3.8" fill={latestDotColor} stroke="#0f172a" strokeWidth="1.5" />

          {/* Hover crosshair & tooltip */}
          {hoveredPoint && (
            <g>
              <line
                x1={hoverX}
                y1={PAD.top}
                x2={hoverX}
                y2={PAD.top + PLOT_H}
                stroke="rgba(226, 232, 240, 0.4)"
                strokeWidth="1"
              />
              <circle
                cx={hoverX}
                cy={hoverY}
                r="4.5"
                fill="#f8fafc"
                stroke={latestDotColor}
                strokeWidth="2"
              />
              <g
                transform={`translate(${
                  hoverX > VIEW_WIDTH - 165 ? hoverX - 144 : hoverX + 10
                }, ${Math.max(PAD.top, hoverY - 40)})`}
              >
                <rect
                  width="134"
                  height="42"
                  rx="7"
                  fill="rgba(15, 23, 42, 0.94)"
                  stroke="rgba(148, 163, 184, 0.35)"
                />
                <text
                  x="9"
                  y="16"
                  fontSize="11"
                  fontWeight="700"
                  fill="#f8fafc"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {formatSensorValue(sensorKey, hoveredPoint[sensorKey])} {spec.unit}
                </text>
                <text x="9" y="31" fontSize="9.5" fill="#94a3b8">
                  t = {hoveredPoint.timeSec.toFixed(1)}s · {STAGE_PRESENTATION[hoveredPoint.phase].shortLabel.split(' · ')[0]}
                </text>
              </g>
            </g>
          )}

          {/* Invisible interaction layer */}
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
      </div>
    </article>
  );
};
