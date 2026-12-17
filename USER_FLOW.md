# USER_FLOW.md — PaperTrack AI
### Path 04: The Dunder Mifflin Supply Chain Disaster
### Checkpoint 1 · Working First Version

> **Legend used throughout this document**
> - ✅ **Exists** — code is present in the repository right now.
> - 🔧 **Needs modification** — code exists but must be changed to support PaperTrack AI.
> - ➕ **Proposed addition** — nothing exists yet; this is work that must be built.
> - 📋 **Recommended** — high value, low effort; worth building but not mandatory for Checkpoint 1.
> - ❗ **Decision required** — the team must agree before anyone writes code.

---

## Existing Backend Audit

> Read every file in `backend/src/` before writing this document. The findings below are factual, not assumed.

### What exists and can be used as-is

| File | What it provides |
|------|-----------------|
| `src/index.js` | ✅ Entry point. Loads `.env`, calls `connectDB()`, starts `app.listen(3000)`. Fully working. |
| `src/app.js` | ✅ Express app with CORS (reads `CORS_ORIGIN` from env), JSON + urlencoded + cookie-parser middleware, root `GET /`, API router mounted at `/api/v1`, `notFound` + `errorHandler` wired. Fully working. |
| `src/config/db.js` | ✅ `mongoose.connect(MONGODB_URI)`. Throws clearly if `MONGODB_URI` is missing. Fully working. |
| `src/routes/index.js` | ✅ Central router at `/api/v1`. Currently mounts only `healthRoutes`. Ready to have new routes added. |
| `src/routes/health.routes.js` | ✅ `GET /api/v1/health` → `healthCheck`. Works today. |
| `src/controllers/health.controller.js` | ✅ Returns `{ success, message, uptime, timestamp, database }`. Works today. |
| `src/middlewares/error.middleware.js` | ✅ `notFound` (404) and global `errorHandler`. All new controllers inherit these automatically. |
| `src/utils/asyncHandler.js` | ✅ `asyncHandler(fn)` — promise wrapper for async route handlers. All new controllers must use this. |
| `backend/.env` | ✅ Created. Contains `PORT=3000`, `MONGODB_URI`, `CORS_ORIGIN=http://localhost:5173`. |

### What exists but is a placeholder only

| File | Current state | What to do |
|------|--------------|------------|
| `src/models/sample.model.js` | ✅ Exists as a commented template showing the Mongoose schema pattern. Contains fields `name` and `isActive` only — no shipment data. | 🔧 Use as the structural pattern for the new `Shipment` model. Do not modify `sample.model.js` itself. |

### What does not exist — proposed additions required

| Missing piece | What needs to be built | Owner |
|---------------|----------------------|-------|
| `src/models/shipment.model.js` | ➕ Mongoose `Shipment` schema (fields TBD — see Section 15, D-02 and D-03) | Member 1 |
| `src/controllers/shipment.controller.js` | ➕ Handlers for create, list, get one, update status | Member 1 |
| `src/routes/shipment.routes.js` | ➕ Express router registering shipment endpoints | Member 1 |
| Registration in `src/routes/index.js` | 🔧 One `router.use('/shipments', shipmentRoutes)` line to add | Member 1 |
| `src/utils/sseBroadcaster.js` (or equivalent) | ➕ Module that manages connected SSE client list and writes events (❗ pending D-01 transport decision) | Member 2 |
| `GET /api/v1/shipments/stream` route + handler | ➕ SSE endpoint that sets headers and registers the client (❗ pending D-01) | Member 2 |
| Integration: status update controller calls broadcaster | ➕ After Mongoose save, the controller calls `broadcast(event)` | Member 1 + Member 2 |

### Confirmed: no real-time layer exists

There is no WebSocket server, no SSE handler, no event emitter, no message broker, and no polling mechanism anywhere in the existing backend. The real-time layer must be built from scratch.

---

## Existing Frontend Audit

### What exists and can be used as-is

