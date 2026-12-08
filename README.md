# MediSlot — Clinic Appointment Booking System

**Course:** ITUE301: Advanced Web Development Frameworks (AWDF) — Practical Examination (Set B)  
**Tech Stack:** React (Vite) · Express.js · MongoDB + Mongoose · JWT · bcrypt · node-cache · Node.js EventEmitter

---

## 1. Project Overview

MediSlot replaces manual register-based clinic scheduling with a full-stack booking platform:
- **Patients** can register, log in, view real-time doctor fees (with automatic 20% discount for video visits), book 30-minute slots without double-booking, filter their appointments client-side, and cancel booked appointments.
- **Doctors** can access the lazy-loaded Doctor Panel, toggle availability (invalidating the doctor cache), and advance patient visit statuses (`booked → checked-in → in-consultation → completed`).

---

## 2. MongoDB Setup Steps

1. Install **MongoDB Community Server** (or use **MongoDB Atlas**) and **MongoDB Compass**.
2. Ensure the MongoDB service is running locally on `mongodb://127.0.0.1:27017` (or copy your Atlas connection string).
3. Copy `backend/.env.example` to `backend/.env` and configure:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/medislot
   JWT_SECRET=your_strong_secret_key
   ```
4. Seed initial doctors (including one unavailable doctor) and test accounts:
   ```powershell
   cd backend
   node seed.js
   ```
   Seeded accounts:
   - **Doctor:** `doctor@medislot.com` / `Doctor@123`
   - **Patient:** `patient@medislot.com` / `Patient@123`

---

## 3. Running the Application (Windows PowerShell)

> **Note:** On Windows systems where PowerShell script execution is restricted, use `npm.cmd` instead of `npm`.

### Backend (`Express.js` on `http://localhost:5000`)
```powershell
cd backend
npm.cmd install
node server.js
```
*(Or `npm.cmd start` — both execute `node server.js`.)*

If port `5000` is already occupied on your machine (`EADDRINUSE`), update `PORT=5001` in `backend/.env` and `VITE_API_URL=http://localhost:5001/api/v1` in `frontend/.env`.

### Frontend (`React + Vite` on `http://localhost:5173`)
1. Copy `frontend/.env.example` to `frontend/.env` (`VITE_API_URL=http://localhost:5000/api/v1`).
2. Start the dev server:
```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```
Open `http://localhost:5173` in your browser.

---

## 4. Richardson Maturity Model (Task 3)

**Level Reached: Level 2 (Resources + HTTP Verbs + Status Codes)**

Our API uses distinct resource-oriented URIs (`/api/v1/doctors`, `/api/v1/appointments`, `/api/v1/appointments/:id/cancel`), proper HTTP methods (`GET` for reads, `POST` for creation, `PATCH` for partial state updates), and semantic HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not reach Level 3 because JSON responses do not embed HATEOAS hypermedia control links.

---

## 5. Lazy Loading Bundle Size Measurement (Task 2)

Measured using `npm.cmd run build` (`vite build`) in `/frontend`:

| Build Mode | Main JS Bundle (`index-*.js`) | Lazy Chunk (`DoctorPanel-*.js`) |
| --- | --- | --- |
| Before Lazy Loading (static import) | `181.07 kB` (gzip: `58.45 kB`) | None (bundled in main JS) |
| After Lazy Loading (`React.lazy` + `Suspense`) | `181.55 kB` (gzip: `58.83 kB`) | `0.93 kB` (gzip: `0.50 kB`) |

`DoctorPanel` is split into its own chunk (`dist/assets/DoctorPanel-BhGC_Zvy.js`) and only downloads over the network when a user navigates to `/doctor`.

---

## 6. In-Memory Cache Timing Comparison (Task 5)

Measured on `GET /api/v1/doctors` using `node-cache` (`stdTTL: 60`, key `'doctors:all'`) with server-logged response times (`requestLogger`) and end-to-end HTTP fetch times:

| Request # | `X-Cache: MISS` (Server / Total ms) | `X-Cache: HIT` (Server / Total ms) |
| --- | --- | --- |
| Run 1 | `11 ms` / `16.25 ms` | `2 ms` / `4.59 ms` |
| Run 2 | `7 ms` / `22.39 ms` | `1 ms` / `3.54 ms` |
| Run 3 | `7 ms` / `12.41 ms` | `2 ms` / `4.21 ms` |
| **Average** | **`8.33 ms` / `17.02 ms`** | **`1.67 ms` / `4.11 ms`** |

*(Update with your Postman response times before submitting `[RollNo]_SetB_Report.pdf`.)*

**Interpretation:** Cache HITs are roughly 4×–5× faster than cache MISSes because `node-cache` returns the serialized doctor list directly from RAM without performing a MongoDB query or network round-trip.

---

## 7. Multi-Instance Scaling Analysis (Task 5)

When MediSlot runs across 3 Express instances behind a load balancer, three local-memory features break:
1. **`node-cache`:** Each instance holds an isolated in-memory cache, so invalidating `'doctors:all'` via `PATCH /doctors/:id` on Instance A leaves stale data cached on Instances B and C; **replace with a shared Redis cache** so all instances read and invalidate one central key.
2. **In-process `EventEmitter`:** Events emitted on Instance A are only visible inside Instance A's process and are lost if the instance restarts mid-2s SMS delay; **replace with a durable message queue/broker (e.g., BullMQ with Redis, RabbitMQ, or Kafka)** so background workers process reminders reliably across instances.
3. **Slot-clash check (`findOne` then `create`):** Two concurrent requests for the same doctor/date/slot hitting different instances can both pass `findOne` before either saves (race condition); **add a MongoDB partial unique compound index `{ doctorId: 1, date: 1, timeSlot: 1 }` with `partialFilterExpression: { status: { $ne: 'cancelled' } }`** (or distributed lock/transaction) so the database enforces uniqueness atomically, keeping the API nodes truly stateless.
