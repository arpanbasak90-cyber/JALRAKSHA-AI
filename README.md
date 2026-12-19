# JALRAKSHA

Minimal real-time water quality monitoring dashboard built with React, Vite, and TypeScript.

> **Demo Mode:** All sensor readings are simulated client-side by a deterministic state machine (no backend or Arduino hardware required).

## Interface

- **Four Sensor Cards:** Live `pH`, `TDS` (`ppm`), `Turbidity` (`NTU`), and `Temperature` (`°C`) readings with smooth animated mini sparklines and status indicators.
- **Four Live Graphs:** Continuous smooth real-time trend curves synced directly to the active sensor readings.
- **Controls:** `START`, `PAUSE`, and `RESTART`.

## Simulation Behavior

Preserves the existing deterministic engine (`src/demo/stateMachine.ts`):
- Starts with fluctuating dirty-water readings (pH ~`5.2`, TDS ~`1200 ppm`, Turbidity ~`450 NTU`, Temperature ~`29.0°C`).
- Gradually transitions toward clean-water targets (pH `7.2`, TDS `180 ppm`, Turbidity `1.5 NTU`, Temperature `25.0°C`).
- Maintains slight continuous fluctuations after reaching clean-water targets.

## Development & Verification

```bash
npm install
npm run dev
npm test
npm run build
```