| File | What it provides |
|------|-----------------|
| `src/main.jsx` | ✅ `createRoot`, `StrictMode`, `<Toaster position="top-right" />` from react-hot-toast already mounted globally. All toast calls work immediately in any component. |
| `src/lib/utils.js` | ✅ `cn()` utility (clsx + tailwind-merge). Use in every component for conditional class names. |
| `src/components/ui/button.jsx` | ✅ shadcn-style `Button` with `variant` (default/secondary/outline/ghost) and `size` (default/sm/lg) props. Ready to use. |
| `src/index.css` | ✅ Tailwind v4 with CSS custom properties: `--color-background`, `--color-foreground`, `--color-primary`, `--color-secondary`, `--color-muted`, `--color-border`, `--radius-md`. Use these tokens in new components. |
| `vite.config.js` | ✅ **Proxy confirmed:** all `/api` requests from the frontend are forwarded to `http://localhost:3000`. Frontend code must call `/api/v1/...` (relative path, no hostname). No CORS issues in development. `@` alias resolves to `./src`. |
| `components.json` | ✅ shadcn/ui configured (new-york style, JSX not TSX, lucide icons). Additional shadcn components can be added with `npx shadcn@latest add <component>`. |
| `jsconfig.json` | ✅ `@/*` path alias configured for imports. |
| `src/config/firebase.js` | ✅ Gracefully no-ops when env keys are absent. Exports `auth`, `db`, `analytics` as `null`. Safe to leave in place — it does not break anything if unused. |

### What exists but must be replaced

| File | Current state | What to do |
|------|--------------|------------|
| `src/pages/Home.jsx` | 🔧 Starter demo page (counter atom + Firebase check UI). Not a shipment dashboard. | Replace with the shipment tracking dashboard. Keep the same file path so `App.jsx` needs no change. |
| `src/atoms/app.atom.js` | 🔧 Contains `userAtom` and `countAtom` only. No shipment state. | ➕ Add shipment-related atoms (see Section 7). Keep `userAtom` and `countAtom` in place — do not delete them. |

### What does not exist — proposed additions required

| Missing piece | What needs to be built | Owner |
|---------------|----------------------|-------|
| Shipment-related Jotai atoms | ➕ `shipmentsAtom`, `activityFeedAtom`, `connectionStatusAtom`, `shipmentFilterAtom` | Member 3 |
| Dashboard layout component | ➕ Top bar, filter bar, two-panel layout | Member 3 |
| Shipment table component | ➕ Live-updating rows, status badges | Member 3 |
| Activity feed component | ➕ Reverse-chronological event list | Member 3 |
| SSE client hook | ➕ `useShipmentStream` — opens `EventSource`, updates atoms, handles reconnect | Member 3 |
| Search and filter UI (📋) | ➕ Text input + status dropdown, client-side derived atom | Member 3 |
| Create shipment modal (📋) | ➕ Form calling `POST /api/v1/shipments` | Member 3 |
| Shipment detail drawer (📋) | ➕ Slide-over with status history timeline | Member 3 |

---

## 1. Overview

This document describes how users interact with PaperTrack AI — from opening the dashboard for the first time, through creating and tracking shipments, to watching live status updates stream in without refreshing the page.

The document is grounded in what the existing codebase actually contains, not what was assumed before inspection. Every flow identifies which parts use existing code and which parts require new code.

**Relationship to `PRD.md`:** All confirmed requirements here map to a CFR or PFR in the PRD. Where this document marks something as recommended, the PRD agrees it is optional for Checkpoint 1.

---

## 2. User Roles

### Confirmed hackathon stakeholders

| Role | How they interact |
|------|------------------|
| **Judge** | Walks through the live, running application at Checkpoint 2. Must see shipments load, status changes arrive without refresh, and the activity feed update live. |
| **Coordinator** | Accesses the GitHub repository via the submission form. Does not interact with the running application. |

### Proposed application users
> These roles are not specified in the Checkpoint 1 memo. They are assumed in order to produce a runnable system.

| Role | How they interact |
|------|------------------|
| **Operations / Dispatch Monitor** | Opens the dashboard to view all current paper shipments. Watches status badges update live without refreshing. Primary consumer of the UI. |
| **Event Producer / Simulator Operator** | Creates new shipments and fires status updates — either via the simulator script (Member 4) or a "+ New Shipment" button in the UI. Drives the live demo at Checkpoint 2. |

---

## 3. Primary End-to-End User Journey

> ✅ Confirmed: track every paper shipment and reflect status updates in real time (CFR-01, CFR-02).  
> The sequence below is ➕ proposed to satisfy those requirements end-to-end.

