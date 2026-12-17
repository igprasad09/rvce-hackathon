import { onValue, ref, set } from 'firebase/database';
import { rtdb } from '@/config/firebase';

/**
 * Push a shipment record to Firebase Realtime Database under `shipments/<shipmentId>`.
 * Fails silently if RTDB is not configured so the primary API flow is never blocked.
 */
export async function syncShipmentToFirebase(shipment) {
  if (!rtdb || !shipment?.shipmentId) return;
  try {
    const payload = {
      id: shipment.id ?? shipment._id ?? shipment.shipmentId,
      shipmentId: shipment.shipmentId,
      origin: shipment.origin ?? '',
      destination: shipment.destination ?? '',
      paperType: shipment.paperType ?? '',
      quantity: shipment.quantity ?? 0,
      status: shipment.status,
      updatedAt: shipment.updatedAt ?? new Date().toISOString(),
      createdAt: shipment.createdAt ?? new Date().toISOString(),
      statusHistory: Array.isArray(shipment.statusHistory) ? shipment.statusHistory : [],
    };
    await set(ref(rtdb, `shipments/${shipment.shipmentId}`), payload);
  } catch (err) {
    console.warn('Firebase RTDB sync failed:', err?.message || err);
  }
}

/**
 * Subscribe to real-time shipment updates in Firebase Realtime Database.
 * Returns an unsubscribe function.
 */
export function subscribeFirebaseShipments(onShipments) {
  if (!rtdb) return () => {};
  const shipmentsRef = ref(rtdb, 'shipments');
  const unsubscribe = onValue(
    shipmentsRef,
    (snapshot) => {
      const val = snapshot.val();
      if (!val || typeof val !== 'object') return;
      onShipments(Object.values(val));
    },
    (err) => {
      console.warn('Firebase RTDB listener error:', err?.message || err);
    }
  );
  return unsubscribe;
}
