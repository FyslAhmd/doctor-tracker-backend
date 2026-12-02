# Doctor Tracker — Backend API

REST API for Doctor Tracker, an admin tool for managing hospital physician directories, patient assignments, and clinic analytics. Built with Node.js, Express, TypeScript (strict mode), MongoDB (Mongoose), and Zod.

Frontend repository: [FyslAhmd/doctor-tracker-frontend](https://github.com/FyslAhmd/doctor-tracker-frontend)

## Live API & Demo Account

- **Base URL:** `TBD (update after Render deployment)`
- **Health Check:** `GET /api/v1/health`
- **Demo Admin:** `admin@doctortracker.com` / `Admin@553632`

> Note: When hosted on Render's free tier, the service sleeps after 15 minutes of inactivity. The first request after idle takes ~30–50 seconds to wake up.

## Tech Stack

| Layer               | Technology                                                                                | Notes                                                                                        |
| ------------------- | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Runtime & Framework | Node.js 20+, Express 4                                                                    | Express 4 is used over Express 5 so `express-mongo-sanitize` can safely sanitize `req.query` |
| Language            | TypeScript (strict)                                                                       | `noUncheckedIndexedAccess`, zero `any`                                                       |
| Database            | MongoDB Atlas + Mongoose 9                                                                | Compound + text indexes, `.lean()` reads, aggregation pipelines                              |
| Validation          | Zod v4                                                                                    | Validates `body`, `query`, and `params` before controllers run                               |
| Auth                | `bcryptjs` (cost 12) + `jsonwebtoken`                                                     | Stateless JWT stored in an `httpOnly` cookie (`dt_token`)                                    |
| Security & HTTP     | `helmet`, `cors`, `express-rate-limit`, `express-mongo-sanitize`, `compression`, `morgan` | Global + stricter auth rate limits, `10kb` body limit                                        |

## Project Structure

```text
src/
├── config/           # Environment validation (Zod), MongoDB connection, CORS
├── middleware/       # authenticate, authorize, validate, rateLimiter, errorHandler, notFound
├── modules/
│   ├── auth/         # user.model, auth.validator, auth.service, auth.controller, auth.routes
│   ├── doctor/       # doctor.model, doctor.validator, doctor.service, doctor.controller, doctor.routes
│   ├── patient/      # patient.model, patient.validator, patient.service, patient.controller, patient.routes
│   └── dashboard/    # dashboard.validator, dashboard.service, dashboard.controller, dashboard.routes
├── routes/           # /api/v1 router + /health
├── scripts/          # seed.ts (idempotent bulk seed) & verifyIndexes.ts (explain check)
├── types/            # Express request augmentation
├── utils/            # ApiError, apiResponse, asyncHandler, cache, escapeRegex, jwt, pagination
├── app.ts            # Express app setup
└── server.ts         # Boot sequence & graceful shutdown
```

## Local Setup

### Prerequisites

- Node.js `>= 20`
- MongoDB Atlas cluster (or local MongoDB instance)

### Steps

```bash
git clone https://github.com/FyslAhmd/doctor-tracker-backend.git
cd doctor-tracker-backend
npm install
cp .env.example .env
```

Fill in `.env` with your MongoDB URI and a random `JWT_SECRET`, then seed the database and start the dev server:

```bash
npm run seed
npm run dev
```

The API listens on `http://localhost:5000` by default. You can verify database connectivity at `GET http://localhost:5000/api/v1/health`.

### Environment Variables

All variables are validated at startup in `src/config/env.ts`; the process exits immediately if any required value is missing or invalid.

| Variable              | Required | Default                   | Description                                                 |
| --------------------- | -------- | ------------------------- | ----------------------------------------------------------- |
| `NODE_ENV`            | No       | `development`             | `development`, `test`, or `production`                      |
| `PORT`                | No       | `5000`                    | HTTP port                                                   |
| `MONGODB_URI`         | Yes      | —                         | MongoDB connection string                                   |
| `JWT_SECRET`          | Yes      | —                         | Signing secret (min 16 chars; use 32+ random chars in prod) |
| `JWT_EXPIRES_IN`      | No       | `1d`                      | JWT expiration duration                                     |
| `CLIENT_URL`          | Yes      | —                         | Allowed frontend origin(s), comma-separated for CORS        |
| `COOKIE_SECURE`       | No       | `false`                   | Set `true` behind HTTPS in production                       |
| `SEED_ADMIN_EMAIL`    | No       | `admin@doctortracker.com` | Admin email created by `npm run seed`                       |
| `SEED_ADMIN_PASSWORD` | No       | `Admin@553632`            | Admin password created by `npm run seed`                    |

## API Reference

All routes are mounted under `/api/v1`. Every endpoint except `/health` and `/auth/login` requires a valid `dt_token` `httpOnly` cookie with `role: "admin"`.

### Health & Auth

| Method | Path                  | Access                | Description                                    |
| ------ | --------------------- | --------------------- | ---------------------------------------------- |
| `GET`  | `/api/v1/health`      | Public                | Server uptime and MongoDB connection state     |
| `POST` | `/api/v1/auth/login`  | Public (rate-limited) | Authenticates admin and sets `dt_token` cookie |
| `POST` | `/api/v1/auth/logout` | Admin                 | Clears `dt_token` cookie                       |
| `GET`  | `/api/v1/auth/me`     | Admin                 | Returns authenticated admin profile            |

### Doctors

| Method   | Path                                      | Description                                                                                                       |
| -------- | ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/api/v1/doctors`                         | Paginated list (`search`, `specialization`, `hospital`, `dateFrom`, `dateTo`, `sortBy`, `order`, `page`, `limit`) |
| `GET`    | `/api/v1/doctors/filters/options`         | Distinct specializations and hospitals for filter dropdowns                                                       |
| `POST`   | `/api/v1/doctors`                         | Create a doctor                                                                                                   |
| `GET`    | `/api/v1/doctors/:id`                     | Get a single doctor by ID                                                                                         |
| `PATCH`  | `/api/v1/doctors/:id`                     | Update doctor details                                                                                             |
| `DELETE` | `/api/v1/doctors/:id`                     | Delete doctor and cascade-delete assigned patients                                                                |
| `GET`    | `/api/v1/doctors/:id/patients`            | Paginated patients assigned to this doctor (`search`, `condition`, `gender`, `page`, `limit`)                     |
| `POST`   | `/api/v1/doctors/:id/patients`            | Add a patient under this doctor (increments `patientCount`)                                                       |
| `DELETE` | `/api/v1/doctors/:id/patients/:patientId` | Remove a patient from this doctor (decrements `patientCount`)                                                     |

### Patients

| Method   | Path                   | Description                                                                                                          |
| -------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/api/v1/patients`     | Paginated list (`search`, `condition`, `gender`, `doctor`, `dateFrom`, `dateTo`, `sortBy`, `order`, `page`, `limit`) |
| `GET`    | `/api/v1/patients/:id` | Get a single patient with populated doctor                                                                           |
| `PATCH`  | `/api/v1/patients/:id` | Update patient info or reassign to another doctor (updates both doctors' `patientCount`)                             |
| `DELETE` | `/api/v1/patients/:id` | Delete patient and decrement assigned doctor's `patientCount`                                                        |

### Dashboard Analytics

| Method | Path                                    | Description                                                                                          |
| ------ | --------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `GET`  | `/api/v1/dashboard/summary`             | Total doctors, total patients, active specializations, avg patients/doctor, and 30-day growth deltas |
| `GET`  | `/api/v1/dashboard/patients-per-doctor` | Top doctors ranked by `patientCount` (`limit`, default `10`)                                         |
| `GET`  | `/api/v1/dashboard/trends`              | Zero-filled registration time series (`range`: `7d \| 30d \| 12m`, `interval`: `day \| month`)       |
| `GET`  | `/api/v1/dashboard/conditions`          | Patient counts and percentages grouped by condition                                                  |
| `GET`  | `/api/v1/dashboard/specializations`     | Doctor and patient counts grouped by specialization                                                  |

### Response Format

```json
{
  "success": true,
  "message": "OK",
  "data": [],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 30,
    "totalPages": 3,
    "hasNext": true,
    "hasPrev": false
  }
}
```

Errors return `{ "success": false, "message": "...", "errors": [{ "field": "...", "message": "..." }] }` with normalized HTTP codes (`400` validation/cast, `401` auth/JWT, `403` role, `404` missing record, `409` duplicate key, `429` rate limit, `500` unexpected).

## Indexing & Query Verification

Indexes are defined on `Doctor` and `Patient` to match every filter, sort, and search path without full collection scans:

- **Doctor:** `{ createdAt: -1 }`, `{ specialization: 1, createdAt: -1 }`, `{ hospital: 1, createdAt: -1 }`, `{ patientCount: -1, createdAt: -1 }`, `{ name: 1 }`, text index on `{ name, specialization, hospital }`, unique `{ email }`.
- **Patient:** `{ doctor: 1, createdAt: -1 }`, `{ condition: 1, createdAt: -1 }`, `{ createdAt: -1 }`, `{ doctor: 1, condition: 1 }`, `{ gender: 1, createdAt: -1 }`, text index on `{ name, phone }`.

Running `npm run verify:indexes` executes `.explain('executionStats')` on 10 representative queries against the seeded Atlas database:

| Query                                              | Stage        | Index Used                      | Keys Examined | Docs Examined | Time (ms) |
| -------------------------------------------------- | ------------ | ------------------------------- | ------------- | ------------- | --------- |
| Doctors: default list (`createdAt` desc)           | `IXSCAN`     | `createdAt_-1`                  | 10            | 10            | 0         |
| Doctors: filter specialization + sort `createdAt`  | `IXSCAN`     | `specialization_1_createdAt_-1` | 4             | 4             | 0         |
| Doctors: filter hospital + sort `createdAt`        | `IXSCAN`     | `hospital_1_createdAt_-1`       | 5             | 5             | 0         |
| Doctors: top by `patientCount` desc                | `IXSCAN`     | `patientCount_-1_createdAt_-1`  | 10            | 10            | 0         |
| Doctors: text index search                         | `TEXT_MATCH` | `doctor_search_text_idx`        | 1             | 1             | 0         |
| Patients: by doctor + sort `createdAt` desc        | `IXSCAN`     | `doctor_1_createdAt_-1`         | 10            | 10            | 0         |
| Patients: filter condition + sort `createdAt` desc | `IXSCAN`     | `condition_1_createdAt_-1`      | 10            | 10            | 0         |
| Patients: filter doctor + condition                | `IXSCAN`     | `doctor_1_condition_1`          | 0             | 0             | 0         |
| Patients: date range (last 30d) + sort `createdAt` | `IXSCAN`     | `createdAt_-1`                  | 10            | 10            | 0         |
| Patients: text index search                        | `TEXT_MATCH` | `patient_search_text_idx`       | 300           | 300           | 0         |

Result: **10/10 indexed query plans, 0 `COLLSCAN`s**.

## Key Backend Decisions

### 1. Denormalized `patientCount` on `Doctor`

- **Context:** Both the Doctors table (sortable by caseload) and the Dashboard's "Top Doctors" chart need each doctor's patient count.
- **Options:** Run a `$lookup` + `$size` aggregation against `patients` on every request, or maintain a `patientCount` integer on each `Doctor` document.
- **Decision:** Store `patientCount` directly on `Doctor` with a `{ patientCount: -1, createdAt: -1 }` index and update it atomically via `$inc` whenever patients are created, deleted, or reassigned.
- **Trade-offs:** Reads and top-doctor sorting stay `O(log n)` without joining collections. The cost is extra write coordination during patient reassignment and doctor deletion, so any future direct DB write outside the service layer would need a reconciliation job.

### 2. In-Memory TTL Cache for Dashboard Aggregations

- **Context:** Dashboard widgets issue 5 aggregation requests on page load, and multiple admins opening `/dashboard` hit the same summaries.
- **Options:** Query MongoDB on every request, add Redis right away, or use a lightweight in-process TTL cache (`45s`) with explicit invalidation on doctor/patient writes.
- **Decision:** Use a simple `Map`-based TTL cache in `src/utils/cache.ts` alongside `Cache-Control: private, max-age=30`, clearing cached keys whenever `doctor.service.ts` or `patient.service.ts` mutates data.
- **Trade-offs:** Zero external infrastructure on a single Render instance and immediate freshness after mutations. Moving to multiple backend replicas later requires swapping the cache backing store to Redis.

## Scripts

| Script                   | Purpose                                                |
| ------------------------ | ------------------------------------------------------ |
| `npm run dev`            | Start dev server with `tsx watch`                      |
| `npm run build`          | Compile TypeScript to `dist/`                          |
| `npm start`              | Run compiled production build                          |
| `npm run typecheck`      | Run `tsc --noEmit`                                     |
| `npm run lint`           | Run ESLint                                             |
| `npm run format`         | Format code with Prettier                              |
| `npm run seed`           | Idempotent seed (1 admin, 30 doctors, 300 patients)    |
| `npm run seed:reset`     | Wipe doctors & patients and re-seed cleanly            |
| `npm run verify:indexes` | Run `explain('executionStats')` across 10 core queries |

## Scaling Notes

- Replace offset pagination (`skip`/`limit`) with cursor-based pagination (`_id` / `createdAt`) once collections grow past ~100k documents.
- Move dashboard caching and `express-rate-limit` storage from memory to Redis before running multiple API instances.
- Introduce a daily pre-aggregated stats collection (updated via change streams or scheduled jobs) instead of running live 12-month `$facet` aggregations on very large patient histories.
- Add MongoDB read replicas for analytics traffic and shard `patients` on `{ doctor: 1, createdAt: 1 }` if write throughput requires horizontal partitioning.
