# PRD — PaperTrack AI
### Path 04: The Dunder Mifflin Supply Chain Disaster
### Checkpoint 1 · Working First Version

> **Legend used throughout this document**
> - ✅ **Confirmed** — explicitly stated in the Checkpoint 1 problem statement or hackathon rules.
> - 💡 **Proposed** — practical assumption made to produce a runnable MVP. Must not be treated as a confirmed requirement.

---

## 1. Project Overview

**PaperTrack AI** is a real-time paper shipment tracking system built for the RVCE Hackathon under Path 04: *The Dunder Mifflin Supply Chain Disaster*. The goal of Checkpoint 1 is to deliver a working, end-to-end first version that tracks every paper shipment and reflects status changes as they happen.

The existing repository contains a **Node.js/Express + MongoDB** backend starter and a **React + Vite + Tailwind + Jotai** frontend starter. No shipment-specific code has been written yet. The PRD scopes Checkpoint 1 work around these confirmed stacks.

---

## 2. Problem Statement

✅ Paper shipments within Dunder Mifflin's supply chain lack live visibility. Operations cannot see the current status of a shipment without manual checks, leading to blind spots when things go wrong. The hackathon memo (`memo-cp1-path4.txt`) directs the team to build a system that tracks every paper shipment and surfaces status updates as they happen.

> **Note:** The root cause of the "supply chain disaster," specific business rules, and detailed lifecycle stages are **not defined** in Checkpoint 1. Additional detail is expected when the next memo arrives later on Day 1.

---

## 3. Project Objectives

| # | Objective | Status |
|---|-----------|--------|
| 1 | Track every paper shipment | ✅ Confirmed |
| 2 | Reflect status updates in real time (no manual refresh) | ✅ Confirmed |
| 3 | Deliver a working, end-to-end first version | ✅ Confirmed |
| 4 | Build a modular codebase that can absorb future checkpoint memos | ✅ Confirmed |
| 5 | Commit all work in Git and push to GitHub | ✅ Confirmed |
| 6 | Complete all work within the official hackathon schedule | ✅ Confirmed |

---

## 4. Target Users

### Confirmed Hackathon Stakeholders
- **Judges** — will walk through the live system at Checkpoint 2.
- **Coordinators** — receive the GitHub repository link via the submission form.

### Proposed Application End Users
> 💡 The Checkpoint 1 memo does not name application end users. The following are assumed for MVP purposes:

- **Operations / Dispatch User** — monitors live shipment status on the dashboard.
- **Event Producer** — a warehouse or transit system (or simulator) that emits status updates.

---

## 5. Confirmed Functional Requirements

These requirements are explicitly stated in the Checkpoint 1 problem statement.

| ID | Requirement |
|----|-------------|
| CFR-01 | The system must track every paper shipment. |
| CFR-02 | The system must provide real-time status updates as they happen. |
| CFR-03 | The system must be fully end-to-end operational as a first version. |
| CFR-04 | The codebase must be built to grow for Checkpoint 2 and beyond. |
| CFR-05 | All work must be committed in Git and pushed to the GitHub repository. |
| CFR-06 | All work must be completed within the allotted hackathon schedule. |

---

## 6. Proposed MVP Functional Requirements

> 💡 These are practical assumptions required to make a runnable end-to-end system. They are **not confirmed** by the Checkpoint 1 memo.

| ID | Feature | Rationale |
|----|---------|-----------|
| PFR-01 | **Create / register a shipment** — via API and optionally a UI form. | Nothing can be tracked without first creating a record. |
| PFR-02 | **Persist shipment records** — store ID, status, timestamps, and basic metadata in MongoDB. | Required for the dashboard to load existing shipments on mount. |
| PFR-03 | **Update shipment status** — via a REST endpoint (`PATCH /api/v1/shipments/:id/status`). | Core tracking action. |
| PFR-04 | **List all shipments** — REST endpoint that returns current state of all shipments. | Required to populate the dashboard on load. |
| PFR-05 | **Real-time push to dashboard** — broadcast each status change to all connected clients immediately using Server-Sent Events (SSE). | Satisfies CFR-02 without manual refresh. |
| PFR-06 | **Live shipment dashboard** — table showing all shipments with live status badges. | Primary user-facing deliverable. |
| PFR-07 | **Live activity feed** — running log of recent status change events, newest first. | Makes real-time behavior visible to judges. |
| PFR-08 | **Shipment search and filter** — filter by shipment ID or status in the UI. | Improves usability for the demo walkthrough. |
| PFR-09 | **Event simulator** — a small script or UI trigger that creates shipments and fires realistic status transitions on demand. | Enables reliable live demos at Checkpoint 2 without manual API calls. |

