# AWDF Practical Examination Explanation — MediSlot

## A. Project Information
- **Project Title:** MediSlot — Clinic Appointment Booking System
- **Problem Statement:** Build a full-stack web platform for a multi-speciality clinic where patients can register, log in, book 30-minute appointments without slot clashes, view and filter their bookings, and cancel appointments, while doctors can manage availability and visit statuses, and frequently read doctor data is cached with asynchronous background reminder processing.
- **Objective:** Replace manual paper-register appointment booking with a validated, role-based, performant React + Express + MongoDB application.
- **Technologies Used:**
  - **Frontend:** React 18, Vite 6, React Router DOM v6, Context API (`AuthContext`), Fetch API, CSS3
  - **Backend:** Node.js, Express.js, Mongoose (MongoDB), JSON Web Tokens (`jsonwebtoken`), `bcrypt`, `node-cache`, Node.js `events` (`EventEmitter`), `dotenv`, `cors`

---

## B. What I Developed
I developed **MediSlot**, a clinic appointment booking platform split into a `/frontend` React SPA and a `/backend` Express REST API connected to MongoDB:
1. Patients can sign up (`POST /api/v1/auth/register`) or sign in (`POST /api/v1/auth/login`), receiving a 1-hour JWT stored in `AuthContext` and `localStorage`.
2. Patients book appointments (`POST /api/v1/appointments`) with live fee calculation (full consultation fee for in-person, 80% rounded fee for video visits) and server-side slot-clash protection (`409 Conflict`).
3. Patients view their bookings (`GET /api/v1/appointments/my`), filter them client-side by status and visit type without extra API calls, and cancel `booked` appointments (`PATCH /api/v1/appointments/:id/cancel`).
4. Doctors access a lazy-loaded `/doctor` route (`React.lazy` + `Suspense`), toggle doctor availability (`PATCH /api/v1/doctors/:id`, invalidating the cache), and move appointments forward step-by-step (`PATCH /api/v1/appointments/:id/status`).
5. `GET /api/v1/doctors` is cached for 60 seconds using `node-cache` (`X-Cache: MISS` / `HIT`), and successful bookings trigger a non-blocking 2-second SMS reminder via a custom `EventEmitter`.

---

## C. Features Implemented
1. **Authentication & Role-Based Access Control:** Password hashing with `bcrypt`, JWT signing (`id`, `role`, `1h` expiry), public registration locked to `role: 'patient'`, `authGuard` middleware, and `authorize(...roles)` middleware.
2. **Client-Side Routing & Auth State:** `AuthContext` manages `{ user, token, role }`, `login()`, and `logout()`. `ProtectedRoute` redirects unauthenticated users to `/`. `NavBar` uses React Router `<Link>` for zero-reload navigation.
3. **Reusable Presentational `AppointmentCard`:** Displays `appointmentNo`, `doctorName`, formatted `DD/MM/YYYY` date, `timeSlot`, `visitType`, `fee`, coloured status pill badge, conditional `VIDEO` badge, and conditional `Cancel` button (`status === 'booked'`).
4. **Live Fee Derivation & Booking Validation:** `BookAppointmentPage` computes `Payable fee: ₹___` during render. Backend `validateAppointment` rejects invalid ObjectIds, past dates, invalid slots, and invalid visit types with `400` before querying MongoDB.
5. **Client-Side Filtering & State Updates:** `MyAppointmentsPage` filters fetched appointments by status and visit type in memory and updates cancelled cards directly from the `PATCH` response without re-fetching.
6. **Lazy Loading:** `DoctorPanel` is loaded via `React.lazy` + `Suspense` (generating a separate `DoctorPanel-*.js` chunk in `vite build`) and redirects non-doctors to `/my-appointments`.
7. **In-Memory Caching (`node-cache`):** `GET /api/v1/doctors` caches under `'doctors:all'` for 60s with `X-Cache: MISS` or `HIT`; `PATCH /api/v1/doctors/:id` deletes the key.
8. **Event-Driven Background Reminder:** `AppointmentEmitter` emits `'appointment-booked'` after saving; `reminderListener.js` simulates a 2-second SMS delay asynchronously with `try/catch` safety so the `201` response is sent immediately.

