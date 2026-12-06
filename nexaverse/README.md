# NexaVerse – 3D AI Smart Ecosystem (lean build)
FastAPI + SQLite backend, single-page frontend with Three.js (CDN). All city data is **simulated** and labelled so.

## Run
    pip install -r requirements.txt
    cp .env.example .env   # set NEXA_SECRET, ADMIN_EMAIL (that email registers as admin)
    export $(cat .env | xargs) && uvicorn app.main:app
Open http://localhost:8000
## Test
    python -m pytest --cov=app
## Features
Register/login (PBKDF2 hashed, signed expiring tokens), backend role checks, login rate limit, 3D clickable city + 2D button list, energy/water/AQI trends, rule-based assistant (no external AI), CSV export, settings, admin user list/reseed, /api/health.
## Not done / limitations
No React/TS/Tailwind/shadcn, no Playwright/axe/Lighthouse runs, no deployment, no CSRF/refresh tokens, in-memory rate limit, theme setting only inverts colours. Frontend was not browser-tested.
