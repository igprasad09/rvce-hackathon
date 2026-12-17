/**
 * API client.
 * - In dev: uses relative /api/v1 paths (Vite proxy forwards to localhost:3000)
 * - In prod / host mode: uses VITE_API_URL env var so mobile can reach the backend
 */

import { syncShipmentToFirebase } from '@/lib/firebaseSync';

const BASE = (import.meta.env.VITE_API_URL || '/api/v1').replace(/\/+$/, '');

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });

  const json = await res.json().catch(() => ({ success: false, message: res.statusText }));

  if (!res.ok) {
    const err = new Error(json.message || `HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }

  return json;
}

export const api = {
  getShipments:   ()     => request('/shipments'),
  getShipment:    (id)   => request(`/shipments/${id}`),
  createShipment: async (body) => {
    const res = await request('/shipments', { method: 'POST', body: JSON.stringify(body) });
    if (res.success && res.data) syncShipmentToFirebase(res.data);
    return res;
  },
  updateStatus: async (id, body) => {
    const res = await request(`/shipments/${id}/status`, { method: 'PATCH', body: JSON.stringify(body) });
    if (res.success && res.data) syncShipmentToFirebase(res.data);
    return res;
  },
  health:         ()     => request('/health'),
  getInventoryPredictions: () => request('/inventory/predictions'),
  createRestockOrder: async (body) => {
    const res = await request('/inventory/restock', { method: 'POST', body: JSON.stringify(body) });
    if (res.success && res.data) syncShipmentToFirebase(res.data);
    return res;
  },
};
