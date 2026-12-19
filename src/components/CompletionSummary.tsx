import React from 'react';
import { CheckCircle2, RotateCcw, Sparkles } from 'lucide-react';
import { SENSOR_ORDER, SENSOR_SPECS, type SensorReading } from '../demo/config';
import { formatSensorValue } from '../demo/stateMachine';

interface CompletionSummaryProps {
  currentReading: SensorReading;
  onRestart: () => void;
}

export const CompletionSummary: React.FC<CompletionSummaryProps> = ({
  currentReading,
  onRestart,
}) => {
  return (
    <section
      className="panel completion-banner"
      role="status"
      aria-live="polite"
    >
      <div className="completion-top">
        <div className="completion-title-row">
          <div className="completion-icon-badge">
            <CheckCircle2 size={24} />
          </div>
          <div>
            <div className="completion-kicker">
              <Sparkles size={13} />
              DEMONSTRATION COMPLETE · STAGE 3 ACTIVE
            </div>
            <h2 className="completion-heading">
              GOOD WATER QUALITY — Clean Water Targets Achieved
            </h2>
            <p className="completion-sub">
              All four simulated water parameters transitioned smoothly from dirty-water baselines and are now maintaining clean-water targets indefinitely with realistic micro-fluctuations.
            </p>
          </div>
        </div>

        <button type="button" className="btn btn-restart" onClick={onRestart}>
          <RotateCcw size={15} />
          RUN AGAIN FROM DIRTY WATER
        </button>
      </div>

      <div className="comparison-table-wrap">
        <table className="comparison-table">
          <thead>
            <tr>
              <th>Parameter</th>
              <th>Dirty Baseline (0–5s)</th>
              <th>Clean Target</th>
              <th>Current Live Reading (Simulated)</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {SENSOR_ORDER.map((key) => {
              const spec = SENSOR_SPECS[key];
              const current = currentReading[key];
              return (
                <tr key={key}>
                  <td className="col-param">{spec.label}</td>
                  <td className="col-dirty tabular">
                    {formatSensorValue(key, spec.dirtyTarget)} {spec.unit}
                  </td>
                  <td className="col-target tabular">
                    {formatSensorValue(key, spec.cleanTarget)} {spec.unit}
                  </td>
                  <td className="col-live tabular">
                    {formatSensorValue(key, current)} {spec.unit}
                  </td>
                  <td>
                    <span className="table-ok-pill">OPTIMAL</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};
