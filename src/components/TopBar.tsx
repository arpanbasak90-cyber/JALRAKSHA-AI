import React from 'react';
import {
  Activity,
  Droplets,
  FlaskConical,
  Pause,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import { STAGE_PRESENTATION, type DemoPhase } from '../demo/config';
import { formatClock } from '../demo/stateMachine';

interface TopBarProps {
  phase: DemoPhase;
  isPaused: boolean;
  elapsedMs: number;
}

export const TopBar: React.FC<TopBarProps> = ({ phase, isPaused, elapsedMs }) => {
  const info = STAGE_PRESENTATION[phase];

  const StatusIcon =
    phase === 'CLEAN_WATER'
      ? ShieldCheck
      : phase === 'TRANSITIONING'
        ? Sparkles
        : AlertTriangle;

  return (
    <header className="topbar">
      <div className="brand-group">
        <div className="brand-mark" aria-hidden="true">
          <Droplets size={24} strokeWidth={2.2} />
        </div>
        <div>
          <div className="brand-title-row">
            <h1 className="brand-title">JALRAKSHA</h1>
            <span className="sim-badge" title="All sensor values are deterministically simulated">
              <FlaskConical size={12} strokeWidth={2.4} />
              SIMULATED DATA
            </span>
          </div>
          <p className="brand-subtitle">
            Smart Water Quality &amp; Purification Live Demonstration
          </p>
        </div>
      </div>

      <div className="topbar-right">
        <div className={`status-pill status-${info.tone} ${isPaused ? 'is-paused' : ''}`}>
          {isPaused ? (
            <Pause size={15} strokeWidth={2.5} />
          ) : (
            <StatusIcon size={15} strokeWidth={2.4} />
          )}
          <span>{isPaused ? `${info.statusText} · PAUSED` : info.statusText}</span>
        </div>

        <div className="clock-pill" aria-label="Simulation clock">
          <Activity size={14} className={`clock-icon ${phase !== 'IDLE' && !isPaused ? 'pulse' : ''}`} />
          <span className="clock-value">{formatClock(elapsedMs)}</span>
        </div>
      </div>
    </header>
  );
};