```
1.  User opens http://localhost:5173.
2.  React app mounts. App.jsx renders Home.jsx (to be replaced with the dashboard).
3.  Dashboard calls GET /api/v1/shipments via the Vite proxy → Express → MongoDB.
4.  Existing asyncHandler + errorHandler middleware handles errors automatically.
5.  Shipments are written into Jotai shipmentsAtom. Table renders.
6.  Concurrently, EventSource opens GET /api/v1/shipments/stream (SSE — proposed).
7.  Connection badge in top bar shows "Live".
8.  Simulator or UI form creates a shipment → POST /api/v1/shipments.
9.  Express saves it via Mongoose, calls the SSE broadcaster.
10. Frontend receives shipment.created event → table row appears without refresh.
11. Status update arrives → PATCH /api/v1/shipments/:id/status.
12. Express updates MongoDB, broadcasts shipment.updated event.
13. Table row status badge updates live. Activity feed prepends a new entry.
14. Judge observes the full flow end-to-end.
```

**Existing infrastructure this journey uses:**
- Steps 3–4: `app.js` routing, `asyncHandler`, `errorHandler` ✅
- Step 4 (error path): `notFound` + `errorHandler` ✅
- Step 8–9: `asyncHandler`, `connectDB`, Mongoose (model is ➕ missing)
- Steps 6, 10, 12–13: SSE layer entirely ➕ missing

---

## 4. Initial Dashboard Loading Flow

### Step-by-step

| Step | Action | Code involved |
|------|--------|--------------|
| 1 | Browser opens `http://localhost:5173` | ✅ Vite dev server, `index.html`, `main.jsx` |
| 2 | React mounts `<App />` → renders `<Home />` (to be replaced with dashboard page) | 🔧 `App.jsx` stays; `Home.jsx` is replaced |
| 3 | On mount, dashboard calls `GET /api/v1/shipments` (relative URL, proxied by Vite) | ➕ New shipments endpoint |
| 4 | UI shows loading state (skeleton or spinner) | ➕ New component state |
| 5a | 200 response: shipments array → written to `shipmentsAtom` → table renders | ➕ New atom + component |
| 5b | Empty array: empty-state message shown | ➕ New component state |
| 5c | Network / 5xx error: error banner + toast | ✅ `react-hot-toast` Toaster already in `main.jsx` |
| 6 | Concurrently: `EventSource` opens `GET /api/v1/shipments/stream` | ➕ New SSE endpoint + client hook |
| 7 | Connection badge → "Live" (green) | ➕ New `connectionStatusAtom` + UI |

### Key fact from the codebase

The Vite proxy in `vite.config.js` forwards all `/api` requests to `http://localhost:3000`. Frontend code must use **relative paths** (e.g., `fetch('/api/v1/shipments')`), not `http://localhost:3000/api/v1/shipments`. No `VITE_API_URL` environment variable is needed during development.

### State transition map

```
App Mount
  ├─► GET /api/v1/shipments
  │     ├─ 200 + data   → shipmentsAtom populated → Table rendered
  │     ├─ 200 + []     → Empty state shown
  │     └─ Error        → Error banner + toast (react-hot-toast ✅)
  │
  └─► EventSource /api/v1/shipments/stream
        ├─ Connected    → connectionStatusAtom = "live"   → green badge
        └─ Failed       → connectionStatusAtom = "reconnecting" → amber badge
```

---

## 5. Shipment Creation Flow

> ➕ Proposed — the entire creation pathway must be built. The Checkpoint 1 memo requires tracking every shipment (CFR-01) but does not specify a creation mechanism.

### Entry paths — both hit the same endpoint

| Path | Description | Required for CP1? |
|------|-------------|-----------------|
| **Simulator script** | Node.js script (Member 4) sends `POST /api/v1/shipments`. Seeded data for the judge walkthrough. | ➕ Yes — mandatory demo path |
| **UI form modal** | "+ New Shipment" button opens a modal form | 📋 Recommended — cleaner demo |

### UI creation flow (recommended)

1. User clicks "+ New Shipment" in the top bar.
2. Modal opens with fields: Shipment ID (or auto-generated — ❗ D-06), Origin, Destination, Paper Type, Quantity.
3. User submits.
4. Frontend `POST /api/v1/shipments` with JSON body.
5. While waiting: button spinner, fields disabled.
6. **201 response:** modal closes. No manual list refetch — the SSE event delivers the new row.
7. **400 response:** inline validation errors inside modal. Modal stays open.
8. **Network error:** toast via react-hot-toast ✅ already mounted.

