import React, { useMemo } from 'react';
import {
  SENSOR_SPECS,
  type DemoPhase,
  type SensorKey,
  type SensorReading,
} from '../demo/config';
import { formatSensorValue } from '../demo/stateMachine';
import { Droplets, FlaskConical, Thermometer, Waves } from 'lucide-react';

interface SensorCardProps {
  sensorKey: SensorKey;
  reading: SensorReading;
  history: SensorReading[];
  phase: DemoPhase;
  isPaused: boolean;
}

const SENSOR_ICONS: Record<SensorKey, React.FC<{ size?: number; strokeWidth?: number }>> = {
  ph: FlaskConical,
  tds: Waves,
  turbidity: Droplets,
  temperature: Thermometer,
};

const SPARK_W = 240;
const SPARK_H = 54;
const SPARK_PAD = 4;

/**
 * Compute smooth cubic Bezier path through an array of points.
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

function getSensorStatus(
  key: SensorKey,
  value: number,
  phase: DemoPhase
): { tone: 'dirty' | 'improving' | 'clean'; label: string } {
  if (phase === 'IDLE' || phase === 'DIRTY_HOLD') {
    return { tone: 'dirty', label: 'POOR' };
  }
  if (phase === 'CLEAN_WATER') {
    return { tone: 'clean', label: 'OPTIMAL' };
  }

  const spec = SENSOR_SPECS[key];
  const progress =
    spec.direction === 'up'
      ? (value - spec.dirtyTarget) / (spec.cleanTarget - spec.dirtyTarget)
      : (spec.dirtyTarget - value) / (spec.dirtyTarget - spec.cleanTarget);

  if (progress >= 0.85) return { tone: 'clean', label: 'OPTIMAL' };
  if (progress >= 0.18) return { tone: 'improving', label: 'IMPROVING' };
  return { tone: 'dirty', label: 'POOR' };
}

export const SensorCard: React.FC<SensorCardProps> = ({
  sensorKey,
  reading,
  history,
  phase,
  isPaused,
}) => {
  const spec = SENSOR_SPECS[sensorKey];
  const value = reading[sensorKey];
  const Icon = SENSOR_ICONS[sensorKey];
  const status = getSensorStatus(sensorKey, value, phase);

  const gradId = `spark-grad-${sensorKey}`;
  const strokeColor =
    status.tone === 'clean'
      ? '#00e5ff'
      : status.tone === 'improving'
        ? '#38bdf8'
        : '#fb7185';

  // Use recent slice of actual live history for a fluid sparkline window.
  const sparkPoints = useMemo(() => {
    const merged =
      history.length === 0
        ? [reading]
        : history[history.length - 1].elapsedMs === reading.elapsedMs
          ? history
          : [...history, reading];
    const recent = merged.slice(-28);

    const values = recent.map((pt) => pt[sensorKey]);
    // Keep slight padding around the visible sparkline while respecting realistic sensor motion.
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const rawSpan = maxVal - minVal;
    const minFloorSpan =
      sensorKey === 'ph'
        ? 0.25
        : sensorKey === 'temperature'
          ? 0.8
          : sensorKey === 'tds'
            ? 45
            : 18;
    const span = Math.max(rawSpan, minFloorSpan);
    const center = (maxVal + minVal) / 2;
    const yMin = center - span * 0.58;
    const yMax = center + span * 0.58;

    return recent.map((pt, idx) => {
      const x =
        recent.length === 1
          ? SPARK_W - SPARK_PAD
          : SPARK_PAD + (idx / (recent.length - 1)) * (SPARK_W - SPARK_PAD * 2);
      const norm = (pt[sensorKey] - yMin) / (yMax - yMin);
      const y = SPARK_H - SPARK_PAD - Math.max(0, Math.min(1, norm)) * (SPARK_H - SPARK_PAD * 2);
      return { x, y };
    });
  }, [history, reading, sensorKey]);

  const { linePath, areaPath, lastPt } = useMemo(() => {
    if (sparkPoints.length === 0) {
      return { linePath: '', areaPath: '', lastPt: { x: SPARK_W - 6, y: SPARK_H / 2 } };
    }
    const last = sparkPoints[sparkPoints.length - 1];
    if (sparkPoints.length === 1) {
      const y = last.y.toFixed(1);
      return {
        linePath: `M ${SPARK_PAD} ${y} L ${SPARK_W - SPARK_PAD} ${y}`,
        areaPath: `M ${SPARK_PAD} ${y} L ${SPARK_W - SPARK_PAD} ${y} L ${SPARK_W - SPARK_PAD} ${SPARK_H} L ${SPARK_PAD} ${SPARK_H} Z`,
        lastPt: { x: SPARK_W - SPARK_PAD, y: last.y },
      };
    }
    const dLine = buildSmoothPath(sparkPoints);
    const first = sparkPoints[0];
    const dArea = `${dLine} L ${last.x.toFixed(1)} ${SPARK_H} L ${first.x.toFixed(1)} ${SPARK_H} Z`;
    return { linePath: dLine, areaPath: dArea, lastPt: last };
  }, [sparkPoints]);

  return (
    <article className={`metric-card tone-${status.tone} ${isPaused ? 'is-paused' : ''}`}>
      <div className="metric-card-top">
        <div className="metric-identity">
          <span className="metric-icon-box" aria-hidden="true">
            <Icon size={16} strokeWidth={2.1} />
          </span>
          <span className="metric-label">{spec.shortLabel}</span>
        </div>

        <span className={`metric-status tone-${status.tone}`}>
          <i className="status-dot" aria-hidden="true" />
          {status.label}
        </span>
      </div>

      <div className="metric-value-row">
        <span className="metric-value">{formatSensorValue(sensorKey, value)}</span>
        <span className="metric-unit">{spec.unit}</span>
      </div>

      <div className="sparkline-wrap" aria-hidden="true">
        <svg
          viewBox={`0 0 ${SPARK_W} ${SPARK_H}`}
          preserveAspectRatio="none"
          className="sparkline-svg"
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeColor} stopOpacity="0.34" />
              <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
            </linearGradient>
          </defs>

          <path d={areaPath} fill={`url(#${gradId})`} />
          <path
            d={linePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="sparkline-stroke"
          />
          <circle
            cx={lastPt.x}
            cy={lastPt.y}
            r="3.2"
            fill={strokeColor}
            className="sparkline-dot"
          />
        </svg>
      </div>
    </article>
  );
};
