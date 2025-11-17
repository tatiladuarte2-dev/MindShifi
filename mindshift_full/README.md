# MindShift — Full package (MVP)
This package contains a frontend (static PWA-like site) and a minimal backend (Node/Express + SQLite) to test MindShift locally or deploy to a VPS / Docker host.

## Structure
- frontend/ -> static site (index.html, style.css, app.js, assets)
- backend/ -> server.js, package.json, data/ (sqlite DB stored here)
- docker-compose.yml -> example compose to run backend
- privacy_policy.md, terms.md -> sample legal texts
- marketing/ -> app store copy, landing hero, email templates

## Quick local run (frontend only)
Open `frontend/index.html` in your browser.

## Quick backend run (requires Node.js)
```bash
cd backend
npm install
node server.js
# server on http://localhost:4000
```

## Docker
Build with docker-compose:
```bash
docker-compose up --build
```

---
This is a starting point — customize secrets, use secure password hashing, and consult a lawyer for the privacy policy before any production use.