---

## 7. Non-Functional Requirements

| ID | Requirement | Status |
|----|-------------|--------|
| NFR-01 | Real-time updates must appear within 2 seconds of a status change. | 💡 Proposed target |
| NFR-02 | The system must run on a developer laptop with no cloud deployment required for Checkpoint 1. | 💡 Proposed |
| NFR-03 | API routes, models, and real-time layer must be in separate modules so each can be replaced independently. | ✅ Confirmed ("built to grow") |
| NFR-04 | The codebase must have a README explaining how to run the project locally. | ✅ Confirmed (required for judge walkthrough) |
| NFR-05 | No authentication, security hardening, or uptime SLAs are required at Checkpoint 1. | ✅ Confirmed (not stated in memo) |

---

## 8. Frontend Requirements (Member 3 Scope)

The frontend is React + Vite + Tailwind CSS + Jotai. The existing `Home.jsx` starter page will be replaced.

### 8.1 Dashboard Layout
- Top navigation bar: application name, live-connection status indicator.
- Main content area split into: shipment table (primary) + activity feed panel (secondary).
- Responsive layout that works on a 1280 px laptop screen (minimum).

### 8.2 Shipment Table
- Columns: Shipment ID, Origin, Destination, Paper Type / Quantity (💡 proposed fields), Current Status, Last Updated.
- Each row reflects the latest known state of a shipment.
- Rows update in-place when a real-time event arrives (no full-page reload).

### 8.3 Status Indicators
- Colour-coded badges for each status value (e.g., `CREATED` → grey, `IN_TRANSIT` → blue, `DELIVERED` → green, `DELAYED` → amber, `LOST` → red).
- Status values are driven by what the backend defines; the frontend renders any string it receives and applies a default style for unknown values.

### 8.4 Search and Filters
- Text input: filter rows by Shipment ID (client-side filter on loaded data).
- Dropdown: filter rows by status.
- Filters apply immediately without a network request.

### 8.5 Live Activity Feed
- Sidebar or bottom panel listing the last N status change events (💡 proposed: last 20).
- Each entry: timestamp, shipment ID, old status → new status.
- New entries appear at the top; overflow is scrollable.

### 8.6 Real-Time UI Updates
- Subscribes to the backend SSE stream on mount.
- On receiving an event, updates the relevant shipment row and prepends to the activity feed.
- Reconnects automatically on disconnect (SSE built-in retry behaviour).

### 8.7 UI States
| State | Behaviour |
|-------|-----------|
| Loading | Skeleton rows or spinner while initial data loads. |
| Empty | "No shipments yet" message with a prompt to run the simulator. |
| Success | Table populated, real-time feed active. |
| Error | Toast notification for failed API calls; connection-lost banner if SSE drops. |

### 8.8 Responsive Design
- Mobile layout is a nice-to-have, not mandatory for Checkpoint 1.
- Primary target: 1280 × 800 laptop screen (judge walkthrough environment).

---

## 9. Backend and Real-Time Requirements (Members 1 & 2 Scope)

### Confirmed Stack (from existing repository)
- **Runtime:** Node.js (ESM)
- **Framework:** Express v5
- **Database:** MongoDB via Mongoose
- **API prefix:** `/api/v1`

### 9.1 REST Endpoints (Member 1)

| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/api/v1/health` | Health check (already exists) |
| `POST` | `/api/v1/shipments` | Create a new shipment |
| `GET` | `/api/v1/shipments` | List all shipments |
| `GET` | `/api/v1/shipments/:id` | Get one shipment |
| `PATCH` | `/api/v1/shipments/:id/status` | Update shipment status |

### 9.2 Real-Time Layer (Member 2)
- Implement **Server-Sent Events (SSE)** via `GET /api/v1/shipments/stream`.
- On each status update, the backend emits an event to all active SSE clients.
- Event payload: `{ shipmentId, newStatus, previousStatus, timestamp }`.
- Keep the SSE broadcaster as a standalone module so it can be swapped for WebSockets in a later checkpoint.

> 💡 **Why SSE over WebSockets for Checkpoint 1:** SSE is unidirectional (server → client), simpler to implement in Express without additional libraries, and sufficient for a status broadcast use case. This can be upgraded in a later checkpoint if bidirectional communication is required.

---

## 10. Proposed Data Model

> 💡 Proposed — not specified in the Checkpoint 1 memo. Fields are the minimum needed for a runnable MVP.

### Shipment Document (MongoDB / Mongoose)

| Field | Type | Notes |
|-------|------|-------|
| `shipmentId` | String | Human-readable ID, e.g. `SHP-0042`. Indexed, unique. |
| `origin` | String | Origin location label. |
| `destination` | String | Destination location label. |
| `paperType` | String | e.g. `A4 Bond`, `Recycled`. |
| `quantity` | Number | Number of units/reams. |
| `status` | String (enum) | `CREATED`, `IN_TRANSIT`, `OUT_FOR_DELIVERY`, `DELIVERED`, `DELAYED`, `LOST` |
| `statusHistory` | Array | `[{ status, timestamp, note }]` — append-only event log. |
| `createdAt` | Date | Auto-managed by Mongoose `timestamps`. |
| `updatedAt` | Date | Auto-managed by Mongoose `timestamps`. |

### Status Update Payload (API request body)
```json
{
  "status": "IN_TRANSIT",
  "note": "Departed Bangalore warehouse"
}
```

### SSE Event Payload
```json
{
  "shipmentId": "SHP-0042",
  "previousStatus": "CREATED",
  "newStatus": "IN_TRANSIT",
  "note": "Departed Bangalore warehouse",
  "timestamp": "2026-12-17T08:30:00.000Z"
}
```

---

## 11. Edge Cases

> 💡 None are confirmed in Checkpoint 1. The following are proposed considerations the team should handle.

| ID | Edge Case | Proposed Handling |
|----|-----------|-------------------|
| EC-01 | Duplicate status update events | Accept idempotently: skip if `newStatus === currentStatus`. |
| EC-02 | Out-of-order status updates | Compare `timestamp`; reject updates older than the last recorded `updatedAt`. |
| EC-03 | SSE client disconnect | SSE auto-retries on reconnect; re-send current state on first connect so the client syncs. |
| EC-04 | Invalid or missing shipment data | Backend validates required fields; returns `400` with a descriptive error message. |
| EC-05 | Unknown status value | Backend rejects unknown statuses at the enum level. |
| EC-06 | Schema drift from future memos | Keep `statusHistory` as a flexible array and avoid hardcoding status enums in the frontend. |

---

## 12. Technical Constraints

| Constraint | Source |
|------------|--------|
| Must use the existing Node.js/Express + MongoDB backend starter | ✅ Confirmed (existing repo) |
| Must use the existing React + Vite + Tailwind + Jotai frontend starter | ✅ Confirmed (existing repo) |
| API base path is `/api/v1` | ✅ Confirmed (existing `app.js`) |
| Frontend dev server runs on port `5173`, backend on port `3000` | ✅ Confirmed (existing `.env`) |
| No specific programming language or framework mandated by the memo | ✅ Confirmed |
| No authentication required at Checkpoint 1 | ✅ Confirmed (not stated in memo) |
| No cloud deployment required at Checkpoint 1 | 💡 Assumed — demo runs locally |
| All work within the 10-hour hackathon window | ✅ Confirmed |
| Firebase keys exist in `frontend/.env.example` but Firebase is **not required** for Checkpoint 1 | 💡 Proposed — do not add Firebase complexity until a checkpoint memo requires it |

---

## 13. Requirement Priority Table

| Priority | Requirement | Status |
|----------|-------------|--------|
| **Mandatory** | Track every paper shipment | ✅ Confirmed |
| **Mandatory** | Real-time status updates as they happen | ✅ Confirmed |
| **Mandatory** | Working end-to-end first version | ✅ Confirmed |
| **Mandatory** | Built to grow for Checkpoint 2 + judge walkthrough | ✅ Confirmed |
| **Mandatory** | Committed in Git, pushed to GitHub | ✅ Confirmed |
| **Mandatory** | All work within the allotted schedule | ✅ Confirmed |
| **Important** | Shipment CRUD REST API (POST, GET, PATCH) | 💡 Proposed |
| **Important** | MongoDB Shipment model with statusHistory | 💡 Proposed |
| **Important** | SSE real-time broadcast on status change | 💡 Proposed |
| **Important** | Live dashboard (table + status badges) | 💡 Proposed |
| **Important** | Live activity feed panel | 💡 Proposed |
| **Important** | UI loading / empty / error states | 💡 Proposed |
| **Important** | Event simulator script | 💡 Proposed |
| **Optional** | Shipment search and filter UI | 💡 Proposed |
| **Optional** | Mobile-responsive layout | 💡 Proposed |
| **Optional** | Data Science analytics | Defer to Checkpoint 2+ |
| **Optional** | Agentic AI alerts / triage | Defer to Checkpoint 2+ |
| **Optional** | Cloud / network domain features | Defer to Checkpoint 2+ |
| **Optional** | User authentication or roles | Defer unless a memo requires it |

---

## 14. Acceptance Criteria

The Checkpoint 1 deliverable is accepted when all of the following are true:

| # | Criterion |
|---|-----------|
| AC-01 | A judge can open the frontend URL and see a list of paper shipments. |
| AC-02 | Running the event simulator updates at least one shipment's status. |
| AC-03 | The status change appears in the dashboard **without a manual page refresh**. |
| AC-04 | The activity feed shows the new event at the top within 2 seconds. |
| AC-05 | The backend returns a `200` from `GET /api/v1/health`. |
| AC-06 | The GitHub repository is accessible and contains the full commit history. |
| AC-07 | A `README.md` explains the local setup steps clearly enough for a judge to run the project. |
| AC-08 | No hardcoded credentials appear in any committed file. |

---

## 15. Team Responsibilities

| Member | Domain | Checkpoint 1 Deliverables |
|--------|--------|--------------------------|
| **Member 1** | Backend & Database | Shipment Mongoose model, REST endpoints (POST/GET/PATCH), MongoDB connection, input validation. |
| **Member 2** | Real-Time Layer | SSE broadcaster module, wiring status-update endpoint to broadcast on save, reconnection handling, event ordering check. |
| **Member 3** | Frontend Dashboard | Dashboard layout, shipment table, status badges, activity feed, search/filter, SSE client subscription, all UI states, responsive layout. |
| **Member 4** | Simulator, Integration & GitHub | Event simulator script, end-to-end integration testing, README + architecture diagram, GitHub repo management, coordinator form submission. |

### Coordination Points
- All four members must agree on the **Shipment JSON schema** before coding begins (Hours 1–2).
- Member 1 must expose `PATCH /api/v1/shipments/:id/status` before Member 2 can wire the broadcaster.
- Member 2 must expose the SSE stream endpoint before Member 3 can connect the frontend.
- Member 4 owns the final integration check; every member should be able to explain their module in the judge walkthrough.

---

## 16. Future Extensibility (Checkpoint 2+)

The architecture is designed so that the following can be added without rewriting existing modules:

| Domain Tag | How the Current Architecture Accommodates It |
|------------|---------------------------------------------|
| `Cloud` | Backend can be containerised (Docker) or deployed to any Node-compatible host. |
| `Data Science` | `statusHistory` stores a full event log — ready for analytics, anomaly detection, or delay prediction. |
| `Networks` | The SSE broadcaster module is isolated; swap it for WebSockets or a message broker (e.g., Redis Pub/Sub) without touching API routes. |
| `Agentic AI` | A new agent service can subscribe to the SSE stream or query the shipment API and act autonomously on delay or loss events. |

> When a new checkpoint memo arrives, map its requirements against this table before writing code.

---

## 17. Out of Scope — Checkpoint 1

The following are explicitly excluded from Checkpoint 1 to stay within the 10-hour window:

- User authentication and role-based access control.
- Payment or invoicing systems.
- GPS or map-based tracking.
- Advanced AI predictions or recommendations.
- Cloud deployment (AWS, GCP, Azure, etc.).
- Push notifications (email, SMS).
- Multi-tenant or multi-organisation support.
- Firebase integration (exists in the frontend starter but is not required).
- Mobile app.

---

*Document version: 1.0 — Checkpoint 1 · 17 December 2026*
*Author: Member 3 (Frontend) with full-team input*
*Status: **Draft — awaiting team approval before implementation begins***
