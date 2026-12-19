import React, { useEffect } from 'react';
import { SENSOR_ORDER, STAGE_PRESENTATION } from './demo/config';
import { useDemoSimulation } from './demo/useDemoSimulation';
import { TopBar } from './components/TopBar';
import { DemoControls } from './components/DemoControls';
import { SensorCard } from './components/SensorCard';
import { WaterTankVisual } from './components/WaterTankVisual';
import { LiveSensorChart } from './components/LiveSensorChart';
import { CompletionSummary } from './components/CompletionSummary';

export const App: React.FC = () => {
  const { state, start, pause, resume, restart } = useDemoSimulation();
  const stageInfo = STAGE_PRESENTATION[state.phase];

  // Helpful presenter keyboard shortcuts: Space = Pause/Resume, R = Restart.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'BUTTON' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.code === 'Space' && state.phase !== 'IDLE') {
        event.preventDefault();
        if (state.isPaused) {
          resume();
        } else {
          pause();
        }
      } else if (event.key.toLowerCase() === 'r' && state.phase !== 'IDLE') {
        restart();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.phase, state.isPaused, pause, resume, restart]);

  return (
    <div className={`app-shell tone-${stageInfo.tone}`}>
      <div className="ambient-glow" aria-hidden="true" />
      <main className="container">
        <TopBar
          phase={state.phase}
          isPaused={state.isPaused}
          elapsedMs={state.elapsedMs}
        />

        <DemoControls
          phase={state.phase}
          isPaused={state.isPaused}
          elapsedMs={state.elapsedMs}
          onStart={start}
          onPause={pause}
          onResume={resume}
          onRestart={restart}
        />

        {state.phase === 'CLEAN_WATER' && (
          <CompletionSummary
            currentReading={state.currentReading}
            onRestart={restart}
          />
        )}

        {/* Primary 4 Sensor Readout Cards */}
        <section className="sensor-grid" aria-label="Live simulated sensor readings">
          {SENSOR_ORDER.map((key) => (
            <SensorCard
              key={key}
              sensorKey={key}
              reading={state.currentReading}
              phase={state.phase}
            />
          ))}
        </section>

        {/* Water Quality Tank Visualization + Live Sensor Graphs */}
        <WaterTankVisual
          phase={state.phase}
          isPaused={state.isPaused}
          elapsedMs={state.elapsedMs}
          reading={state.currentReading}
        />

        <section className="charts-section" aria-label="Real-time sensor trend graphs">
          <div className="section-heading-row">
            <div>
              <h2 className="section-heading">Real-Time Sensor Trend Graphs</h2>
              <p className="section-sub">
                Every plotted point matches the exact generated sensor readings above. Hover any chart to inspect timestamps and values.
              </p>
            </div>
            <span className="legend-row">
              <span className="legend-item">
                <i className="dot dirty" /> Dirty (0–5s)
              </span>
              <span className="legend-item">
                <i className="dot improving" /> Transition (5–30s)
              </span>
              <span className="legend-item">
                <i className="dot clean" /> Clean (30s+)
              </span>
            </span>
          </div>

          <div className="charts-grid">
            {SENSOR_ORDER.map((key) => (
              <LiveSensorChart
                key={`${key}-${state.runId}`}
                sensorKey={key}
                history={state.history}
                currentReading={state.currentReading}
                phase={state.phase}
              />
            ))}
          </div>
        </section>

        <footer className="app-footer">
          <span>
            <strong>JALRAKSHA</strong> · College Project Live Demonstration · Deterministic State-Machine Simulation
          </span>
          <span className="footer-note">
            All readings are clearly labeled <strong>SIMULATED DATA</strong> · Shortcuts: <kbd>Space</kbd> Pause/Resume, <kbd>R</kbd> Restart
          </span>
        </footer>
      </main>
    </div>
  );
};

export default App;
