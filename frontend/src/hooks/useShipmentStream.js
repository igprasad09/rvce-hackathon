import { useEffect } from 'react';
import { useSetAtom } from 'jotai';
import {
  shipmentsAtom,
  activityFeedAtom,
  connectionStatusAtom,
} from '@/atoms/app.atom';
import { api } from '@/lib/api';
import { subscribeFirebaseShipments } from '@/lib/firebaseSync';
import { rtdb } from '@/config/firebase';

const SSE_URL = (import.meta.env.VITE_API_URL || '/api/v1').replace(/\/+$/, '') + '/shipments/stream';

export function useShipmentStream() {
  const setShipments  = useSetAtom(shipmentsAtom);
  const setFeed       = useSetAtom(activityFeedAtom);
  const setConnection = useSetAtom(connectionStatusAtom);

  useEffect(() => {
    let es;
    let retryTimeout;

    const connect = () => {
      es = new EventSource(SSE_URL);

      es.onopen = async () => {
        setConnection('live');
        try {
          const result = await api.getShipments();
          if (result.success) setShipments(result.data);
        } catch { /* silent */ }
      };

      es.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.type === 'connected') return;

          if (payload.type === 'shipment.created') {
            setShipments((prev) => {
              const exists = prev.find((s) => (s.id ?? s._id) === (payload.data.id ?? payload.data._id));
              return exists ? prev : [payload.data, ...prev];
            });
            setFeed((prev) => [{
              id: `${payload.data.id ?? payload.data._id}-created`,
              shipmentId: payload.data.shipmentId,
              previousStatus: null,
              newStatus: payload.data.status,
              note: 'Shipment created',
              timestamp: new Date().toISOString(),
            }, ...prev].slice(0, 50));
          }

          if (payload.type === 'shipment.updated') {
            setShipments((prev) =>
              prev.map((s) => ((s.id ?? s._id) === (payload.data.id ?? payload.data._id) ? payload.data : s))
            );
            setFeed((prev) => [{
              id: `${payload.data.id ?? payload.data._id}-${Date.now()}`,
              shipmentId: payload.data.shipmentId,
              previousStatus: payload.previousStatus,
              newStatus: payload.data.status,
              note: payload.data.statusHistory?.at(-1)?.note || '',
              timestamp: new Date().toISOString(),
            }, ...prev].slice(0, 50));
          }
        } catch { /* malformed — ignore */ }
      };

      es.onerror = () => {
        setConnection('reconnecting');
        es.close();
        retryTimeout = setTimeout(connect, 3000);
      };
    };

    connect();

    const unsubFirebase = subscribeFirebaseShipments((fbShipments) => {
      if (rtdb) setConnection('live');
      const changedEvents = [];

      setShipments((prev) => {
        const byShipmentId = new Map(prev.map((s) => [s.shipmentId, s]));
        let mutated = false;

        for (const fb of fbShipments) {
          if (!fb?.shipmentId) continue;
          const existing = byShipmentId.get(fb.shipmentId);
          if (!existing) {
            byShipmentId.set(fb.shipmentId, fb);
            mutated = true;
            continue;
          }
          const fbTime = new Date(fb.updatedAt || 0).getTime();
          const curTime = new Date(existing.updatedAt || 0).getTime();
          if (fb.status !== existing.status || fbTime > curTime) {
            if (fb.status !== existing.status) {
              changedEvents.push({
                id: `${fb.id ?? fb.shipmentId}-rtdb-${Date.now()}`,
                shipmentId: fb.shipmentId,
                previousStatus: existing.status,
                newStatus: fb.status,
                note: fb.statusHistory?.at(-1)?.note || 'Updated via Firebase Realtime DB',
                timestamp: fb.updatedAt || new Date().toISOString(),
              });
            }
            byShipmentId.set(fb.shipmentId, { ...existing, ...fb });
            mutated = true;
          }
        }

        return mutated ? Array.from(byShipmentId.values()) : prev;
      });

      if (changedEvents.length > 0) {
        setFeed((prev) => [...changedEvents, ...prev].slice(0, 50));
      }
    });

    return () => {
      clearTimeout(retryTimeout);
      if (es) es.close();
      unsubFirebase();
      setConnection('disconnected');
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}