### Backend creation flow (Member 1 — all ➕ new)

```
POST /api/v1/shipments
  → shipmentRoutes.js (new)
  → shipment.controller.js → createShipment handler (new)
    → asyncHandler wraps it ✅ (exists)
    → Validate required fields → 400 if missing
    → new Shipment({ ...body, status: "CREATED", statusHistory: [initial entry] })
    → shipment.save() via Mongoose → MongoDB
    → sseBroadcaster.broadcast({ type: "shipment.created", ...shipment })  (new)
    → res.status(201).json({ success: true, data: shipment })
```

The `errorHandler` middleware ✅ catches any thrown error automatically — no try/catch needed in the controller if `asyncHandler` is used.

### SSE side-effect on creation

Frontend `EventSource` receives `shipment.created` event and:
- Appends new shipment to `shipmentsAtom`.
- Prepends entry to `activityFeedAtom`.
- Table re-renders the new row — no page refresh.

---

## 6. Shipment Status Update Flow

> ✅ Confirmed: status updates must happen in real time (CFR-02). The endpoint is ➕ proposed.

### Entry paths

| Path | Description |
|------|-------------|
| **Simulator script** | `PATCH /api/v1/shipments/:id/status` on a timer — primary demo path. |
| **UI quick-update (📋)** | Status dropdown inside the detail drawer for manual testing without the simulator. |

### Step-by-step

| Step | Action | Code involved |
|------|--------|--------------|
| 1 | `PATCH /api/v1/shipments/:id/status` with body `{ "status": "IN_TRANSIT", "note": "..." }` | ➕ New route + controller |
| 2 | Validate shipment exists → 404 if not | ➕ Mongoose `findById` |
| 3 | Validate status value against enum → 400 if unknown | ➕ Mongoose enum or manual check |
| 4 | Check `newStatus === currentStatus` → return 200 idempotently, no DB write, no broadcast | ➕ Controller logic |
| 5 | `Shipment.findByIdAndUpdate(...)` — set `status`, push to `statusHistory` | ➕ Mongoose update |
| 6 | `sseBroadcaster.broadcast(event)` | ➕ New broadcaster module |
| 7 | `res.status(200).json({ success: true, data: updatedShipment })` | ➕ |

The existing `asyncHandler` ✅ and `errorHandler` ✅ handle promise rejection and error responses automatically.

### Edge cases handled in the controller

| Case | HTTP response | Broadcast? |
|------|--------------|-----------|
| Duplicate status (same value) | 200, no DB write | No |
| Unknown status enum value | 400 | No |
| Shipment ID not found | 404 | No |
| Missing `status` in body | 400 | No |
| Valid update | 200 | Yes |

---

## 7. Real-Time Update Flow

> ✅ Confirmed requirement: status updates in real time (CFR-02).  
> ➕ The entire real-time layer must be built from scratch — nothing exists in the backend today.  
> ❗ **D-01:** The team must confirm SSE vs. WebSockets before Member 2 starts.

### SSE transport (proposed — pending D-01)

**Why SSE fits the existing stack and timeline:**

| Factor | SSE | WebSockets / Socket.io |
|--------|-----|------------------------|
| Works over standard HTTP | Yes — same Express server ✅ | Needs server upgrade or separate WS server |
| Browser API | Native `EventSource` — no library | Needs `ws`, `socket.io`, or `socket.io-client` |
| Auto-reconnect | Built into `EventSource` | Must be implemented manually |
| Direction | Server → client only | Bidirectional (not needed for CP1) |
| New npm packages needed | None | `ws` or `socket.io` |
| Compatible with `asyncHandler` / `errorHandler` | Yes | Partial — SSE response must not go through error handler |

### SSE stream endpoint (➕ new — Member 2)

```
GET /api/v1/shipments/stream

Backend:
  1. Set headers:
       Content-Type: text/event-stream
       Cache-Control: no-cache
       Connection: keep-alive
  2. Register res in the sseBroadcaster client list.
  3. Send initial heartbeat: "data: {\"type\":\"connected\"}\n\n"
  4. On client disconnect (req.on('close')):
       Remove res from client list.

sseBroadcaster module (src/utils/sseBroadcaster.js — new):
  - Maintains Set<res> of active client response objects.
  - broadcast(event): serialises event to JSON,
    writes "data: <JSON>\n\n" to every client in the Set.
```

