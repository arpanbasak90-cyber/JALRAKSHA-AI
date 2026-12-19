import React from 'react';
import { Droplets, Play, Pause, RotateCcw } from 'lucide-react';
import { SENSOR_ORDER } from './demo/config';
import { useDemoSimulation } from './demo/useDemoSimulation';
import { SensorCard } from './components/SensorCard';
import { LiveSensorChart } from './components/LiveSensorChart';

export const App: React.FC = () => {
  const { state, start, pause, resume, restart } = useDemoSimulation();

  const overallTone =
    state.phase === 'CLEAN_WATER'
      ? 'clean'
      : state.phase === 'TRANSITIONING'
        ? 'improving'
        : 'dirty';

  const statusText =
    state.isPaused
      ? 'PAUSED'
      : state.phase === 'CLEAN_WATER'
        ? 'GOOD WATER QUALITY'
        : state.phase === 'TRANSITIONING'
          ? 'IMPROVING'
          : 'POOR WATER QUALITY';

  const handleStart = () => {
    if (state.phase === 'IDLE') {
      start();
    } else if (state.isPaused) {
      resume();
    }
  };

  const canStart = state.phase === 'IDLE' || state.isPaused;
  const canPause = state.phase !== 'IDLE' && !state.isPaused;

  return (
    <div className={`shell tone-${overallTone} ${state.isPaused ? 'is-paused' : ''}`}>
      <div className="bg-grid" aria-hidden="true" />
      <div className="bg-orb orb-a" aria-hidden="true" />
      <div className="bg-orb orb-b" aria-hidden="true" />

      <main className="dashboard">
        {/* Minimal Futuristic Header + Controls */}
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

          <div className="controls-bar" role="group" aria-label="Simulation controls">
            <button
              type="button"
              className="ctrl-btn ctrl-start"
              onClick={handleStart}
              disabled={!canStart}
            >
              <Play size={14} fill="currentColor" />
              START
            </button>
            <button
              type="button"
              className="ctrl-btn ctrl-pause"
              onClick={pause}
              disabled={!canPause}
            >
              <Pause size={14} fill="currentColor" />
              PAUSE
            </button>
            <button
              type="button"
              className="ctrl-btn ctrl-restart"
              onClick={restart}
            >
              <RotateCcw size={14} />
              RESTART
            </button>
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

        {/* Small Unobtrusive Demo-Mode Disclosure */}
        <footer className="demo-disclosure">
          Demo Mode · Simulated data
        </footer>
      </main>
    </div>
  );
};

export default App;
