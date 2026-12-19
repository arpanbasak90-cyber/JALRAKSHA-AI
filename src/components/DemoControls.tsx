import React from 'react';
import { Play, Pause, RotateCcw, Timer, CheckCircle2, AlertCircle, Waves } from 'lucide-react';
import { DEMO_TIMING, STAGE_PRESENTATION, type DemoPhase } from '../demo/config';
import { getOverallProgress, getTransitionProgress } from '../demo/stateMachine';

interface DemoControlsProps {
  phase: DemoPhase;
  isPaused: boolean;
  elapsedMs: number;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onRestart: () => void;
}

export const DemoControls: React.FC<DemoControlsProps> = ({
  phase,
  isPaused,
  elapsedMs,
  onStart,
  onPause,
  onResume,
  onRestart,
}) => {
  const stageInfo = STAGE_PRESENTATION[phase];
  const overallProgress = getOverallProgress(elapsedMs);
  const transitionProgress = getTransitionProgress(elapsedMs);

  const dirtyHoldRemainingSec = Math.max(
    0,
    (DEMO_TIMING.DIRTY_HOLD_MS - Math.min(elapsedMs, DEMO_TIMING.DIRTY_HOLD_MS)) / 1000
  );
  const dirtyHoldElapsedSec = Math.min(elapsedMs, DEMO_TIMING.DIRTY_HOLD_MS) / 1000;
  const dirtyHoldPct = Math.min(100, (dirtyHoldElapsedSec / 5) * 100);

  const stage1State =
    phase === 'IDLE'
      ? 'upcoming'
      : phase === 'DIRTY_HOLD'
        ? 'active'
        : 'done';
  const stage2State =
    phase === 'TRANSITIONING'
      ? 'active'
      : phase === 'CLEAN_WATER'
        ? 'done'
        : 'upcoming';
  const stage3State = phase === 'CLEAN_WATER' ? 'active' : 'upcoming';

  const progressPct = Math.round(overallProgress * 100);

  return (
    <section className={`panel controls-panel tone-${stageInfo.tone}`} aria-label="Demonstration controls">
      <div className="controls-top">
        <div className="stage-headline">
          <div className="stage-kicker-row">
            <span className={`stage-tag tone-${stageInfo.tone}`}>
              {stageInfo.stageLabel}
            </span>
            {isPaused && (
              <span className="paused-chip">SIMULATION FROZEN</span>
            )}
            {phase === 'DIRTY_HOLD' && (
              <span className="hold-countdown-chip">
                <Timer size={13} />
                5s Hold: {dirtyHoldRemainingSec.toFixed(1)}s left
              </span>
            )}
            {phase === 'TRANSITIONING' && (
              <span className="transition-pct-chip">
                Purification: {Math.round(transitionProgress * 100)}%
              </span>
            )}
          </div>
          <p className="stage-summary">{stageInfo.summary}</p>
        </div>

        <div className="control-buttons">
          <button
            type="button"
            className="btn btn-primary"
            onClick={onStart}
            disabled={phase !== 'IDLE'}
          >
            <Play size={16} fill="currentColor" />
            START DEMONSTRATION
          </button>

          {isPaused ? (
            <button
              type="button"
              className="btn btn-resume"
              onClick={onResume}
              disabled={phase === 'IDLE'}
            >
              <Play size={16} fill="currentColor" />
              RESUME
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onPause}
              disabled={phase === 'IDLE'}
            >
              <Pause size={16} fill="currentColor" />
              PAUSE
            </button>
          )}

          <button
            type="button"
            className="btn btn-restart"
            onClick={onRestart}
            disabled={phase === 'IDLE'}
          >
            <RotateCcw size={16} />
            RESTART
          </button>
        </div>
      </div>

      {/* Stage Timeline & Progress Bar */}
      <div className="timeline-block">
        <div className="timeline-track" role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100}>
          <div
            className={`timeline-fill tone-${stageInfo.tone}`}
            style={{ width: `${progressPct}%` }}
          />
          <div
            className="timeline-marker"
            style={{ left: `${(DEMO_TIMING.DIRTY_HOLD_MS / DEMO_TIMING.TOTAL_TO_CLEAN_MS) * 100}%` }}
            title="Transition begins at 5.0s"
          >
            <span>5s</span>
          </div>
          <div
            className="timeline-marker marker-end"
            style={{ left: '100%' }}
            title="Clean water target reached at 30.0s"
          >
            <span>30s</span>
          </div>
        </div>

        <div className="stepper-grid">
          <div className={`step-item step-${stage1State} tone-dirty`}>
            <div className="step-icon">
              {stage1State === 'done' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            </div>
            <div className="step-meta">
              <span className="step-title">Stage 1 · Dirty Water (0–5s)</span>
              <span className="step-sub">
                {phase === 'DIRTY_HOLD'
                  ? `Holding baseline · ${dirtyHoldElapsedSec.toFixed(1)}s / 5.0s (${Math.round(dirtyHoldPct)}%)`
                  : stage1State === 'done'
                    ? '5.0s explanation hold completed'
                    : 'POOR WATER QUALITY · Red/orange alert'}
              </span>
            </div>
          </div>

          <div className={`step-item step-${stage2State} tone-improving`}>
            <div className="step-icon">
              {stage2State === 'done' ? <CheckCircle2 size={16} /> : <Waves size={16} />}
            </div>
            <div className="step-meta">
              <span className="step-title">Stage 2 · Transition (5–30s)</span>
              <span className="step-sub">
                {phase === 'TRANSITIONING'
                  ? `Smooth interpolation · ${Math.round(transitionProgress * 100)}% complete`
                  : stage2State === 'done'
                    ? '25.0s purification ramp completed'
                    : '25s smooth ramp toward clean targets'}
              </span>
            </div>
          </div>

          <div className={`step-item step-${stage3State} tone-clean`}>
            <div className="step-icon">
              <CheckCircle2 size={16} />
            </div>
            <div className="step-meta">
              <span className="step-title">Stage 3 · Clean Water (30s+)</span>
              <span className="step-sub">
                {phase === 'CLEAN_WATER'
                  ? 'GOOD WATER QUALITY · Stabilized & live'
                  : 'Target pH 7.2 · 180 ppm · 1.5 NTU · 25°C'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
