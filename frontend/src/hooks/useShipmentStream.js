import { useEffect } from 'react';
import { useSetAtom } from 'jotai';
import {
  shipmentsAtom,
  activityFeedAtom,
  connectionStatusAtom,
} from '@/atoms/app.atom';
import { api } from '@/lib/api';

const SSE_URL = (import.meta.env.VITE_API_URL || '/api/v1') + '/shipments/stream';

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

    return () => {
      clearTimeout(retryTimeout);
      if (es) es.close();
      setConnection('disconnected');
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}
