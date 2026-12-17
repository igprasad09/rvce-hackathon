/**
 * Role-aware QR scanner modal.
 *
 * Triggered by qrScanConfigAtom:
 *   { shipment?, role, expectedStatus, nextStatus, onSuccess, label }
 *
 * - Scans any QR code
 * - Looks up the shipment by ID from shipmentsAtom
 * - Validates current status === expectedStatus
 * - Calls api.updateStatus → then onSuccess(updatedShipment)
 * - Logs to activityFeedAtom
 * - Prevents duplicate scans for 2 s
 */
import { useEffect, useRef, useState } from 'react';
import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import { Html5Qrcode } from 'html5-qrcode';
import { X, Camera, CheckCircle2, XCircle, AlertTriangle, Loader2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { qrScanConfigAtom, shipmentsAtom, activityFeedAtom, selectedShipmentAtom } from '@/atoms/app.atom';
import { api } from '@/lib/api';

const SCANNER_ELEM_ID = 'qr-role-scanner';

export function QRScannerModal() {
  const [config, setConfig] = useAtom(qrScanConfigAtom);
  const shipments    = useAtomValue(shipmentsAtom);
  const setShipments = useSetAtom(shipmentsAtom);
  const setFeed      = useSetAtom(activityFeedAtom);
  const setSelected  = useSetAtom(selectedShipmentAtom);

  const [result,   setResult]   = useState(null);  // { ok, text }
  const [camErr,   setCamErr]   = useState(null);
  const [busy,     setBusy]     = useState(false);
  const [manualId, setManualId] = useState('');

  const scannerRef   = useRef(null);
  const startedRef   = useRef(false);
  const fileInputRef = useRef(null);
  const lastScan     = useRef(0);          // debounce: ignore same code within 2 s

  // ── open / close camera ───────────────────────────────────────────────────
  useEffect(() => {
    if (!config) return;
    setResult(null);
    setCamErr(null);
    setBusy(false);
    setManualId('');

    const scanner = new Html5Qrcode(SCANNER_ELEM_ID);
    scannerRef.current = scanner;

    Html5Qrcode.getCameras()
      .then((cams) => {
        if (!cams?.length) { setCamErr('No camera found on this device.'); return; }

        startedRef.current = true;
        scanner.start(
          cams[0].id,
          { fps: 10, qrbox: { width: 240, height: 240 } },
          handleScan,
          () => {}   // per-frame error — silent
        ).catch((e) => {
          startedRef.current = false;
          setCamErr(
            e?.toString().toLowerCase().includes('permission')
              ? 'Camera permission denied. Allow camera access and try again.'
              : `Camera error: ${e}`
          );
        });
      })
      .catch(() => setCamErr('Could not access camera. Use localhost or HTTPS.'));

    return () => stopCamera();
  }, [config]); // eslint-disable-line react-hooks/exhaustive-deps

  const stopCamera = () => {
    if (startedRef.current && scannerRef.current) {
      scannerRef.current.stop().catch(() => {});
      startedRef.current = false;
    }
  };

  // ── scan handler ─────────────────────────────────────────────────────────
  const handleScan = async (raw) => {
    const now = Date.now();
    if (now - lastScan.current < 2000) return;
    lastScan.current = now;

    const scannedId = raw.trim().toUpperCase();

    // Find shipment in local atom first; fall back to API
    let shipment = shipments.find((s) => s.shipmentId === scannedId);
    if (!shipment) {
      try {
        const r = await api.getShipments();
        shipment = r.data?.find((s) => s.shipmentId === scannedId);
      } catch { /* ignore */ }
    }

    if (!shipment) {
      showError(`Shipment ${scannedId} not found.`);
      return;
    }

    const { expectedStatus, nextStatus, role } = config;

    if (config.shipment && scannedId !== config.shipment.shipmentId) {
      showError(`Mismatch: scanned ${scannedId}, expected ${config.shipment.shipmentId}`);
      return;
    }

    if (expectedStatus && shipment.status !== expectedStatus) {
      const msg = role === 'delivery'
        ? `This shipment is not ready for dispatch. Current status: ${shipment.status}`
        : `Shipment ${scannedId} is not in "${expectedStatus}" status (current: ${shipment.status})`;
      showError(msg);
      return;
    }

    // Verify-only mode (from Dashboard): verify QR without mutating status
    if (!nextStatus) {
      stopCamera();
      setBusy(false);
      setResult({ ok: true, text: `${scannedId} verified (${shipment.status}) ✓`, shipment });
      config.onSuccess?.(shipment);
      return;
    }

    // All checks passed — stop camera, apply update
    stopCamera();
    setBusy(true);

    try {
      const updated = await api.updateStatus(shipment.id ?? shipment._id, {
        status: nextStatus,
        note: `${role === 'picker' ? '📦 Packed' : role === 'delivery' ? '🚚 Dispatched' : '✅ Updated'} via QR scan`,
      });

      const updatedShipment = updated.data;

      // Update global shipments atom
      setShipments((prev) =>
        prev.map((s) => ((s.id ?? s._id) === (updatedShipment.id ?? updatedShipment._id) ? updatedShipment : s))
      );

      // Log to activity feed
      setFeed((prev) => [{
        id: `${scannedId}-${Date.now()}`,
        shipmentId: scannedId,
        previousStatus: shipment.status,
        newStatus: nextStatus,
        note: `📷 Scanned by ${role}`,
        timestamp: new Date().toISOString(),
      }, ...prev].slice(0, 50));

      setBusy(false);
      setResult({ ok: true, text: `${scannedId} marked as ${nextStatus} ✓`, shipment: updatedShipment });

      // Call caller's onSuccess callback
      config.onSuccess?.(updatedShipment);

    } catch (err) {
      setBusy(false);
      showError(err.message || 'Status update failed');
      // Restart scanner
      if (scannerRef.current && !startedRef.current) {
        Html5Qrcode.getCameras().then((cams) => {
          if (cams?.length) {
            scannerRef.current.start(cams[0].id, { fps: 10, qrbox: { width: 240, height: 240 } }, handleScan, () => {})
              .then(() => { startedRef.current = true; }).catch(() => {});
          }
        }).catch(() => {});
      }
    }
  };

  const showError = (text) => {
    setResult({ ok: false, text });
    // Restart camera after showing error
    setTimeout(() => setResult(null), 3000);
  };

  const handleClose = () => {
    const verifiedShipment = result?.ok && !config?.nextStatus ? result.shipment : null;
    stopCamera();
    setConfig(null);
    setResult(null);
    setCamErr(null);
    setManualId('');
    if (verifiedShipment) {
      setSelected(verifiedShipment);
    }
  };

  const handleFileScan = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !scannerRef.current) return;
    try {
      const decoded = await scannerRef.current.scanFile(file, false);
      await handleScan(decoded);
    } catch {
      showError('Could not read a QR code from that image. Please try again.');
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    if (!manualId.trim()) return;
    await handleScan(manualId);
  };

  if (!config) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={handleClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden" onClick={(e) => e.stopPropagation()}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${config.role === 'picker' ? 'bg-cyan-50' : 'bg-indigo-50'}`}>
              <Camera size={14} className={config.role === 'picker' ? 'text-cyan-600' : 'text-indigo-600'} />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 capitalize">{config.label ?? config.role} — Scan QR</p>
              <p className="text-xs text-slate-500">
                {config.shipment
                  ? <>Verifying <span className="font-mono font-semibold text-slate-700">{config.shipment.shipmentId}</span></>
                  : 'Point camera at a shipment QR code'}
              </p>
            </div>
          </div>
          <button onClick={handleClose} className="p-1.5 hover:bg-slate-100 rounded-lg transition">
            <X size={15} className="text-slate-500" />
          </button>
        </div>

        {/* Camera */}
        <div className="relative bg-slate-900 min-h-[280px] flex items-center justify-center">
          <div id={SCANNER_ELEM_ID} className="w-full" />

          {/* Targeting frame */}
          {!camErr && !result?.ok && !busy && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-48 h-48 rounded-2xl border-2 border-white/40 relative">
                <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-white rounded-tl-xl" />
                <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-white rounded-tr-xl" />
                <div className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-white rounded-bl-xl" />
                <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-white rounded-br-xl" />
              </div>
            </div>
          )}

          {/* Processing overlay */}
          {busy && (
            <div className="absolute inset-0 bg-slate-900/80 flex flex-col items-center justify-center gap-2">
              <Loader2 size={28} className="text-white animate-spin" />
              <p className="text-sm text-white/80">Updating status…</p>
            </div>
          )}

          {/* Success overlay */}
          {result?.ok && !busy && (
            <div className="absolute inset-0 bg-emerald-950/90 flex flex-col items-center justify-center p-6 text-center gap-2">
              <CheckCircle2 size={40} className="text-emerald-400" />
              <p className="text-sm font-semibold text-white">{result.text}</p>
              {result.shipment && (
                <p className="text-xs text-emerald-200">
                  {result.shipment.origin} → {result.shipment.destination} · {result.shipment.paperType}
                </p>
              )}
            </div>
          )}

          {/* Camera error + HTTP/mobile fallback */}
          {camErr && !result?.ok && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center gap-3 bg-slate-900/95">
              <AlertTriangle size={28} className="text-amber-400" />
              <p className="text-xs text-white/90 leading-relaxed">{camErr}</p>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleFileScan}
              />
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="gap-1.5"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={14} />
                Take Photo / Upload QR
              </Button>

              <form onSubmit={handleManualSubmit} className="flex w-full gap-1.5 pt-1">
                <input
                  type="text"
                  value={manualId}
                  onChange={(e) => setManualId(e.target.value)}
                  placeholder="Or enter Shipment ID"
                  className="flex-1 rounded-md bg-slate-800 border border-slate-700 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-400"
                />
                <Button type="submit" size="sm" disabled={!manualId.trim() || busy}>
                  Go
                </Button>
              </form>
            </div>
          )}
        </div>

        {/* Result banner */}
        {result && (
          <div className={`flex items-start gap-3 px-5 py-3 ${result.ok ? 'bg-emerald-50' : 'bg-red-50'}`}>
            {result.ok
              ? <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
              : <XCircle     size={18} className="text-red-500    shrink-0 mt-0.5" />}
            <p className={`text-sm font-medium ${result.ok ? 'text-emerald-800' : 'text-red-700'}`}>
              {result.text}
            </p>
          </div>
        )}

        {/* Footer */}
        <div className="px-5 py-4 border-t border-slate-100">
          <Button variant="outline" className="w-full" onClick={handleClose}>
            {result?.ok
              ? !config.nextStatus
                ? 'View & Update Status'
                : 'Done'
              : 'Close Scanner'}
          </Button>
        </div>
      </div>
    </div>
  );
}
