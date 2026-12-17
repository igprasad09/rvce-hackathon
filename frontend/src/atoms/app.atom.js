import { atom } from 'jotai';

// ── Legacy starter atoms ──────────────────────────────────────────────────────
export const userAtom  = atom(null);
export const countAtom = atom(0);

// ── Shipment tracking atoms ───────────────────────────────────────────────────
export const shipmentsAtom      = atom([]);
export const activityFeedAtom   = atom([]);
export const connectionStatusAtom = atom('disconnected');
export const shipmentFilterAtom = atom({ query: '', status: 'ALL' });
export const selectedShipmentAtom = atom(null);
export const activeSidebarTabAtom = atom('overview');

/**
 * QR scanner config:
 *   null                        → scanner closed
 *   { shipment, role, onSuccess } → scanner open
 *     role: 'picker' | 'delivery' | 'verify'
 *     onSuccess: async (shipment) => void
 */
export const qrScanConfigAtom = atom(null);

// Derived alias so existing setQRTarget(shipment) calls open QRScannerModal in verify mode
export const qrScanShipmentAtom = atom(
  (get) => get(qrScanConfigAtom)?.shipment ?? null,
  (_get, set, shipment) => {
    if (!shipment) {
      set(qrScanConfigAtom, null);
      return;
    }
    set(qrScanConfigAtom, {
      shipment,
      role: 'verify',
      label: 'Verify Shipment',
      expectedStatus: null,
      nextStatus: null,
      onSuccess: () => {},
    });
  }
);
