# NexaVerse – 3D AI Smart Ecosystem

**Theme:** Next-Gen Digital Experiences

NexaVerse is an interactive 3D smart-city digital twin and urban resource command center built for rapid hackathon demonstration. All telemetry, charts, authentication, and AI responses run client-side using clearly labeled simulated demo data.

## Technology Stack
- **Frontend:** React 18, TypeScript, Vite 6
- **3D Engine:** Three.js, React Three Fiber (`@react-three/fiber`), Drei (`@react-three/drei`)
- **UI & Icons:** Custom Neon Glassmorphic CSS, Lucide Icons (`lucide-react`)
- **Charts:** Custom data-driven SVG telemetry charts

## Features
- **Landing Page:** Futuristic hero section, holographic city visual, feature cards, and quick navigation to 3D City & Dashboard.
- **Interactive 3D Smart City:** Procedural 3D city with residential, commercial/transit, industrial/research, green energy, water treatment, and environmental nodes, plus roads, trees, lighting, orbit/zoom controls, building selection, floating labels, WebGL fallback, and 2D City Map toggle.
- **Main Dashboard:** KPIs (total energy, renewable %, water usage, AQI, active buildings, city efficiency score), hourly telemetry charts, building status table, recent activity log, and CSV export.
- **Energy, Water & Environment Modules:** Detailed resource breakdowns and conservation recommendations.
- **Nexa AI Assistant:** Rule-based demo assistant answering questions directly from live simulated city telemetry, with suggested prompts.
- **Demo Authentication:** Local demo login, registration, instant demo user access, and profile modal (`localStorage`-backed, clearly labeled as non-production).

## How to Run
```bash
cd frontend
npm install
npm run dev
```
Then open `http://localhost:5173`.

To build for production:
```bash
cd frontend
npm run build
```

## Known Limitations
- All city telemetry and AI responses are simulated client-side for hackathon demonstration.
- Authentication is local demo-only (`localStorage`) and not intended for production security.
