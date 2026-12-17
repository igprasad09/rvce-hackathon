import { useEffect, useRef } from 'react';
import QRCode from 'qrcode';

/**
 * Renders a QR code canvas for a given shipmentId.
 */
export function ShipmentQRCode({ shipmentId, size = 140 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current || !shipmentId) return;
    QRCode.toCanvas(canvasRef.current, shipmentId, {
      width: size,
      margin: 1,
      color: { dark: '#1e293b', light: '#f8fafc' },
    }).catch(() => {});
  }, [shipmentId, size]);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
        <canvas ref={canvasRef} />
      </div>
      <p className="text-[10px] text-slate-400 font-mono">{shipmentId}</p>
    </div>
  );
}
