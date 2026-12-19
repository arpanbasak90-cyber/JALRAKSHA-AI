# JALRAKSHA — Smart Water Quality & Purification Live Demonstration

Interactive React + Vite + TypeScript web application demonstrating a deterministic **Dirty Water → Clean Water** purification sequence for college project presentations.

> **Note:** All sensor values displayed by this application are deterministically **SIMULATED DATA** driven by a finite state machine (not live hardware readings).

## Demonstration Stages

1. **Stage 1 — Dirty Water (0–5s):** Holds baseline readings (~pH `5.2`, TDS `1200 ppm`, Turbidity `450 NTU`, Temperature `29.0°C`) with slight continuous fluctuations for **5.0 seconds**. Displays `POOR WATER QUALITY` and `DIRTY WATER DETECTED` with red/orange indicators.
2. **Stage 2 — Transition (5–30s):** Smoothly interpolates all four parameters over **25 seconds** toward clean-water targets using a cubic ease-in-out curve with realistic micro-fluctuations. Displays `WATER QUALITY IMPROVING`.
3. **Stage 3 — Clean Water (30s+):** Maintains readings near clean targets (pH `7.2`, TDS `180 ppm`, Turbidity `1.5 NTU`, Temperature `25.0°C`) indefinitely with gentle fluctuations. Displays `GOOD WATER QUALITY` and a before/after summary table.

## Controls

- **START DEMONSTRATION** — Begins the 5s dirty-water hold followed by the 25s transition.
- **PAUSE / RESUME** (`Space`) — Freezes/resumes the timer, readings, charts, and tank animation without resetting the 5-second hold.
- **RESTART** (`R`) — Resets cleanly to Stage 1 (`DIRTY_HOLD`, `0.0s`).

## Local Development

```bash
npm install
npm run dev
```

## Verification

```bash
npm test
npm run build
```

## Security Notes

- Client-side only: no backend, database, authentication secrets, or API keys are used.
- `.gitignore` excludes `node_modules/`, `dist/`, `.env*`, private keys, certificates, and logs.
- `index.html` sets `referrer` policy to `no-referrer`. For production hosting, add HTTP security headers (`Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`).
