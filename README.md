# SwiftParcel Courier Booking & Tracking System

ITUE301 practical exam · Set A · Roll number D25DIT087 · Batch C

The public repository name is `itue301-exam-D25DIT087-C`. Set A determines the problem and the report name. Batch C determines the repository suffix.

## Problem statement

SwiftParcel currently takes bookings by phone and tracks them in a spreadsheet. Customers need to book parcels and see their own shipments. Delivery agents need to advance shipment status and toggle hubs. Concurrent status changes must stay consistent. Hub reads should be fast, and a booking should return as soon as the parcel is saved while its simulated notification continues in the background.

The exam has five tasks worth four marks each. Use React with Vite, Express, MongoDB with Mongoose, bcrypt, jsonwebtoken, node-cache, and Node.js events. The exam permits AI tools and requires you to explain the submitted code during viva.

## Project structure

The top-level folders are scaffolded. The following tree is the implementation target. The exam specifies `frontend/`, `backend/`, `components/`, `pages/`, `middleware/`, and the event and listener paths. The remaining file names group related code by responsibility.

```text
AWDF_Exam/
  README.md
  .gitignore
  .env.example
  frontend/
    package.json
    index.html
    vite.config.js
    src/
      main.jsx
      App.jsx
      components/
        NavBar.jsx
        ProtectedRoute.jsx
        ParcelCard.jsx
      pages/
        LoginPage.jsx
        BookParcelPage.jsx
        MyParcelsPage.jsx
        AgentPanel.jsx
      context/AuthContext.jsx
      api/client.js
      utils/parcelCharge.js
      styles.css
  backend/
    package.json
    server.js
    config/db.js
    models/
      Customer.js
      Hub.js
      Parcel.js
    routes/
      authRoutes.js
      hubRoutes.js
      parcelRoutes.js
    controllers/
      authController.js
      hubController.js
      parcelController.js
    middleware/
      requestLogger.js
      authGuard.js
      authorize.js
      validateParcel.js
      notFound.js
      errorHandler.js
    services/
      parcelCharge.js
      hubCache.js
    events/parcelEvents.js
    listeners/notificationListener.js
    scripts/seedHubs.js
```

## Task 1 · React components, routing, and state

| Route | Page | Access |
| --- | --- | --- |
| `/` | `LoginPage` | Public |
| `/book` | `BookParcelPage` | Signed in |
| `/my-parcels` | `MyParcelsPage` | Signed in |
| `/agent` | `AgentPanel` | Signed in as agent. Other signed-in roles go to `/my-parcels`. |

- Use React Router and `Link` for navigation. `AuthContext` holds `{ customer, token, role }`, `login()`, and `logout()`. `ProtectedRoute` redirects a visitor without a token to `/`.
- `LoginPage` submits credentials to the login endpoint and updates `AuthContext` with the returned token and profile. Put customer registration on the same page as a secondary action. Route customers to My Parcels and agents to the Agent Panel on successful login.
- `ParcelCard` displays `trackingId`, `destinationCity`, `weightKg`, `serviceType`, `status`, and `charge`. Map booked to blue, in-transit to orange, out-for-delivery to purple, delivered to green, and cancelled to grey. Show `EXPRESS` only for express parcels. Show Cancel only for a booked parcel and invoke `onCancel(trackingId)`. The page owns the API call.
- Control the origin hub, destination city, weight, and service inputs with `useState`. Derive the estimate during render. Compute `50 + 20 × weightKg`, multiply by 1.5 for express, then round once to the nearest rupee. A 2 kg express parcel costs ₹135.
- Design the interface as a classic dispatch counter. Use a warm paper background, navy typography, restrained red accents, and parcel slips with a prominent tracking ID. Pair the booking form with a waybill-style quote on wide screens and stack them on mobile. Give My Parcels a dispatch ledger layout with the filter next to the heading and readable status pills. Keep error, loading, and empty states in the main content area.

## Task 2 · API integration and lazy loading

- Use fetch and read the backend origin from `VITE_API_URL`. Configure Express CORS for the Vite development origin. Send the JWT as `Authorization: Bearer <token>` for protected calls.
- In `MyParcelsPage`, fetch `GET /api/v1/parcels/my` in `useEffect`. Hold `parcels`, `loading`, and `error` as state. Clear loading when the request settles. Show “Unable to load your parcels. Please try again.” on failure. On 401, log out and return to `/`.
- Render one `ParcelCard` per API result. Derive the visible list from the fetched array and the filter selection. Include All, booked, in-transit, out-for-delivery, delivered, and cancelled. Changing the filter does not send a request.
- Book with `POST /api/v1/parcels` and display the returned `trackingId`. Get the hub choices from `GET /api/v1/hubs`.
- For cancellation, let the page map the card’s tracking ID to the parcel’s MongoDB `_id`. Send `PATCH /api/v1/parcels/:id/cancel` and replace just the matching parcel in state with the updated response. Preserve the populated hub fields in that response.
- First build with an eager import of `AgentPanel`. Then switch to `React.lazy` with `Suspense` and “Loading agent tools…” as the fallback. The role check must run before mounting the lazy component. The exam requires an agent heading and a status-update placeholder. The status update itself is tested through the API.