---

## D. Technologies Explained
- **React & Vite:** Component-based UI library and fast bundler that supports code-splitting (`React.lazy`).
- **React Router DOM:** Handles SPA client-side routes (`/`, `/book`, `/my-appointments`, `/doctor`) without page reloads.
- **Express.js:** Lightweight Node.js framework providing modular routing and a middleware pipeline (`requestLogger`, `authGuard`, `authorize`, `validateAppointment`, `errorHandler`).
- **MongoDB & Mongoose:** Document database and ODM providing schemas, field validators (`required`, `unique`, `enum`, `min`, `max`, `match`), `.populate()`, and compound indexes.
- **JWT (`jsonwebtoken`) & `bcrypt`:** `bcrypt` hashes passwords before saving; `jsonwebtoken` issues signed stateless tokens carrying `{ id, role }`.
- **`node-cache`:** Stores frequently read data (`doctors:all`) in server RAM with automatic TTL expiration.
- **Node.js `EventEmitter`:** Decouples non-blocking background tasks (SMS reminder simulation) from the HTTP request/response cycle.

---

## E. File-by-File Explanation

### Backend (`/backend`)
- `server.js`: Entry point; loads `.env`, connects to MongoDB, registers `reminderListener`, configures CORS/JSON/`requestLogger`, mounts `/api/v1/*` routes, and attaches 404 and global error handlers.
- `config/db.js`: Connects Mongoose to `MONGO_URI`.
- `utils/constants.js`: Centralizes `ALLOWED_TIME_SLOTS`, `VISIT_TYPES`, `APPOINTMENT_STATUSES`, `STATUS_TRANSITIONS`, and `parseUtcMidnightDate()`.
- `utils/cache.js`: Exports a shared `NodeCache({ stdTTL: 60 })` instance and `CACHE_KEYS.DOCTORS_ALL`.
- `models/User.js`: User schema (`name`, `email`, `password` with `select: false`, 10-digit `phone`, `role`).
- `models/Doctor.js`: Doctor schema (`name`, `specialization`, `consultationFee` 100–5000, `isAvailable`).
- `models/Appointment.js`: Appointment schema (`appointmentNo`, `patientId`, `doctorId`, UTC `date`, `timeSlot`, `visitType`, `fee`, `status`) + 2 compound indexes.
- `middleware/requestLogger.js`: Logs `[METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]` on `res.on('finish')`.
- `middleware/authGuard.js`: Validates Bearer JWT and populates `req.user = { id, role }`.
- `middleware/authorize.js`: Checks `req.user.role` against allowed roles; returns `403` otherwise.
- `middleware/validateAppointment.js`: Validates `doctorId`, non-past `date`, `timeSlot`, and `visitType` before DB queries.
- `middleware/errorHandler.js`: Contains `notFoundHandler` (`404`) and `globalErrorHandler` mapping `ValidationError`, `11000`, `CastError`, and JWT errors without leaking stack traces.
- `events/appointmentEvents.js`: Exports a singleton instance of `AppointmentEmitter extends EventEmitter`.
- `listeners/reminderListener.js`: Subscribes to `'appointment-booked'` and logs `[REMINDER] start` and `[REMINDER] done` around a 2-second delay.
- `routes/authRoutes.js`: `POST /register` and `POST /login`.
- `routes/doctorRoutes.js`: `GET /` (cached) and `PATCH /:id` (toggle availability + invalidate cache).
- `routes/appointmentRoutes.js`: `POST /`, `GET /my`, `PATCH /:id/cancel`, and `PATCH /:id/status`.
- `seed.js`: Seeds 4 doctors (1 unavailable) and sample patient/doctor accounts.

