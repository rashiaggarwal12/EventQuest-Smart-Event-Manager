# EventQuest Smart Event Manager

A full-stack platform for travel agents who plan group events such as destination weddings, conferences and corporate trips. Agents create an event, add guests, book hotels, banquet halls, catering, flights and transfers through one cart, negotiate group rates with hotels, and allocate rooms to guest families automatically.

---

## ✨ What it does

- **Events and guests:** create events, add guests and group them into families.
- **One cart for everything:** hotel rooms, banquet halls, catering, flights and transfers.
- **Hotel negotiation:** multi-round rate negotiation between agent and hotel, then lock the deal.
- **Room allocation:** assign guest families to rooms automatically, with an AI suggestion option.
- **Guest portal:** a head guest manages their own family's details, rooms and travel.
- **Analytics:** booking and inventory insights per event.

---

## 📁 Project structure

```
EventQuest-Smart-Event-Manager/
├── backend/             Go REST API (Fiber, GORM, PostgreSQL)   → see backend/README.md
├── frontend/            Next.js web app (React, Tailwind CSS)   → see frontend/README.md
├── loadtest/            k6 load tests and recorded results
└── docker-compose.yml   Full local stack: Postgres, Redis, API, web
```

| Part | Technology |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS v4, TanStack Query |
| Backend | Go, Fiber v2, GORM, JWT authentication |
| Database | PostgreSQL |
| Optional | Redis + Asynq (caching and background emails), Google Apps Script (email sending) |
| Tooling | Docker / Docker Compose, k6 load testing |

---

## 🐳 Run it with Docker (Postgres + Redis included)

