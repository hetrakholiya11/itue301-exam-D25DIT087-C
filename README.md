# SwiftParcel Courier Booking & Tracking System

ITUE301 practical exam · Set A · Roll number D25DIT087 · Batch C

The public repository name is `itue301-exam-D25DIT087-C`. Set A determines the problem and the report name. Batch C determines the repository suffix.

## Problem statement

SwiftParcel currently takes bookings by phone and tracks them in a spreadsheet. Customers need to book parcels and see their own shipments. Delivery agents need to advance shipment status and toggle hubs. Concurrent status changes must stay consistent. Hub reads should be fast, and a booking should return as soon as the parcel is saved while its simulated notification continues in the background.

The exam has five tasks worth four marks each. Use React with Vite, Express, MongoDB with Mongoose, bcrypt, jsonwebtoken, node-cache, and Node.js events. The exam permits AI tools and requires you to explain the submitted code during viva.

## Project structure

The exam specifies `frontend/`, `backend/`, `components/`, `pages/`, `middleware/`, and the event and listener paths. The remaining files group related code by responsibility.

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
        AdminPage.jsx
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
        adminRoutes.js
    controllers/
      authController.js
      hubController.js
      parcelController.js
        adminController.js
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
| `/book` | `BookParcelPage` | Customer |
| `/my-parcels` | `MyParcelsPage` | Customer |
| `/agent` | `AgentPanel` | Delivery agent |
| `/admin` | `AdminPage` | Admin operations overview |

- Use React Router and `Link` for navigation. `AuthContext` holds `{ customer, token, role }`, `login()`, and `logout()`. `ProtectedRoute` redirects a visitor without a token to `/` and sends a signed-in user to their own landing page if the route requires a different role.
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
- The eager build imported `AgentPanel` directly. The current build uses `React.lazy` and `Suspense` with “Loading agent tools…” as the fallback. The role check runs before mounting the component. In the agent panel, search for the tracking ID printed on the waybill, check the current status, and select the next available step. Agents can also toggle a hub directly from the list.

Record the main JavaScript bundle from both `npm run build` runs using the same unit and measurement column.

| Build | Main JS size |
| --- | --- |
| Before lazy loading | 282.16 kB (88.68 kB gzip) |
| After lazy loading | 279.85 kB (88.49 kB gzip) |

Both builds used the same Vite configuration. The lazy build emitted a separate 3.73 kB `AgentPanel` chunk (1.52 kB gzip).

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
- Test 200, 201, 400, 401, 403, 404, 409, and 500 where applicable, using Postman or Thunder Client for the API. Register a second account and set its role to `agent` directly in MongoDB. Log in again to obtain a fresh agent token.

**Richardson Maturity Model.** The API reaches Level 2 by exposing resource-oriented URLs, using HTTP verbs, and returning meaningful HTTP status codes.
Level 3 would add hypermedia controls for state changes. The specified API uses fixed routes.

The agent panel uses an additional agent-only `GET /api/v1/parcels/lookup?trackingId=…` endpoint to find an exact tracking ID. The lookup returns the destination, current status, and next allowed status. The panel uses the internal parcel ID from that result when calling the required status endpoint.

### Optional admin overview

An admin can sign in at `/admin` to view parcel counts across all statuses, the 15 most recent matching shipments, and hub availability. The read-only `GET /api/v1/admin/overview` endpoint requires an admin JWT. It accepts the optional `status` and `trackingId` query parameters. Tracking ID search supports case-insensitive partial matches, and both filters can be applied together. Filters apply to the shipment list. Status counts always reflect all parcels, and hub availability uses the same cache as the public hub list.

To demonstrate the overview, register a separate account, set that account’s role to `admin` directly in MongoDB, and sign in again.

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

The hub list uses a single node-cache key with a 60-second TTL. The API returns `X-Cache: MISS` when it reads MongoDB and `X-Cache: HIT` when it serves the cached list. A successful hub toggle clears the cache.

### Postman cache measurements

1. Create a **List Hubs** request for `GET http://localhost:3000/api/v1/hubs`. Send it once and copy the `_id` of an operational hub.
2. Create a **Toggle Hub** request for `PATCH http://localhost:3000/api/v1/hubs/<hubId>`. Replace `<hubId>` with that ID. Use the agent’s Bearer token and leave the body empty.
3. Send **Toggle Hub** and confirm it returns **200**. Immediately send **List Hubs** twice. In the response Headers, confirm the first GET shows `X-Cache: MISS` and the second shows `X-Cache: HIT`. Record each response time in milliseconds.
4. Repeat step 3 for three pairs in total. Save one MISS screenshot and the following HIT screenshot with both the header and response time visible. Toggle the hub one more time to restore its original status.

| Postman GET /hubs | Run 1 (ms) | Run 2 (ms) | Run 3 (ms) | Average (ms) |
| --- | --- | --- | --- | --- |
| MISS | Pending | Pending | Pending | Pending |
| HIT | Pending | Pending | Pending | Pending |

**Postman interpretation:** Pending. After recording the timings, average each row using `(Run 1 + Run 2 + Run 3) / 3`. Replace this paragraph with one sentence comparing the results, such as “In Postman, cache hits averaged ___ ms and cache misses averaged ___ ms.”

The local Node.js verification run measured MISS at 14.3, 15.7, and 15.2 ms (15.1 ms average) and HIT at 13.8, 13.6, and 14.4 ms (13.9 ms average). Hits averaged 1.1 ms faster when calculated from the unrounded means. The loopback setup and small hub list kept the gap small. Repeat the measurements in Postman for the required exam evidence.

### Non-blocking notification and scaling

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

## Run locally

Use Node.js 24 and a running MongoDB instance. The project was verified against MongoDB 7.0 on Windows.

1. Copy the root `.env.example` to `backend/.env`. Set a random `JWT_SECRET` and the `MONGO_URI` for your local server or Atlas database. Generate a secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
2. In `backend/`, run `npm ci`, `npm run seed:hubs`, and `npm start` (or `node server.js`). The API listens at `http://127.0.0.1:3000` by default. The seed script preserves the state of existing hubs.
3. In a second terminal, run `npm ci` and `npm run dev` from `frontend/`. Open `http://localhost:5173`. The Web app defaults to `http://localhost:3000` for the API. To change it, set `VITE_API_URL` in `frontend/.env` to the API origin. Set `FRONTEND_ORIGIN` in `backend/.env` if you change the web app’s serving origin.
4. To test the production build, run `npm run build` and `npm run preview` from `frontend/` and open `http://localhost:4173`.

### Demonstrate the roles

1. Register a customer through the app. Book a 2 kg express parcel from an open hub, verify the ₹135 quote and receipt, then open My Parcels and use the status filter.
2. Register a second account. In MongoDB Compass, open the `Customer` collection, find that account by email, and change `role` to `agent`. Sign in with that account to get a new agent JWT.
3. Paste the booked parcel’s `SP-…` tracking ID into the Agent Panel, click **Find parcel**, and choose **Move to in transit**. Use a hub action to confirm that availability changes reach the booking form. Book another parcel to demonstrate cancellation while its status is booked.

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