### Frontend (`/frontend`)
- `index.html` & `src/main.jsx`: HTML shell and React root wrapped in `BrowserRouter` and `AuthProvider`.
- `src/index.css`: Clinical Editorial UI styling, responsive grids, status pills, and form styles.
- `src/context/AuthContext.jsx`: Provides `{ user, token, role, login, logout }`.
- `src/components/NavBar.jsx`: Navigation links using `<Link>` and role-aware menus + logout button.
- `src/components/ProtectedRoute.jsx`: Guards private routes by checking `token`.
- `src/components/AppointmentCard.jsx`: Presentational card displaying all 7 appointment props and conditional badges/cancel button.
- `src/pages/LoginPage.jsx`: Sign-in and patient registration tabs.
- `src/pages/BookAppointmentPage.jsx`: Controlled booking form with derived live payable fee and booking confirmation.
- `src/pages/MyAppointmentsPage.jsx`: Fetches patient appointments, filters client-side, and handles cancellation in state.
- `src/pages/DoctorPanel.jsx`: Lazy-loaded doctor view that redirects non-doctors to `/my-appointments`.
- `src/App.jsx`: Defines routes and lazy-loads `DoctorPanel` inside `<Suspense>`.

---

## F. Implementation Process
1. Checked workspace and installed backend (`express`, `mongoose`, `jsonwebtoken`, `bcrypt`, `node-cache`, `cors`, `dotenv`) and frontend (`react`, `react-dom`, `react-router-dom`, `vite`) dependencies.
2. Built the MongoDB models, middleware pipeline, EventEmitter/listener, and REST routes in `/backend`.
3. Seeded the database using `node seed.js` and verified all endpoints, caching, and async reminders via HTTP tests.
4. Built `AuthContext`, `NavBar`, `ProtectedRoute`, `AppointmentCard`, and all 4 pages in `/frontend`.
5. Measured `vite build` output before and after `React.lazy` + `Suspense` to verify chunk splitting.

---

## G. Important Code Explanation
- **Server-side Fee & Clash Check (`backend/routes/appointmentRoutes.js`):** Even though the UI computes `payableFee` for display, the backend recalculates `computedFee = visitType === 'video' ? Math.round(doctor.consultationFee * 0.8) : doctor.consultationFee` so clients cannot tamper with prices. `Appointment.findOne({ doctorId, date, timeSlot, status: { $ne: 'cancelled' } })` prevents double-booking while allowing cancelled slots to be re-booked.
- **Derived State in React (`frontend/src/pages/BookAppointmentPage.jsx`):** `payableFee` is computed directly from `selectedDoctor` and `visitType` during render instead of storing duplicate state via `useEffect`, preventing stale state bugs.
- **In-Place State Update on Cancel (`frontend/src/pages/MyAppointmentsPage.jsx`):** `handleCancel(appointmentNo)` finds the appointment's `_id`, sends `PATCH /api/v1/appointments/:id/cancel`, and updates the state array using `prev.map(...)` with `result.data`.

---

## H. Working of the Application
1. User opens `/` (`LoginPage`) and registers or signs in.
2. Backend validates credentials (`bcrypt.compare`) and returns a signed JWT (`1h`).
3. `AuthContext` stores `{ user, token }` and redirects patients to `/my-appointments` (or doctors to `/doctor`).
4. On `/book`, React fetches `GET /api/v1/doctors` (served from `node-cache` on subsequent hits) and lets the patient submit a booking.
5. Express runs `authGuard → authorize('patient') → validateAppointment`, checks availability and slot clash in MongoDB, saves the appointment, emits `'appointment-booked'`, and returns `201` immediately while `reminderListener.js` finishes 2 seconds later.
6. On `/my-appointments`, React loads `GET /api/v1/appointments/my`, filters locally, and cancels `booked` items via `PATCH /api/v1/appointments/:id/cancel`.

---

## I. Testing
All backend endpoints were tested against local MongoDB:
1. `POST /api/v1/auth/register` (with `role: 'doctor'` in body) → `201`, saved as `'patient'`, no password in response.
2. Duplicate email registration → `409` (`Duplicate email: this email already exists.`).
3. `GET /api/v1/doctors` → First request `X-Cache: MISS` (`11 ms` server), next 3 requests `X-Cache: HIT` (`1–2 ms` server).
4. `POST /api/v1/appointments` with past date → `400`; with unavailable doctor → `400`; valid video booking → `201` (`fee: 640`, `80%` of `800`) in `19 ms` before `[REMINDER] done` 2s later.
5. Re-booking same doctor/date/slot → `409`; cancelling it (`PATCH .../cancel`) → `200`; non-owner cancel → `403`; re-booking after cancel → `201`.
6. Doctor status transition (`PATCH .../status`) → `400` if skipping steps; succeeds sequentially `booked → checked-in → in-consultation → completed`.
7. `PATCH /api/v1/doctors/:id` → `200`, invalidates cache (`X-Cache: MISS` on next GET).
8. `npm.cmd run build` in `/frontend` produced `dist/assets/DoctorPanel-BhGC_Zvy.js` (`0.93 kB`) as a separate lazy chunk.