Record the main JavaScript bundle from both `npm run build` runs using the same unit and measurement column.

| Build | Main JS size |
| --- | --- |
| Before lazy loading | Pending measurement |
| After lazy loading | Pending measurement |

Capture the build output showing the separate `AgentPanel` chunk and the DevTools Network tab under Slow 3G showing it first downloads on opening `/agent`. Disable the browser cache and start the demonstration on a different route.

## Task 3 · REST API, authentication, and middleware

All paths below start with `/api/v1`.

| Method | Path | Access | Result |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Create a customer with a bcrypt hash and force role `customer`. |
| POST | `/auth/login` | Public | Verify the password and issue a 1-hour JWT with `id` and `role`. |
| GET | `/hubs` | Public | List hubs and report cache status. |
| PATCH | `/hubs/:id` | Agent | Toggle `isOperational` and invalidate the cache. |
| POST | `/parcels` | Customer | Validate the input, price and save the parcel, then return 201. |
| GET | `/parcels/my` | Customer | List the signed-in customer’s parcels, newest first. |
| PATCH | `/parcels/:id/cancel` | Owner only | Cancel a booked parcel. Return 403 for another user’s parcel. |
| PATCH | `/parcels/:id/status` | Agent | Move the parcel forward by exactly one status. |

- Mount `requestLogger` first, then JSON parsing, the routers, `notFound`, and `errorHandler` last. Log method, path, final status, and elapsed milliseconds on `res.on('finish')`.
- On every protected endpoint, `authGuard` verifies the Bearer JWT, sets `req.user = { id, role }`, and returns 401 for missing, invalid, or expired tokens. Run `authorize(...roles)` on role-restricted endpoints and apply an ownership check on cancellation.
- Run `validateParcel` before the first database call. Reject blank destination city, non-numeric weight, and an unsupported service type with 400. Check range and references as part of the booking flow. Return structured error JSON with `success: false` and `message`. Include validation messages where applicable and keep stack traces and password hashes out of all responses.
- Test 200, 201, 400, 401, 403, 404, 409, and 500 where applicable, using Postman or Thunder Client for the API. Register a second account and set its role to `agent` directly in MongoDB. Log in again to obtain a fresh agent token. Keep `admin` in the role enum as specified. The brief assigns no admin endpoint or page.

**Richardson Maturity Model.** The planned API reaches Level 2 by exposing resource-oriented URLs, using HTTP verbs, and returning meaningful HTTP status codes.
Level 3 would add hypermedia controls for state changes. The specified API uses fixed routes.

## Task 4 · MongoDB, validation, and business rules

Set explicit MongoDB collection names `Customer`, `Hub`, and `Parcel` so Mongoose does not pluralize them. Enable timestamps on each schema.

| Collection | Fields and rules |
| --- | --- |
| `Customer` | Required name, required unique lowercase email, required hash with `select: false`, string phone, role enum `customer\|agent\|admin` defaulting to `customer`. |
| `Hub` | Required name and city, required pincode matching exactly six digits, Boolean `isOperational` defaulting to true. |
| `Parcel` | Required unique `trackingId`, required `customerId` and `originHubId` references, required `destinationCity`, required numeric `weightKg` from 0.1 to 30, service enum `standard\|express` defaulting to `standard`, charge min 0, status enum `booked\|in-transit\|out-for-delivery\|delivered\|cancelled` defaulting to `booked`. |

- Index parcels on `{ customerId: 1, createdAt: -1 }`. Seed at least three hubs, including one non-operational hub.
- Booking takes the customer ID from the authenticated user. Look up the origin hub and return 400 if missing or closed. Generate a unique tracking ID, calculate the charge on the server regardless of any client-supplied charge, and return 201 after saving.
- List parcels by `req.user.id`, newest first, and populate `originHubId` with `name city`.
- Cancel only from `booked`. Status updates follow `booked → in-transit → out-for-delivery → delivered`. Reject repeated, skipped, and backward moves with 400. Use an atomic update that matches the expected current status so competing requests cannot overwrite a state change. Use an atomic toggle for hub status as well.
- Map Mongoose validation errors to 400 with a list of messages, duplicate-key errors (11000) to 409, and invalid ObjectIds to 400. Use a valid but nonexistent parcel ID to verify 404. Capture at least one Task 4 400 or 409 response for the report.

## Task 5 · Hub cache, event listener, and scaling