> ⚠️ The SSE route must be registered **before** the `notFound` middleware and must NOT call `next()` after sending headers — otherwise the error handler will close the stream. The existing `app.js` wiring already handles this correctly if the route is registered in `routes/index.js`.

### Frontend SSE client (➕ new — Member 3)

```
useShipmentStream hook:

  On mount:
    const es = new EventSource('/api/v1/shipments/stream')
    // Vite proxy handles the forwarding ✅

    es.onmessage = (event) => {
      const payload = JSON.parse(event.data)
      if (payload.type === 'shipment.created') → append to shipmentsAtom
      if (payload.type === 'shipment.updated') → upsert in shipmentsAtom
      if (payload.type !== 'connected')        → prepend to activityFeedAtom
    }

    es.onerror = () → set connectionStatusAtom to "reconnecting"
    es.onopen  = () → set connectionStatusAtom to "live"
                    → fetch GET /api/v1/shipments to resync missed updates

  On unmount: es.close()
```

### Jotai state atoms (➕ new, added to `src/atoms/app.atom.js`)

> `userAtom` and `countAtom` already in this file — do not remove them. Add below.

| Atom | Type | Purpose |
|------|------|---------|
| `shipmentsAtom` | `Shipment[]` | Master list. Loaded on mount, upserted on each SSE event. |
| `activityFeedAtom` | `ActivityEvent[]` | Last 20 events, newest first. Prepended on each SSE event. |
| `connectionStatusAtom` | `"live" \| "reconnecting" \| "disconnected"` | Drives the connection badge in the top bar. |
| `shipmentFilterAtom` | `{ query: string, status: string }` | Client-side filter state. No network request. |

---

## 8. Search and Filtering Flow

> 📋 Recommended — not required by Checkpoint 1 (PRD: Optional). No new API endpoints needed.

### How it works

- **Client-side only.** Filtering runs against `shipmentsAtom` in memory using a Jotai derived atom.
- Two controls in the filter bar below the top navigation:
  - **Text input** — filters rows where `shipmentId` or `destination` contains the typed string (case-insensitive).
  - **Status dropdown** — shows "All" plus each distinct status currently in the data.
- Filters combine with AND logic.
- Filter state lives in `shipmentFilterAtom` ➕.
- Real-time SSE events continue to apply: if an incoming event matches the active filter, the row updates live.

### User interaction

```
User types in search box → shipmentFilterAtom.query updates
  → derived atom recomputes filtered list
  → table re-renders matching rows only

User selects status from dropdown → shipmentFilterAtom.status updates
  → same derived atom, further narrowed

User clears → shipmentFilterAtom reset → full shipmentsAtom shown
```

### No backend changes needed

Filtering is entirely client-side. `GET /api/v1/shipments` already returns all shipments.

---

## 9. Shipment History Flow

> 📋 Recommended — implied by tracking status changes over time. `statusHistory` field proposed in PRD Section 10.

### Interaction

1. User clicks any row in the shipment table.
2. A slide-over detail drawer opens.
3. Drawer displays: Shipment ID, Origin, Destination, Paper Type, Quantity, Created At.
4. Below metadata: a reverse-chronological timeline of `statusHistory` entries.
5. Each entry: status badge, timestamp, note.
6. Optional quick-update control at the bottom (manual status change for testing — 📋).
7. Drawer closes on outside click or Escape.

### Data strategy (❗ D-04 — team must decide)

| Option | Trade-off |
|--------|----------|
| **Embed full `statusHistory` in list response** | Drawer opens instantly from `shipmentsAtom` — no extra fetch. Payload is larger for the list endpoint. |
| **Fetch on drawer open** `GET /api/v1/shipments/:id` | List payload stays small. Drawer shows a spinner on first open. Requires the single-shipment endpoint to be built. |

Both options use existing `asyncHandler` ✅ and `errorHandler` ✅.

---

## 10. Error, Empty, and Reconnection States

> ➕ Proposed — not specified by Checkpoint 1 but required for a reliable judge walkthrough.

### Empty state

**Trigger:** `GET /api/v1/shipments` returns `200` with an empty array.

**UI:**
- Centred message in the table area: *"No paper shipments tracked yet."*
- Prompt: *"Run the simulator or create a shipment to get started."*
- If the create modal is built, show the "+ New Shipment" button here too.

