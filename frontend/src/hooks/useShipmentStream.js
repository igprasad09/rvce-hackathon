import { useEffect } from 'react';
import { useSetAtom } from 'jotai';
import {
  shipmentsAtom,
  activityFeedAtom,
  connectionStatusAtom,
} from '@/atoms/app.atom';
import { api } from '@/lib/api';

/**
 * Opens an SSE connection to /api/v1/shipments/stream.
 * Keeps shipmentsAtom and activityFeedAtom up-to-date without page refresh.
 */
export function useShipmentStream() {
  const setShipments = useSetAtom(shipmentsAtom);
  const setFeed = useSetAtom(activityFeedAtom);
  const setConnection = useSetAtom(connectionStatusAtom);

  useEffect(() => {
    let es;
    let retryTimeout;

    const connect = () => {
      es = new EventSource('/api/v1/shipments/stream');

      es.onopen = async () => {
        setConnection('live');
        // Resync on reconnect to catch any missed updates
        try {
          const result = await api.getShipments();
          if (result.success) setShipments(result.data);
        } catch {
          // silent — stream will keep us up-to-date
        }
      };

      es.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);

          if (payload.type === 'connected') return;

          if (payload.type === 'shipment.created') {
            setShipments((prev) => {
              const exists = prev.find((s) => s._id === payload.data._id);
              return exists ? prev : [payload.data, ...prev];
            });
            setFeed((prev) =>
              [
                {
                  id: `${payload.data._id}-created`,
                  shipmentId: payload.data.shipmentId,
                  previousStatus: null,
                  newStatus: payload.data.status,
                  note: 'Shipment created',
                  timestamp: new Date().toISOString(),
                },
                ...prev,
              ].slice(0, 50)
            );
          }

          if (payload.type === 'shipment.updated') {
            setShipments((prev) =>
              prev.map((s) => (s._id === payload.data._id ? payload.data : s))
            );
            setFeed((prev) =>
              [
                {
                  id: `${payload.data._id}-${Date.now()}`,
                  shipmentId: payload.data.shipmentId,
                  previousStatus: payload.previousStatus,
                  newStatus: payload.data.status,
                  note:
                    payload.data.statusHistory?.at(-1)?.note || '',
                  timestamp: new Date().toISOString(),
                },
                ...prev,
              ].slice(0, 50)
            );
          }
        } catch {
          // malformed event — ignore
        }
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
