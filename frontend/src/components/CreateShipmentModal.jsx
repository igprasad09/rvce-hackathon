import { useState } from 'react';
import { useSetAtom } from 'jotai';
import toast from 'react-hot-toast';
import { X, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { shipmentsAtom } from '@/atoms/app.atom';

const PAPER_TYPES = ['A4 Bond', 'A3 Bond', 'Recycled', 'Glossy', 'Newsprint', 'Cardstock'];

export function CreateShipmentModal({ onClose }) {
  const setShipments = useSetAtom(shipmentsAtom);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    shipmentId: `SHP-${String(Date.now()).slice(-4)}`,
    origin: '',
    destination: '',
    paperType: 'A4 Bond',
    quantity: '',
  });
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!form.shipmentId.trim()) e.shipmentId = 'Required';
    if (!form.origin.trim()) e.origin = 'Required';
    if (!form.destination.trim()) e.destination = 'Required';
    if (!form.quantity || Number(form.quantity) < 1) e.quantity = 'Must be ≥ 1';
    return e;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }

    setLoading(true);
    try {
      const result = await api.createShipment({ ...form, quantity: Number(form.quantity) });
      setShipments((prev) => [result.data, ...prev]);
      toast.success(`Shipment ${result.data.shipmentId} created`);
      onClose();
    } catch (err) {
      toast.error(err.message || 'Failed to create shipment');
    } finally {
      setLoading(false);
    }
  };

  const field = (name, label, rest = {}) => (
    <div>
      <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
      <input
        value={form[name]}
        onChange={(e) => { setForm((p) => ({ ...p, [name]: e.target.value })); setErrors((p) => ({ ...p, [name]: '' })); }}
        className={`w-full px-3 py-2 text-sm border rounded-lg bg-white outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition ${errors[name] ? 'border-red-400' : 'border-slate-200'}`}
        {...rest}
      />
      {errors[name] && <p className="text-xs text-red-500 mt-1">{errors[name]}</p>}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <div
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-blue-50 rounded-xl flex items-center justify-center">
              <Package size={18} className="text-blue-600" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">New Shipment</h2>
              <p className="text-xs text-slate-500">Register a paper shipment</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-slate-100 rounded-lg transition">
            <X size={16} className="text-slate-500" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {field('shipmentId', 'Shipment ID', { placeholder: 'e.g. SHP-0042', className: 'uppercase' })}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {field('origin', 'Origin', { placeholder: 'e.g. Bangalore' })}
            {field('destination', 'Destination', { placeholder: 'e.g. Mumbai' })}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Paper Type</label>
            <select
              value={form.paperType}
              onChange={(e) => setForm((p) => ({ ...p, paperType: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition"
            >
              {PAPER_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>

          {field('quantity', 'Quantity (reams)', { type: 'number', min: 1, placeholder: '500' })}

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 text-white border-0" disabled={loading}>
              {loading ? 'Creating…' : 'Create Shipment'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