---

### Error states

| Trigger | Backend response | UI response |
|---------|-----------------|-------------|
| `GET /api/v1/shipments` fails (network / 5xx) | `errorHandler` ✅ returns `{ success: false, message }` | Error banner in table area + toast |
| `POST /api/v1/shipments` → missing fields | Controller returns 400 | Inline field errors in modal |
| `PATCH /:id/status` → shipment not found | Controller returns 404 via `errorHandler` ✅ | Toast: "Shipment not found" |
| `PATCH /:id/status` → invalid status | Controller returns 400 | Toast: "Invalid status value" |
| Any unhandled server error | `errorHandler` ✅ returns 500 | Generic toast: "Something went wrong" |

> `react-hot-toast` `<Toaster>` is ✅ already mounted globally in `main.jsx`. Every component can call `toast.error("...")` without additional setup.

---

### SSE reconnection states

| State | `connectionStatusAtom` | Badge | Behaviour |
|-------|----------------------|-------|-----------|
| Connected | `"live"` | 🟢 Live | Normal operation |
| `EventSource` retrying | `"reconnecting"` | 🟡 Reconnecting | Auto-retry (browser-native) |
| Reconnected | `"live"` | 🟢 Live | Fetch `GET /api/v1/shipments` to resync missed updates, then resume |
| Persistent failure | `"disconnected"` | 🔴 Disconnected | Show banner with manual Reconnect button |

---

## 11. Screen-by-Screen Breakdown

One primary page, two optional overlays. This keeps scope within the 10-hour window.

### Screen 1 — Main Tracking Dashboard (always visible)

| Region | Contents | Status |
|--------|----------|--------|
| **Top bar** | App title ("PaperTrack AI"), connection badge, "+ New Shipment" button | ➕ New |
| **Filter bar** | Text search input + status dropdown | 📋 Recommended |
| **Shipment table** | Columns: ID, Origin, Destination, Paper Type, Qty, Status badge, Last Updated. Live rows. | ➕ New |
| **Activity feed panel** | Last 20 events, newest first. Each: timestamp, shipment ID, old → new status. | ➕ New |

**Existing pieces this screen can use immediately:**
- `Button` component ✅ for "+ New Shipment", Retry, Reconnect
- `cn()` ✅ for conditional Tailwind classes on status badges
- `react-hot-toast` ✅ for all error/success notifications
- CSS tokens in `index.css` ✅ (`--color-border`, `--color-muted`, etc.)

---

### Screen 2 — Create Shipment Modal (📋 Recommended)

| Region | Contents | Status |
|--------|----------|--------|
| **Form** | Shipment ID (or auto-gen), Origin, Destination, Paper Type, Quantity | ➕ New |
| **Actions** | Cancel (`Button variant="outline"` ✅), Create (`Button` ✅) | Reuses existing `Button` |
| **States** | Default / Submitting (spinner) / Validation error | ➕ New |

---

### Screen 3 — Shipment Detail Drawer (📋 Recommended)

| Region | Contents | Status |
|--------|----------|--------|
| **Header** | Shipment ID + current status badge | ➕ New |
| **Metadata** | Origin, Destination, Paper Type, Quantity, Created At | ➕ New |
| **Status timeline** | Ordered history from `statusHistory` array | ➕ New |
| **Quick update** | Status dropdown + Submit (`Button` ✅) for manual testing | 📋 Optional |

---

### Excluded from Checkpoint 1

Login screen, user management, settings, analytics charts, AI/cloud panels, mobile-specific layout.

---

## 12. End-to-End System Data Flow

