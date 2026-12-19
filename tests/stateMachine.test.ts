import assert from 'node:assert/strict';
import {
  DEMO_TIMING,
  SENSOR_SPECS,
} from '../src/demo/config.ts';
import {
  computeReadingAtElapsed,
  createInitialState,
  demoReducer,
  type DemoState,
} from '../src/demo/stateMachine.ts';

function advanceBy(state: DemoState, totalMs: number, stepMs = 100): DemoState {
  let next = state;
  let remaining = totalMs;
  while (remaining > 0) {
    const dt = Math.min(stepMs, remaining);
    next = demoReducer(next, { type: 'TICK', deltaMs: dt });
    remaining -= dt;
  }
  return next;
}

// 1. Initial IDLE state displays dirty-water baseline and ignores ticks.
const initial = createInitialState();
assert.equal(initial.phase, 'IDLE');
assert.equal(initial.isPaused, false);
assert.equal(initial.elapsedMs, 0);
assert.ok(Math.abs(initial.currentReading.ph - 5.2) < 0.15);
assert.ok(Math.abs(initial.currentReading.tds - 1200) < 30);
assert.ok(Math.abs(initial.currentReading.turbidity - 450) < 15);
assert.ok(Math.abs(initial.currentReading.temperature - 29) < 0.4);
assert.equal(demoReducer(initial, { type: 'TICK', deltaMs: 1000 }), initial);

// 2. START enters DIRTY_HOLD and holds for EXACTLY 5 seconds.
let s = demoReducer(initial, { type: 'START' });
assert.equal(s.phase, 'DIRTY_HOLD');
assert.equal(s.elapsedMs, 0);

// Double START must NOT reset the 5-second hold!
s = advanceBy(s, 2_500);
assert.equal(s.phase, 'DIRTY_HOLD');
assert.equal(s.elapsedMs, 2_500);
const afterDoubleStart = demoReducer(s, { type: 'START' });
assert.equal(afterDoubleStart.elapsedMs, 2_500);
assert.equal(afterDoubleStart.phase, 'DIRTY_HOLD');

// Just before 5.0s must still be DIRTY_HOLD near dirty baseline.
s = advanceBy(s, 2_400); // 4,900ms
assert.equal(s.phase, 'DIRTY_HOLD');
assert.ok(Math.abs(s.currentReading.ph - 5.2) < 0.15);
assert.ok(Math.abs(s.currentReading.tds - 1200) < 30);
assert.ok(Math.abs(s.currentReading.turbidity - 450) < 15);
assert.ok(Math.abs(s.currentReading.temperature - 29) < 0.4);

// 3. PAUSE freezes elapsedMs, sensor readings, and graph history completely.
const paused = demoReducer(s, { type: 'PAUSE' });
assert.equal(paused.isPaused, true);
const frozenCheck = advanceBy(paused, 5_000, 100);
assert.equal(frozenCheck.elapsedMs, paused.elapsedMs);
assert.deepEqual(frozenCheck.currentReading, paused.currentReading);
assert.equal(frozenCheck.history.length, paused.history.length);

// RESUME continues smoothly without resetting the 5-second hold.
s = demoReducer(frozenCheck, { type: 'RESUME' });
assert.equal(s.isPaused, false);
assert.equal(s.elapsedMs, 4_900);
s = advanceBy(s, 100); // 5,000ms -> exact transition start!
assert.equal(s.phase, 'TRANSITIONING');
assert.equal(s.elapsedMs, DEMO_TIMING.DIRTY_HOLD_MS);

// 4. Mid-transition (17.5s = halfway through 25s ramp) interpolates smoothly.
s = advanceBy(s, 12_500); // 17,500ms
assert.equal(s.phase, 'TRANSITIONING');
assert.ok(s.currentReading.ph > 5.8 && s.currentReading.ph < 6.6);
assert.ok(s.currentReading.tds > 550 && s.currentReading.tds < 850);
assert.ok(s.currentReading.turbidity > 160 && s.currentReading.turbidity < 290);
assert.ok(s.currentReading.temperature > 26.2 && s.currentReading.temperature < 27.8);

// 5. At 30.0s enters CLEAN_WATER and stays near clean targets indefinitely.
s = advanceBy(s, 12_500); // 30,000ms
assert.equal(s.phase, 'CLEAN_WATER');
assert.ok(Math.abs(s.currentReading.ph - SENSOR_SPECS.ph.cleanTarget) < 0.1);
assert.ok(Math.abs(s.currentReading.tds - SENSOR_SPECS.tds.cleanTarget) < 12);
assert.ok(Math.abs(s.currentReading.turbidity - SENSOR_SPECS.turbidity.cleanTarget) < 0.4);
assert.ok(Math.abs(s.currentReading.temperature - SENSOR_SPECS.temperature.cleanTarget) < 0.3);

// Run 60 more seconds in CLEAN_WATER -> still clean, history bounded cleanly.
s = advanceBy(s, 60_000, 200);
assert.equal(s.phase, 'CLEAN_WATER');
assert.ok(Math.abs(s.currentReading.ph - 7.2) < 0.1);
assert.ok(Math.abs(s.currentReading.tds - 180) < 12);
assert.ok(Math.abs(s.currentReading.turbidity - 1.5) < 0.4);
assert.ok(Math.abs(s.currentReading.temperature - 25.0) < 0.3);
assert.ok(s.history.length <= 220, `Expected bounded history, got ${s.history.length}`);
assert.equal(s.history[0].elapsedMs, 0, 'Core dirty baseline at 0s must be preserved');

// 6. Determinism check: identical elapsed time yields identical values every run.
const r1 = computeReadingAtElapsed(14_300);
const r2 = computeReadingAtElapsed(14_300);
assert.deepEqual(r1, r2);

// 7. RESTART begins again cleanly from DIRTY_HOLD at t=0.
const restarted = demoReducer(s, { type: 'RESTART' });
assert.equal(restarted.phase, 'DIRTY_HOLD');
assert.equal(restarted.isPaused, false);
assert.equal(restarted.elapsedMs, 0);
assert.equal(restarted.history.length, 1);
assert.equal(restarted.runId, s.runId + 1);
assert.deepEqual(
  restarted.currentReading,
  computeReadingAtElapsed(0, 'DIRTY_HOLD')
);

// 8. Large deltaMs clamping protects the 5s hold from browser tab throttling.
const throttled = demoReducer(restarted, { type: 'TICK', deltaMs: 10_000 });
assert.equal(throttled.elapsedMs, DEMO_TIMING.MAX_TICK_DELTA_MS);
assert.equal(throttled.phase, 'DIRTY_HOLD');

console.log('ALL STATE MACHINE TESTS PASSED (8/8 checks verified)');
