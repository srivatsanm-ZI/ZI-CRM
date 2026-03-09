# ZI CRM (Starter)

A simple custom CRM starter with:

- Real-time add/create for contacts and companies (Socket.IO).
- API endpoints for CRM records.
- ZoomInfo enrichment integration hook (`/api/enrich/...`).

## Run locally

```bash
npm install
cp .env.example .env
npm start
```

Open `http://localhost:3000`.

## API quick reference

- `GET /api/contacts`
- `POST /api/contacts`
- `GET /api/companies`
- `POST /api/companies`
- `POST /api/enrich/contacts/:id`
- `POST /api/enrich/companies/:id`

## Notes on ZoomInfo integration

`src/server.js` includes a placeholder enrichment request:

- Uses `ZOOMINFO_API_KEY` and `ZOOMINFO_BASE_URL`.
- Falls back to a safe mock response if API key is not configured.
- Replace endpoint and payload with your licensed ZoomInfo API contract.

## Next steps

- Add persistent DB (Postgres + Prisma, or MongoDB).
- Add authentication + user roles.
- Add activity timeline and pipeline stages.