```
┌──────────────────────────────────────────────────────────────────────┐
│  EVENT SOURCES                                                       │
│                                                                      │
│  Simulator script (Member 4) ──┐                                     │
│  UI Create Modal (📋)         ─┤──► POST /api/v1/shipments           │
│  UI Status Update (📋)        ─┘    PATCH /api/v1/shipments/:id/status│
└──────────────────────────────────────────────────────────────────────┘
                    │
                    ▼
┌──────────────────────────────────────────────────────────────────────┐
│  EXPRESS API  (app.js ✅ + new routes/controllers ➕)                │
│                                                                      │
│  1. CORS middleware ✅ (reads CORS_ORIGIN from .env)                 │
│  2. JSON body parser ✅                                              │
│  3. Route handler wrapped in asyncHandler ✅                         │
│  4. Validate payload → 400/404 via errorHandler ✅ if invalid        │
│  5. Call Mongoose method (save / findByIdAndUpdate)                  │
│  6. Call sseBroadcaster.broadcast(event) ➕                          │
│  7. Return JSON response                                             │
└──────────────────────────────────────────────────────────────────────┘
              │                                   │
              ▼                                   ▼
┌──────────────────────────┐       ┌──────────────────────────────────┐
│  MONGODB via Mongoose    │       │  SSE BROADCASTER ➕               │
│  (connectDB ✅)          │       │  src/utils/sseBroadcaster.js     │
│                          │       │                                  │
│  Shipment document ➕    │       │  Set<res> of active clients      │
│  statusHistory[] ➕      │       │  broadcast(event):               │
│  Mongoose timestamps ✅  │       │    for each client:              │
└──────────────────────────┘       │      res.write("data:...\n\n")   │
                                   └──────────────────────────────────┘
                                                  │
                                                  ▼
                                   ┌──────────────────────────────────┐
                                   │  FRONTEND EventSource ➕          │
                                   │  GET /api/v1/shipments/stream    │
                                   │  (proxied by Vite ✅)            │
                                   │                                  │
                                   │  onmessage → update Jotai atoms  │
                                   │  onerror   → "reconnecting"      │
                                   │  onopen    → "live" + resync     │
                                   └──────────────────────────────────┘
                                                  │
                                                  ▼
                                   ┌──────────────────────────────────┐
                                   │  REACT COMPONENTS ➕              │
                                   │  Read from Jotai atoms           │
                                   │  Re-render on atom change        │
                                   │  Button ✅, cn() ✅, toast ✅    │
                                   └──────────────────────────────────┘

Initial load path (separate from real-time):

Browser opens app
  → React mount → GET /api/v1/shipments (Vite proxy ✅)
  → Express → Mongoose → MongoDB
  ← JSON array of shipments
  → shipmentsAtom populated → Table rendered
```

---

## 13. Mermaid Flowchart

```mermaid
flowchart TD
    A([User Opens App\nlocalhost:5173]) --> B[GET /api/v1/shipments\nVite proxy → Express ✅]
    B --> C{Shipments\nin MongoDB?}
    C -- No --> D[Show Empty State\n+ Create Prompt]
    C -- Yes --> E[Write to shipmentsAtom\nRender Shipment Table]
    D --> F
    E --> F[Open EventSource\nGET /api/v1/shipments/stream ➕]

    F --> G{SSE\nConnected?}
    G -- No --> H[connectionStatusAtom = reconnecting\nAmber badge]
    H --> I[EventSource auto-retries]
    I --> J[On reconnect:\nGET /api/v1/shipments resync]
    J --> E
    G -- Yes --> K[connectionStatusAtom = live\nGreen badge]
    K --> L[User Monitors Dashboard]

    L --> M[Search / filter\nshipmentFilterAtom ➕]
    L --> N[Click row\nOpen Detail Drawer ➕📋]
    L --> O[Click + New Shipment\nOpen Modal ➕📋]

    O --> P[Fill form + Submit]
    P --> Q[POST /api/v1/shipments ➕]
    Q --> R{Valid?}
    R -- No --> S[400 → errorHandler ✅\nInline modal errors]
    R -- Yes --> T[Mongoose saves Shipment ➕\nastatus: CREATED]
    T --> U[sseBroadcaster.broadcast\nshipment.created ➕]
    U --> V[Frontend onmessage:\nappend shipmentsAtom\nprepend activityFeedAtom]
    V --> L

    W([Simulator Script\nor UI Update]) --> X[PATCH /api/v1/shipments/:id/status ➕]
    X --> Y{Valid?}
    Y -- Duplicate status --> Z[200 no-op\nno broadcast]
    Y -- Invalid --> AA[400 or 404\nerrorHandler ✅\nToast in UI]
    Y -- Valid --> AB[Mongoose updates status\nappends statusHistory ➕]
    AB --> AC[sseBroadcaster.broadcast\nshipment.updated ➕]
    AC --> AD[Frontend onmessage:\nupsert shipmentsAtom\nprepend activityFeedAtom]
    AD --> L
```

---

## 14. Mandatory vs. Recommended Features

### Mandatory — must work for Checkpoint 1

