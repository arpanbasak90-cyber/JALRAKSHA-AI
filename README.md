<div align="center">

# JALRAKSHA

### Smart Water Quality Monitoring System

A minimal, futuristic, browser-based water quality monitoring dashboard that demonstrates live fluctuations and a smooth dirty-to-clean water transition across four core parameters — **pH**, **TDS**, **Turbidity**, and **Temperature**.

[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-00E5FF?style=for-the-badge&logo=vercel&logoColor=white)](https://jalraksha-328swf335-arpanbasak90-cybers-projects.vercel.app/)
[![React](https://img.shields.io/badge/React-19-38BDF8?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3B82F6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Lucide](https://img.shields.io/badge/Icons-Lucide_React-0EA5E9?style=for-the-badge)](https://lucide.dev/)

**[Open Live Application](https://jalraksha-328swf335-arpanbasak90-cybers-projects.vercel.app/)**

<sub>Note: Currently running in frontend simulation mode (no physical hardware connected).</sub>

</div>

---

## Table of Contents

- [Project Overview](#project-overview)
- [Four Water Quality Sensors](#four-water-quality-sensors)
- [How the System Works](#how-the-system-works)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [Dashboard Screenshots](#dashboard-screenshots)
- [Installation](#installation)
- [Project Structure](#project-structure)
- [Simulation Disclaimer](#simulation-disclaimer)
- [Future Scope](#future-scope)

---

## Project Overview

**JALRAKSHA** is a web-based Smart Water Quality Monitoring dashboard designed for clean, real-time visualization of water condition metrics. It presents a dark-navy glassmorphism interface that automatically runs a live demonstration showing how key water parameters evolve from poor (dirty-water) readings toward optimal (clean-water) target values.

**Why water quality monitoring matters:** Water safety cannot be judged reliably by sight alone. Dissolved salts, acidity shifts, microscopic suspended particles, and temperature changes can all affect potability, filtration efficiency, and environmental health.

**Why monitor four parameters together:** No single reading captures complete water quality. Combining **pH**, **TDS**, **Turbidity**, and **Temperature** gives a balanced snapshot of chemical balance, dissolved content, optical clarity, and thermal condition.

**How the dashboard visualizes readings:** Each parameter appears twice — as a prominent glassmorphism card (with a large tabular readout, status indicator, and animated mini sparkline) and as a dedicated real-time SVG line graph that updates continuously as readings change.

---

## Four Water Quality Sensors

> *The images below are representative sensor illustrations created for documentation purposes. They do not represent exact physical sensor models currently connected to the application.*

<table>
  <tr>
    <td width="50%" valign="top">
      <p align="center">
        <img src="./docs/images/sensor-ph.jpg" alt="Representative pH glass electrode sensor probe illustration" width="260" />
        <br />
        <sub><em>Representative illustration — pH glass electrode probe</em></sub>
      </p>
      <h3>pH Sensor</h3>
      <ul>
        <li><strong>What it measures:</strong> The concentration of hydrogen ions in water, indicating how acidic or alkaline a sample is on a scale from 0 to 14.</li>
        <li><strong>Acidity &amp; alkalinity:</strong> Values below <code>7.0</code> are acidic, <code>7.0</code> is neutral, and values above <code>7.0</code> are alkaline (basic). Extreme pH can corrode pipes, alter taste, and impact aquatic life.</li>
        <li><strong>Unit:</strong> <code>pH</code></li>
        <li><strong>Illustrative reference range:</strong> <code>6.5 – 8.5 pH</code></li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <p align="center">
        <img src="./docs/images/sensor-tds.jpg" alt="Representative TDS conductivity sensor probe illustration" width="260" />
        <br />
        <sub><em>Representative illustration — TDS conductivity probe</em></sub>
      </p>
      <h3>TDS Sensor</h3>
      <ul>
        <li><strong>What it measures:</strong> <em>Total Dissolved Solids</em> — the combined amount of inorganic salts (such as calcium, magnesium, sodium, and chlorides) and small organic matter dissolved in water.</li>
        <li><strong>What dissolved substances mean:</strong> Elevated TDS often signals mineral-heavy water, runoff, or contamination, while very low TDS indicates heavily demineralized water.</li>
        <li><strong>Unit:</strong> <code>ppm</code> (parts per million)</li>
        <li><strong>Why it matters:</strong> Tracking TDS helps assess overall water purity, taste quality, and the performance of filtration stages such as RO membranes.</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <p align="center">
        <img src="./docs/images/sensor-turbidity.jpg" alt="Representative optical turbidity sensor probe illustration" width="260" />
        <br />
        <sub><em>Representative illustration — Optical turbidity probe</em></sub>
      </p>
      <h3>Turbidity Sensor</h3>
      <ul>
        <li><strong>What it measures:</strong> Water cloudiness or haziness caused by suspended particles (silt, clay, fine organic debris, or microorganisms) scattering light.</li>
        <li><strong>Optical principle:</strong> An optical probe shines light through the sample and measures scattered light intensity to quantify clarity.</li>
        <li><strong>Unit:</strong> <code>NTU</code> (Nephelometric Turbidity Units)</li>
        <li><strong>Why it matters:</strong> High turbidity lowers visual clarity, can shield microbes from disinfection processes, and indicates inadequate particle filtration.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <p align="center">
        <img src="./docs/images/sensor-temperature.jpg" alt="Representative waterproof temperature sensor probe illustration" width="260" />
        <br />
        <sub><em>Representative illustration — Waterproof temperature probe</em></sub>
      </p>
      <h3>Temperature Sensor</h3>
      <ul>
        <li><strong>What it measures:</strong> The thermal condition of the water sample using a sealed, submerged probe.</li>
        <li><strong>Why temperature affects water characteristics:</strong> Temperature influences dissolved oxygen capacity, chemical reaction rates, electrical conductivity (affecting TDS readings), pH electrode accuracy, and microbial activity.</li>
        <li><strong>Unit:</strong> <code>°C</code> (degrees Celsius)</li>
        <li><strong>Role in monitoring:</strong> Provides thermal context and supports accurate compensation when reading other sensors in real systems.</li>
      </ul>
    </td>
  </tr>
</table>

### Simulation Baseline & Target Values

The frontend demonstration models the following predefined dirty-to-clean progression:

| Sensor Parameter | Unit | Initial Dirty Baseline | Clean Target |
| :--- | :---: | :---: | :---: |
| **pH** | `pH` | ~`5.2` | `7.2` |
| **TDS** | `ppm` | ~`1200` | `180` |
| **Turbidity** | `NTU` | ~`450` | `1.5` |
| **Temperature** | `°C` | ~`29.0` | `25.0` |

---

## How the System Works

1. **Four parameters modeled:** `pH`, `TDS`, `Turbidity`, and `Temperature` are configured in `src/demo/config.ts` with baseline values, target values, fluctuation amplitudes, and chart axis ranges.
2. **Deterministic simulation engine:** A pure finite state machine (`src/demo/stateMachine.ts`) generates continuously fluctuating readings using smooth cubic ease-in-out interpolation paired with subtle deterministic wave variations.
3. **Controlled update loop:** A React hook (`src/demo/useDemoSimulation.ts`) manages a single controlled interval timer with proper cleanup to keep updates smooth and synchronized.
4. **Live dashboard cards:** All four readings appear immediately in responsive cards with large monospace values, dynamic status badges (`POOR`, `IMPROVING`, `OPTIMAL`), and real-time mini sparklines.
5. **Continuous trend graphs:** Four SVG line charts plot the exact same generated history as the cards, illustrating the gradual transition from dirty-water baselines toward clean-water target readings and ongoing stabilization.

> **Software Demonstration vs. Physical Measurements:** In this version, every number and graph curve is calculated entirely inside the browser by the simulation engine. No microcontroller, physical sensor probe, backend server, or external API feeds data into the dashboard.

---

## Key Features

- **Four Sensor Monitoring Cards:** Dedicated glassmorphism cards for `pH`, `TDS`, `Turbidity`, and `Temperature` with live numerical readouts, units, status indicators, and animated mini sparklines.
- **Continuously Changing Readings:** Realistic, low-amplitude fluctuations run smoothly during every phase of the demonstration.
- **Live Sensor Graphs:** Four synchronized, custom SVG trend charts with glowing cubic-Bezier curves, gradient area fills, and interactive hover value tooltips.
- **Dirty-to-Clean Demonstration:** Repeatable progression from dirty-water readings toward clean-water target values.
- **Automatic Presentation Mode:** Opens directly into the running demonstration without requiring button clicks or displaying distracting controls.
- **Responsive Futuristic Dashboard:** Dark-navy visual design with neon cyan and electric blue accents that adapts across desktop, tablet, and mobile screens.
- **No Backend Requirement:** Runs completely client-side as a static React application deployed on Vercel.

---

## Technology Stack

Verified directly against `package.json`:

| Layer | Technology | Version | Purpose |
| :--- | :--- | :---: | :--- |
| **UI Library** | React & React DOM | `^19.0.0` | Component rendering and state management |
| **Language** | TypeScript | `~5.7.2` | Static typing for simulation state and UI components |
| **Build Tool** | Vite | `^6.0.5` | Development server and production bundling |
| **Icons** | Lucide React | `^0.468.0` | Crisp UI icons for branding and sensor cards |
| **Charts & Animations** | Custom SVG + CSS3 | Built-in | Smooth cubic-Bezier sparklines, live trend charts, glow filters, and status animations (no external charting library) |
| **Hosting** | Vercel | — | Static frontend deployment |

---

## Dashboard Screenshots

No dashboard screenshot is currently included in this repository.

To display a prominent preview in the header and here, capture a screenshot of the live deployed app ([open live app](https://jalraksha-328swf335-arpanbasak90-cybers-projects.vercel.app/)) at desktop width (for example `1440 × 900`), save it to:

- `docs/images/dashboard-overview.png` — Main presentation view showing all four sensor cards and live graphs.
- *(Optional)* `docs/images/dashboard-clean.png` — View after the transition settles near clean-water targets.

Once added, reference them directly in this README using relative Markdown image paths (`./docs/images/dashboard-overview.png`).

---

## Installation

Clone the repository, install dependencies, and start the development server:

```bash
git clone https://github.com/arpanbasak90-cyber/JALRAKSHA-AI.git
cd JALRAKSHA-AI
npm install
npm run dev
```

Available scripts verified from `package.json`:

| Command | Action |
| :--- | :--- |
| `npm run dev` | Starts the Vite development server |
| `npm run build` | Runs TypeScript type-checking (`tsc -b`) and builds the production bundle into `dist/` |
| `npm run preview` | Serves the production build from `dist/` for verification |
| `npm test` | Runs the state machine unit tests (`tests/stateMachine.test.ts`) |

For the live hosted version, visit **[JALRAKSHA Live Demo](https://jalraksha-328swf335-arpanbasak90-cybers-projects.vercel.app/)**.

---

## Project Structure

```text
JALRAKSHA-AI/
├── docs/
│   └── images/
│       ├── sensor-ph.jpg             # Representative pH sensor illustration
│       ├── sensor-tds.jpg            # Representative TDS sensor illustration
│       ├── sensor-turbidity.jpg      # Representative turbidity sensor illustration
│       └── sensor-temperature.jpg    # Representative temperature sensor illustration
├── src/
│   ├── components/
│   │   ├── LiveSensorChart.tsx       # Glowing SVG live trend graph with hover tooltip
│   │   └── SensorCard.tsx            # Glassmorphism sensor card with animated mini sparkline
│   ├── demo/
│   │   ├── config.ts                 # Sensor specs, baseline/target values, and stage settings
│   │   ├── stateMachine.ts           # Pure deterministic finite state machine & curve generator
│   │   └── useDemoSimulation.ts      # Controlled single-timer React hook with cleanup
│   ├── App.tsx                       # Root dashboard layout in automatic presentation mode
│   ├── index.css                     # Dark-navy theme, glassmorphism styles, and responsive grid
│   ├── main.tsx                      # React application entry point
│   └── vite-env.d.ts                 # Vite client type declarations
├── tests/
│   └── stateMachine.test.ts          # Automated checks for state transitions and determinism
├── .gitignore                        # Excludes node_modules, dist, env files, keys, and logs
├── index.html                        # HTML template with no-referrer policy and font links
├── package.json                      # Dependencies and npm scripts
├── package-lock.json                 # Locked dependency tree
├── README.md                         # Project documentation
├── tsconfig.json                     # TypeScript compiler configuration
└── vite.config.ts                    # Vite React plugin configuration
```

---

## Simulation Disclaimer

> **JALRAKSHA currently provides a frontend-based software simulation. The displayed readings are simulated and do not represent measurements from connected physical sensors.**

---

## Future Scope

The following items are **planned possibilities for future development** and are **not implemented** in the current repository:

- **Arduino or ESP32 integration** for reading live hardware sensor modules.
- **Physical sensor connectivity** supporting calibrated pH, TDS, turbidity, and waterproof temperature probes.
- **Cloud-based monitoring** to stream telemetry securely to a backend service or IoT broker.
- **Historical data storage** for long-term water quality logging, reporting, and anomaly review.
- **Remote monitoring** with multi-device dashboards and configurable threshold alerts.

---

<div align="center">
  <sub><strong>JALRAKSHA</strong> — Smart Water Quality Monitoring System · Live Demo: <a href="https://jalraksha-328swf335-arpanbasak90-cybers-projects.vercel.app/">jalraksha-328swf335-arpanbasak90-cybers-projects.vercel.app</a></sub>
</div>
