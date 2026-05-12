# Thiqa

Thiqa is an AI trust engine for car transactions in Jordan. It protects buyers from hidden fraud-network signals, helps verified traders prove trust, and uses a simulated protected-funds ledger so both sides can proceed with confidence before delivery.

Thiqa is not a marketplace, not a bank, not a financing app, and does not move real money.

## Tech Stack

- Frontend: Next.js, TypeScript, Tailwind CSS
- Backend: FastAPI, SQLAlchemy
- Database: PostgreSQL
- AI: OpenAI API for neutral explanations of backend-computed signals
- Payments: demo ledger only
- Graph: PostgreSQL `entities` and `entity_links`

## Environment Variables

Backend:

```bash
DATABASE_URL=postgresql+psycopg://thiqa:thiqa@localhost:5432/thiqa
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
FRONTEND_URL=http://localhost:3000
```

Frontend:

```bash
NEXT_PUBLIC_API_URL=http://localhost:8000
```

If `OPENAI_API_KEY` is empty, the backend keeps the demo runnable with a deterministic JSON explanation. Set the key for live OpenAI-generated explanations.

## Setup

Install backend dependencies:

```powershell
python -m venv .venv
.\.venv\Scripts\pip install -r backend\requirements.txt
```

Install frontend dependencies:

```powershell
cd frontend
npm install
```

Start PostgreSQL with Docker if available:

```powershell
cd ..
docker compose up -d
```

Or point `DATABASE_URL` at any reachable PostgreSQL database.

## Run Backend

```powershell
Copy-Item backend\.env.example backend\.env
cd backend
..\.venv\Scripts\python -m app.seed
..\.venv\Scripts\uvicorn app.main:app --reload --port 8000
```

## Run Frontend

```powershell
Copy-Item frontend\.env.local.example frontend\.env.local
cd frontend
npm run dev
```

Open `http://localhost:3000`.

## Seed Demo Data

The seed script creates:

- Suspicious seller phone `0791234567`
- IBAN `JO94CBJO0010000000000131000302`
- Connected reported phones `0782222222` and `0773333333`
- Report against `0782222222`
- Report against the suspicious IBAN
- Verified trader `Al-Amana Cars` with trust score `96`

Run:

```powershell
cd backend
..\.venv\Scripts\python -m app.seed
```

## Main Demo Script

1. Open Buyer AI Check.
2. Enter seller phone `0791234567` and IBAN `JO94CBJO0010000000000131000302`.
3. Show AI Risk Score and AI Evidence.
4. Open AI Fraud Graph and show hidden IBAN relationships.
5. Open Trader Dashboard and show Verified Trader.
6. Create Protected Deal for `Toyota Corolla 2019`, amount `8000 JOD`.
7. Open Seller Deal page and show funds reserved.
8. Go to Admin Demo.
9. Inject New Fraud Report.
10. Run AI Fraud Monitor.
11. Open Buyer Deal page and show deal frozen plus refund available.

## Key API Endpoints

- `POST /verify-seller`
- `POST /deals`
- `GET /deals/{deal_id}`
- `POST /deals/{deal_id}/seller-confirm`
- `POST /deals/{deal_id}/buyer-confirm`
- `POST /demo/inject-report`
- `POST /demo/run-monitor`
- `GET /trader/{id}/dashboard`
- `GET /graph/seller/{phone}`

## Risk Rules

- Direct phone report: `+40`
- IBAN report: `+35`
- IBAN linked to 3 or more phones: `+25`
- Connected reported phones: `+20`
- Price more than 15% below demo market baseline: `+10`
- Score capped at `100`
- `red >= 70`, `yellow >= 35`, `green < 35`

The backend computes all risk signals. OpenAI is only asked to explain the already-computed evidence and recommendation in JSON.
