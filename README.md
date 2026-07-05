# Affective State-Aware Intelligent Tutoring System

This repository contains a working React prototype for an Affective State-Aware
Intelligent Tutoring System (AS-ITS). It translates the thesis specification into
an operational learner-facing interface with simulated telemetry, engagement
classification, adaptive intervention logic, mastery tracking, analytics, and
ethical governance indicators.

## Implemented Prototype Scope

- Responsive dashboard for engagement, performance, time-on-task, and progress.
- Adaptive lesson view with concept selection, answer submission, hint flow, and
  live mastery updates.
- Typed affective-state model simulation for flow, moderate engagement, boredom,
  confusion, and frustration.
- Pedagogical intervention selection based on affective state.
- Activity recommendation based on weakest mastery concept and current affect.
- Analytics charts for engagement trajectory, mastery, and score trend.
- Privacy, fairness, and explainability status cards.
- Unit tests for the tutoring domain logic.

## Tech Stack

- React 18
- TypeScript
- Vite
- Recharts
- Lucide React
- Vitest

## Local Development

Install dependencies:

```bash
npm install
```

Run the app:

```bash
npm run dev -- --port 3000
```

Run tests:

```bash
npm test
```

Build for production:

```bash
npm run build
```

## Architecture Notes

The prototype keeps domain behavior in [src/domain.ts](src/domain.ts), separate
from the React UI in [src/App.tsx](src/App.tsx). This makes the current simulated
model easy to replace with a real backend endpoint or TensorFlow model server.

The next implementation step would be to add a FastAPI service for sessions,
interactions, predictions, and student profiles, then wire the React app to
WebSocket prediction updates.