---

## J. Viva Questions and Answers

1. **What is the objective of your project?**  
   To eliminate double-booked clinic slots and slow doctor listings by building a full-stack booking platform with slot-clash checks, role-based access, caching, and non-blocking reminders.
2. **Why did you use React, Express, and MongoDB?**  
   React handles component-driven state and routing, Express provides a clean REST middleware pipeline, and Mongoose gives schema validation and indexing on MongoDB documents.
3. **What is the purpose of `AuthContext`?**  
   It shares `{ user, token, role, login, logout }` globally across components without prop drilling and persists login state in `localStorage`.
4. **How does `ProtectedRoute` work?**  
   It reads `token` from `useAuth()`. If `token` is missing, it returns `<Navigate to="/" replace />`; otherwise it renders `children`.
5. **Why is `AppointmentCard` kept presentational?**  
   It only receives props and calls `onCancel(appointmentNo)` on click without calling `fetch`, making it reusable and decoupled from API logic.
6. **Why did you derive `payableFee` during render instead of `useState`?**  
   Because `payableFee` depends directly on `doctorId` and `visitType`. Computing it during render avoids redundant state and synchronization bugs.
7. **How does `React.lazy` improve performance?**  
   It splits `DoctorPanel` into a separate JavaScript chunk (`DoctorPanel-*.js`) so patients never download doctor-only code unless `/doctor` is opened.
8. **What happens inside `requestLogger.js`?**  
   It records `Date.now()` before `next()` and attaches a `res.on('finish')` listener to log the method, path, final status code, and elapsed milliseconds after the response is sent.
9. **What is the difference between `authGuard` and `authorize`?**  
   `authGuard` checks authentication (verifying the JWT and returning `401` if invalid/missing), whereas `authorize(...roles)` checks authorization (returning `403` if `req.user.role` is not permitted).
10. **Why validate the appointment body in `validateAppointment` before querying MongoDB?**  
    Checking ObjectId format, future dates, and allowed slots first fails fast with `400` and avoids unnecessary database round-trips.
11. **Why store appointment dates at midnight UTC?**  
    Normalizing `YYYY-MM-DD` to `T00:00:00.000Z` ensures two bookings on the same calendar day have identical `Date` timestamps for exact slot-clash matching.
12. **How do you prevent double-booking while allowing cancelled slots to be reused?**  
    `Appointment.findOne({ doctorId, date, timeSlot, status: { $ne: 'cancelled' } })` ignores cancelled appointments, so a cancelled slot becomes available again.
13. **Why use `select: false` on the User `password` field?**  
    It excludes the hashed password from normal Mongoose queries by default; login explicitly opts in with `.select('+password')`.
14. **How does `node-cache` work in `GET /api/v1/doctors`?**  
    It checks `cache.get('doctors:all')`. On a hit it returns cached data immediately with `X-Cache: HIT`; on a miss it queries MongoDB, caches for 60s, and sets `X-Cache: MISS`. `PATCH /doctors/:id` calls `cache.del('doctors:all')`.
15. **Why use `EventEmitter` for SMS reminders instead of `await` inside the route?**  
    Waiting 2 seconds inside `POST /appointments` would delay the user's `201` response. Emitting `'appointment-booked'` triggers the listener asynchronously so the HTTP response returns in milliseconds.
16. **What happens if `node-cache` and `EventEmitter` are deployed across 3 backend instances?**  
    Each instance would have separate memory caches and local events, and concurrent slot checks could race; in production we would replace them with Redis caching, a message queue (e.g., BullMQ), and a MongoDB partial unique index.
