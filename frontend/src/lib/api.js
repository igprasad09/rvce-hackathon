/**
 * API client.
 * - In dev: uses relative /api/v1 paths (Vite proxy forwards to localhost:3000)
 * - In prod / host mode: uses VITE_API_URL env var so mobile can reach the backend
 */

const BASE = import.meta.env.VITE_API_URL || '/api/v1';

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
  createShipment: (body) => request('/shipments', { method: 'POST', body: JSON.stringify(body) }),
  updateStatus:   (id, body) => request(`/shipments/${id}/status`, { method: 'PATCH', body: JSON.stringify(body) }),
  health:         ()     => request('/health'),
};