| Flow | PRD refs | Backend | Frontend |
|------|----------|---------|----------|
| Dashboard loads and shows all shipments | CFR-01, CFR-03, PFR-04, PFR-06 | ➕ `GET /api/v1/shipments` | ➕ Shipment table + loading state |
| New shipment created and persisted | CFR-01, PFR-01, PFR-02 | ➕ `POST /api/v1/shipments` | ➕ Simulator (Member 4) |
| Status update accepted and persisted | CFR-02, PFR-03 | ➕ `PATCH /api/v1/shipments/:id/status` | ➕ Simulator |
| Status change broadcast in real time | CFR-02, PFR-05 | ➕ SSE broadcaster + stream endpoint | ➕ `EventSource` hook |
| Dashboard reflects update without refresh | CFR-02, PFR-06 | (backend broadcasts) | ➕ Atom upsert + re-render |
| Activity feed updates live | PFR-07 | (backend broadcasts) | ➕ `activityFeedAtom` + feed component |
| Simulator drives shipments and updates | PFR-09 | ➕ Endpoints must exist first | ➕ Script (Member 4) |
| Loading, empty, error UI states | PFR-06 | ✅ `errorHandler` returns structured JSON | ➕ State handling in components |
| Health check endpoint | AC-05 | ✅ `GET /api/v1/health` already works | — |
| Pushed to GitHub | CFR-05 | ✅ repo exists | ✅ |

### Recommended — build if time allows

| Flow | Benefit | Owner |
|------|---------|-------|
| "+ New Shipment" UI modal | Cleaner judge demo | Member 3 |
| Search and filter bar | Usable when simulator creates many shipments | Member 3 |
| Shipment detail drawer with history timeline | Shows `statusHistory` depth to judges | Member 3 |
| Connection status badge + reconnect resync | Demo resilience | Member 3 |
| Quick status update in drawer | Manual testing without simulator | Member 3 |

---

## 15. Unresolved Team Decisions

All must be agreed in Hours 1–2 before anyone writes shipment-specific code.

| # | Decision | Options | Blocks |
|---|----------|---------|--------|
| **D-01** | Real-time transport | **SSE** (proposed — no new npm packages, auto-reconnect, server → client only) vs. **WebSockets/Socket.io** (bidirectional, more setup) vs. **polling** (simplest, not truly real-time) | Member 2 (entire real-time layer), Member 3 (client hook) |
| **D-02** | Shipment schema — exact field names and required vs. optional | Fields proposed in PRD §10: `shipmentId`, `origin`, `destination`, `paperType`, `quantity`, `status`, `statusHistory`. Confirm or trim. | Member 1 (Mongoose model), Member 3 (table columns), Member 4 (simulator payloads) |
| **D-03** | Status enum values | Proposed: `CREATED`, `IN_TRANSIT`, `OUT_FOR_DELIVERY`, `DELIVERED`, `DELAYED`, `LOST` | Member 1 (enum), Member 3 (badge colours), Member 4 (simulator sequences) |
| **D-04** | History storage — embed vs. separate collection | Embed `statusHistory[]` in `Shipment` doc (simpler) vs. separate `ShipmentEvent` collection (more scalable) | Member 1 (schema), Member 3 (whether detail drawer needs a second fetch) |
| **D-05** | Simulator format | Standalone Node.js script vs. UI trigger button vs. both | Member 4's deliverable and judge walkthrough script |
| **D-06** | `shipmentId` generation | Auto-generated by backend (e.g., `SHP-0042`) vs. user-supplied in create form | Member 1 (model), Member 3 (form fields) |
| **D-07** | Firebase wiring | Leave `firebase.js` gracefully no-op (current behaviour — safe) vs. remove imports from `Home.jsx` when it is replaced | Member 3 — low risk either way |

> ❗ **API prefix — no discrepancy:** The N2 analysis referred to `/api/shipments` but `app.js` in this repository mounts all routes at `/api/v1`. This document uses `/api/v1` throughout. All frontend fetch calls and simulator scripts must use `/api/v1/...`.

---

*Document version: 2.0 — Checkpoint 1 · 17 December 2026*  
*Supersedes: USER_FLOW.md v1.0 (created before full backend audit)*  
*Author: Member 3 (Frontend) — grounded in complete inspection of all existing source files*  
*Status: **Draft — awaiting team approval before implementation begins***