- Use one node-cache key for the hub list and a 60-second TTL. Return `X-Cache: MISS` when reading MongoDB and `X-Cache: HIT` when using the cached data. Invalidate the key after a successful hub toggle so the next GET is a MISS with the updated data.
- Measure three MISS and three HIT response times in Postman. A successful agent hub PATCH or TTL expiration produces the next MISS. Pair each MISS with a GET for its HIT sample. Verify each response header and capture MISS followed by HIT.

| Postman GET /hubs | Run 1 (ms) | Run 2 (ms) | Run 3 (ms) | Average (ms) |
| --- | --- | --- | --- | --- |
| MISS | Pending | Pending | Pending | Pending |
| HIT | Pending | Pending | Pending | Pending |

Add one sentence interpreting the measured difference after recording the timings.

- Extend `EventEmitter` in `events/parcelEvents.js` and export one shared instance. Register `listeners/notificationListener.js` once at startup. After a parcel is saved, emit `parcel-booked` with tracking ID, destination city, and customer email. The listener logs timestamped `[NOTIFY] start` and `[NOTIFY] done` around a two-second simulated SMS and catches and logs its own errors.
- Return the booking 201 without awaiting the two-second delay. Capture terminal output in which the request logger's POST 201 line and elapsed time appear before `[NOTIFY] done`.

**Scaling analysis.** Behind a load balancer, each of the three processes would have its own node-cache. A hub change would invalidate only one process, leaving the others with stale data.
An in-process EventEmitter delivers an event only to listeners on that process. A restart can lose notification work.
Use shared Redis for the hub cache and a durable queue with retryable workers for notifications. Keep API instances stateless so any one of them can serve the next request.

## Implementation order and checkpoints

| Phase | Work | Checkpoint |
| --- | --- | --- |
| 1. Setup | Create Vite and Express packages, configure MongoDB and env, define schemas and seed hubs. | MongoDB connects. Three hubs exist, including one closed hub. |
| 2. API | Build auth, errors, logger, and eight routes. Add atomic status transitions. | Postman demonstrates role checks, booking, listing, cancellation, and status rules. |
| 3. Core frontend | Add routes, auth, booking estimate, waybill design, parcel list, filtering, and cancellation. Start with an eager AgentPanel import. | Customer can book and cancel. An agent can open the panel. |
| 4. Lazy-load evidence | Measure the eager build, then switch to a dynamic import and measure again. | README has both values. Build output and Slow 3G Network screenshots show the split. |
| 5. Cache and event evidence | Add the cache and notification listener. Measure timings and check response order. | Cache invalidation works. The 201 log appears before the notification finishes. |
| 6. Submission | Run the demo end to end, complete README and report, push the final commit, verify the public GitHub page. | Public repository, final commit SHA, and report are ready for the faculty form. |

## Run and demo steps to verify after implementation

1. Start a local MongoDB instance or provide an Atlas connection string you can access. Copy the root `.env.example` to `backend/.env` and set `MONGO_URI`, `JWT_SECRET`, and `PORT`. Copy the commented Vite setting to `frontend/.env` as an active variable.
2. In `backend/`, run `npm install`, the planned `npm run seed:hubs` command, and `npm start` or `node server.js`.
3. In `frontend/`, run `npm install` and `npm run dev`. Open the Vite address and register a customer through the app.
4. Register an additional account, change its role directly in MongoDB to `agent`, and log in again. Use a separate customer token for booking and demonstrate a second customer getting 403 when cancelling someone else’s parcel.

## Submission and personal checklist

- Use your own GitHub account and verify the exact public repo name. Keep real `.env` files out of commits and commit the root `.env.example`.
- Verify the README contains working startup commands, MongoDB setup, the Richardson level and two-line justification, a two-row build measurement table, six raw cache timings and their averages with an interpretation, and the scaling analysis.
- Collect these screenshots for `D25DIT087_SetA_Report.pdf`:
  1. My Parcels with ParcelCards, status badges, and the status filter.
  2. Postman showing `POST /api/v1/parcels` returning 201.
  3. Postman showing a Task 4 validation or conflict response with status 400 or 409.
  4. Build output showing the separate AgentPanel chunk and DevTools Network showing its download under Slow 3G.
  5. Postman response headers showing `X-Cache: MISS` followed by `X-Cache: HIT`.
  6. Backend console showing the POST response logged before `[NOTIFY] done`.
  7. MongoDB Compass or Atlas showing a saved Parcel document.
- Be ready to explain the pricing formula, the difference between frontend route guards and backend authorization, why the status update matches the current status in MongoDB, the cache invalidation, and why the notification finishes after the HTTP response.
- Submit the public repository link, the final pushed commit SHA, and `D25DIT087_SetA_Report.pdf` through the Google Form shared by faculty before the exam window closes.
