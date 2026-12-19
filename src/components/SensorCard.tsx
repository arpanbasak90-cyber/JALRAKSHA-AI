import React from 'react';
import {
  SENSOR_SPECS,
  type DemoPhase,
  type SensorKey,
  type SensorReading,
} from '../demo/config';
import { formatSensorValue } from '../demo/stateMachine';
import {
  Thermometer,
  FlaskRound,
  Waves,
  Eye,
  ArrowDownRight,
  ArrowUpRight,
} from 'lucide-react';

interface SensorCardProps {
  sensorKey: SensorKey;
  reading: SensorReading;
  phase: DemoPhase;
}

const SENSOR_ICONS: Record<SensorKey, React.FC<{ size?: number }>> = {
  ph: FlaskRound,
  tds: Waves,
  turbidity: Eye,
  temperature: Thermometer,
};

function computeToneForValue(
  key: SensorKey,
  value: number,
  phase: DemoPhase
): 'dirty' | 'improving' | 'clean' {
  if (phase === 'DIRTY_HOLD' || phase === 'IDLE') return 'dirty';
  if (phase === 'CLEAN_WATER') return 'clean';

  const spec = SENSOR_SPECS[key];
  const progress =
    spec.direction === 'up'
      ? (value - spec.dirtyTarget) / (spec.cleanTarget - spec.dirtyTarget)
      : (spec.dirtyTarget - value) / (spec.dirtyTarget - spec.cleanTarget);

  if (progress >= 0.85) return 'clean';
  if (progress >= 0.2) return 'improving';
  return 'dirty';
}

export const SensorCard: React.FC<SensorCardProps> = ({
  sensorKey,
  reading,
  phase,
}) => {
  const spec = SENSOR_SPECS[sensorKey];
  const value = reading[sensorKey];
  const Icon = SENSOR_ICONS[sensorKey];
  const tone = computeToneForValue(sensorKey, value, phase);

  const badgeText =
    phase === 'IDLE'
      ? 'BASELINE'
      : phase === 'DIRTY_HOLD'
        ? 'POOR'
        : phase === 'CLEAN_WATER'
          ? 'OPTIMAL'
          : tone === 'clean'
            ? 'NEAR TARGET'
            : 'IMPROVING';

  // Position along the visual range bar [0%, 100%].
  const clampedPct = Math.max(
    0,
    Math.min(100, ((value - spec.barMin) / (spec.barMax - spec.barMin)) * 100)
  );
  const safeLeftPct = Math.max(
    0,
    Math.min(100, ((spec.safeMin - spec.barMin) / (spec.barMax - spec.barMin)) * 100)
  );
  const safeWidthPct = Math.max(
    4,
    Math.min(
      100 - safeLeftPct,
      ((spec.safeMax - spec.safeMin) / (spec.barMax - spec.barMin)) * 100
    )
  );

  // Delta relative to dirty baseline.
  const delta = value - spec.dirtyTarget;
  const deltaFormatted =
    sensorKey === 'ph'
      ? `${delta >= 0 ? '+' : ''}${delta.toFixed(2)} pH`
      : sensorKey === 'temperature'
        ? `${delta >= 0 ? '+' : ''}${delta.toFixed(1)} °C`
        : `${delta >= 0 ? '+' : ''}${Math.round(delta)} ${spec.unit}`;

  const TrendIcon = spec.direction === 'up' ? ArrowUpRight : ArrowDownRight;

  return (
    <article className={`sensor-card tone-${tone}`}>
      <div className="sensor-card-header">
        <div className="sensor-title-wrap">
          <span className={`sensor-icon tone-${tone}`}>
            <Icon size={17} />
          </span>
          <div>
            <h3 className="sensor-name">{spec.label}</h3>
            <span className="sensor-sim-tag">SIMULATED DATA</span>
          </div>
        </div>
        <span className={`sensor-badge tone-${tone}`}>{badgeText}</span>
      </div>

      <div className="sensor-reading-row">
        <span className="sensor-value tabular">
          {formatSensorValue(sensorKey, value)}
        </span>
        <span className="sensor-unit">{spec.unit}</span>
      </div>

      <div className="sensor-delta-row">
        <span className="sensor-delta-pill">
          <TrendIcon size={13} />
          vs dirty: {deltaFormatted}
        </span>
        <span className="sensor-target-text">
          Target: <strong>{formatSensorValue(sensorKey, spec.cleanTarget)} {spec.unit}</strong>
        </span>
      </div>

      <div className="sensor-bar-wrap">
        <div className="sensor-bar-track">
          <div
            className="sensor-bar-safe"
            style={{ left: `${safeLeftPct}%`, width: `${safeWidthPct}%` }}
            title={`Safe range: ${spec.safeRangeLabel}`}
          />
          <div
            className={`sensor-bar-thumb tone-${tone}`}
            style={{ left: `${clampedPct}%` }}
          />
        </div>
        <div className="sensor-bar-labels">
          <span>Start: {formatSensorValue(sensorKey, spec.dirtyTarget)}</span>
          <span>Safe: {spec.safeRangeLabel}</span>
        </div>
      </div>
    </article>
  );
};
