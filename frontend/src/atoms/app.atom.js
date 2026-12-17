import { atom } from 'jotai';

// ── Legacy starter atoms (keep in place) ──────────────────────────────────────
export const userAtom = atom(null);
export const countAtom = atom(0);

// ── Shipment tracking atoms ───────────────────────────────────────────────────

/** All shipments loaded from the backend, upserted on each SSE event */
export const shipmentsAtom = atom([]);

/** Last 50 status-change events, newest first */
export const activityFeedAtom = atom([]);

/** "live" | "reconnecting" | "disconnected" */
export const connectionStatusAtom = atom('disconnected');

/** { query: string, status: string } — client-side filter, no network call */
export const shipmentFilterAtom = atom({ query: '', status: 'ALL' });

/** Currently selected shipment for the detail drawer (null = closed) */
export const selectedShipmentAtom = atom(null);

/** "overview" | "shipments" | "activity" */
export const activeSidebarTabAtom = atom('overview');