Needs only [Docker Desktop](https://www.docker.com/products/docker-desktop/). This runs the full stack, including Redis, so caching and the Asynq email queue are active.

```bash
docker compose up -d --build                  # Postgres, Redis, API (:8080), web (:3000)
docker compose --profile seed run --rm seed   # first run only: tables + demo data (wipes the DB!)
```

Open **http://localhost:3000** and log in with a demo account below. Useful commands:

```bash
docker compose logs -f api     # API logs (look for "Connected to Redis")
docker compose down            # stop (data is kept in Docker volumes)
docker compose down -v         # stop and delete all data
```

To send real emails, put `GOOGLE_SCRIPT_URL=...` in a root `.env` file (never committed) and run `docker compose up -d api`.

---

## 🚀 Run it locally

### Prerequisites

- [Go](https://go.dev/dl/) 1.25 or newer
- [Node.js](https://nodejs.org/) 18 or newer
- [PostgreSQL](https://www.postgresql.org/download/) with an empty database, for example `eventquest`

### 1. Backend

```bash
cd backend
cp .env.example .env
# Edit .env: set DATABASE_URL to your database and JWT_SECRET_KEY to a random string

go run ./cmd/seeder          # creates the tables and demo data (wipes existing tables!)
go run ./cmd/seed_tbo_agent  # creates the platform admin account
go run ./cmd/api             # starts the API on http://localhost:8080
```

### 2. Frontend (in a second terminal)

```bash
cd frontend
cp .env.example .env.local   # NEXT_PUBLIC_BACKEND_URL=http://localhost:8080
npm install
npm run dev                  # starts the app on http://localhost:3000
```

### 3. Log in

Open **http://localhost:3000** and use a demo account:

| Role | Email | Password |
|---|---|---|
| Travel agent | `agent@demo.com` | `Admin@123` |
| Event manager | `eventmanager@demo.com` | `Admin@123` |
| Platform admin | `tbo@test.com` | `Test@123` |

> ⚠️ These passwords are public. On a deployed copy, change them or remove these accounts before sharing the link.

---

## 📈 Load testing (k6)

[`loadtest/events-list.js`](loadtest/events-list.js) logs in once, then sends constant traffic to `GET /api/v1/events` and reports throughput, p50/p95/p99 latency, error rate and the Redis cache-hit rate. Install [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/), start the Docker stack, then run from the repo root:

```bash
# 1. With Redis (cache on)
k6 run -e LABEL=redis loadtest/events-list.js

# 2. Without Redis (every request goes to Postgres)
docker compose -f docker-compose.yml -f loadtest/docker-compose.no-redis.yml up -d api
k6 run -e LABEL=no-redis loadtest/events-list.js
docker compose up -d api       # switch Redis back on
```

**No local install needed:** the [Docker build & load test](.github/workflows/docker-loadtest.yml) GitHub Actions workflow does all of this on GitHub. It builds the images, starts the stack, and runs k6 with and without Redis. It runs on pushes to `main` that touch the backend, Docker or load-test files, or by hand from **Actions → Docker build & load test → Run workflow**, where you can choose users, duration and number of repeats. The results table appears on the run's summary page. Each mode runs a **throughput test** (many users, shows max requests per second) and a **latency test** (1 user, shows the real time per request without queueing).

Each run writes a summary to `loadtest/results/<LABEL>.txt` (and full data to `.json`). Options: `-e VUS=200 -e DURATION=60s -e BASE_URL=...`. Numbers depend on the machine, so always note the hardware alongside results.

---

## 🧩 Optional features

The app runs fully without these. Add them when you need them.

| Feature | What you need | Setting |
|---|---|---|
| Faster page loads (caching) | A Redis server | `REDIS_URL` (backend) |
| Guest invitation and event manager emails | Redis **and** a Google Apps Script email bridge ([setup](backend/README.md#7-setup-email-bridge-optional-but-recommended)) | `REDIS_URL` + `GOOGLE_SCRIPT_URL` (backend) |
| Agent onboarding and head-guest API routes | A free [Clerk](https://clerk.com/) app | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` + `CLERK_SECRET_KEY` (frontend) |

**Without Redis:** guest invitations are not emailed (the app tells you so), and when you assign an event manager, their temporary password is shown on screen for you to share.

---

## ☁️ Deploy (free tiers)

| Part | Host |
|---|---|
| Database | [Neon](https://neon.tech) (PostgreSQL) |
| Backend | [Render](https://render.com) (Web Service) |
| Frontend | [Vercel](https://vercel.com) |

Push your latest code to GitHub first. Render and Vercel deploy from your GitHub repository.

### Step 1: Create the database (Neon)

1. Create a Neon project.
2. Copy its connection string. It looks like `postgresql://user:password@ep-xxx.neon.tech/neondb?sslmode=require`.

### Step 2: Load the tables and demo data

Run this **once** from your computer, in PowerShell, inside the `backend` folder:

```powershell
$env:DATABASE_URL = "<your Neon connection string>"
go run ./cmd/seeder
go run ./cmd/seed_tbo_agent
Remove-Item Env:DATABASE_URL
```

> ⚠️ The seeder deletes all tables first. Never run it again once real data is in the database.

### Step 3: Deploy the backend (Render)

1. **New → Web Service**, then connect your GitHub repository.
2. Fill in:
   - **Root Directory:** `backend`
   - **Runtime:** Go
   - **Build Command:** `go build -o bin/api ./cmd/api`
   - **Start Command:** `./bin/api`
   - **Health Check Path:** `/health`
3. Add environment variables:

   | Key | Value |
   |---|---|
   | `DATABASE_URL` | Your Neon connection string |
   | `JWT_SECRET_KEY` | A long random string. Generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"` |
   | `ENV` | `production` |
   | `ALLOWED_ORIGINS` | Leave as `http://localhost:3000` for now. You'll update it in step 5 |
   | `FRONTEND_URL` | Same as above for now |

4. Deploy, then copy the backend's address, for example `https://eventquest-api.onrender.com`.

### Step 4: Deploy the frontend (Vercel)

1. **Add New → Project**, then import your GitHub repository.
2. Set **Root Directory** to `frontend`. Vercel detects Next.js automatically.
3. Add the environment variable `NEXT_PUBLIC_BACKEND_URL` = your Render address from step 3.
4. Deploy, then copy the site's address, for example `https://eventquest.vercel.app`.

### Step 5: Connect the two

Back on Render, set both `ALLOWED_ORIGINS` and `FRONTEND_URL` to your Vercel address, with no `/` at the end. Saving redeploys the backend.

### Step 6: Test

Open your Vercel address and log in with a demo account.

### Good to know

- Render's free backend sleeps after about 15 minutes without visitors, so the first request after that takes around a minute.
- `NEXT_PUBLIC_BACKEND_URL` is built into the frontend. If you change it on Vercel, redeploy.
- **Adding Redis later:** create a free **Key Value** instance on Render in the same region as the backend, set its internal URL as `REDIS_URL` on the backend, and add `GOOGLE_SCRIPT_URL` to turn emails on.

---

## 📚 More documentation

- [Backend README](backend/README.md): API routes, data models, roles, environment variables
- [Frontend README](frontend/README.md): pages, components, project structure

---

## 👩‍💻 Author

**Rashi** - [rashiaggarwal12](https://github.com/rashiaggarwal12)

---

## 📄 License

Distributed under the MIT License. See [`LICENSE`](LICENSE) for details.
