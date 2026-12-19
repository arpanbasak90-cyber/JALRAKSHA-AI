import React, { useEffect } from 'react';
import { Droplets } from 'lucide-react';
import { SENSOR_ORDER } from './demo/config';
import { useDemoSimulation } from './demo/useDemoSimulation';
import { SensorCard } from './components/SensorCard';
import { LiveSensorChart } from './components/LiveSensorChart';

export const App: React.FC = () => {
  const { state, start } = useDemoSimulation();

  // Presentation mode: automatically start from dirty water on page load.
  // Safe under React StrictMode because the state machine ignores duplicate START.
  useEffect(() => {
    start();
  }, [start]);

  const overallTone =
    state.phase === 'CLEAN_WATER'
      ? 'clean'
      : state.phase === 'TRANSITIONING'
        ? 'improving'
        : 'dirty';

  const statusText =
    state.phase === 'CLEAN_WATER'
      ? 'GOOD WATER QUALITY'
      : state.phase === 'TRANSITIONING'
        ? 'IMPROVING'
        : 'POOR WATER QUALITY';

  return (
    <div className={`shell tone-${overallTone}`}>
      <div className="bg-grid" aria-hidden="true" />
      <div className="bg-orb orb-a" aria-hidden="true" />
      <div className="bg-orb orb-b" aria-hidden="true" />

      <main className="dashboard">
        {/* Minimal Futuristic Header (Presentation Mode: no control buttons) */}
        <header className="minimal-header">
          <div className="brand">
            <div className="brand-icon" aria-hidden="true">
              <Droplets size={20} strokeWidth={2.2} />
            </div>
            <div className="brand-text">
              <span className="brand-name">JALRAKSHA</span>
              <span className={`overall-status tone-${overallTone}`}>
                <i className="status-dot" aria-hidden="true" />
                {statusText}
              </span>
            </div>
          </div>
        </header>

        {/* Four Prominent Glassmorphism Sensor Cards */}
        <section className="cards-grid" aria-label="Water quality sensor readings">
          {SENSOR_ORDER.map((key) => (
            <SensorCard
              key={`${key}-card-${state.runId}`}
              sensorKey={key}
              reading={state.currentReading}
              history={state.history}
              phase={state.phase}
              isPaused={state.isPaused}
            />
          ))}
        </section>

        {/* Four Continuous Live Sensor Graphs */}
        <section className="graphs-grid" aria-label="Live sensor trend graphs">
          {SENSOR_ORDER.map((key) => (
            <LiveSensorChart
              key={`${key}-chart-${state.runId}`}
              sensorKey={key}
              history={state.history}
              currentReading={state.currentReading}
              phase={state.phase}
            />
          ))}
        </section>

        {/* Subtle Simulated Data Disclosure */}
        <footer className="demo-disclosure">
          Presentation Mode · SIMULATED DATA
        </footer>
      </main>
    </div>
  );
};

export default App;
