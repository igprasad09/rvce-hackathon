import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Sidebar } from '@/components/Sidebar';
import { QRScannerModal } from '@/components/QRScannerModal';
import Dashboard from '@/pages/Dashboard';
import PickerPage from '@/pages/PickerPage';
import DeliveryPage from '@/pages/DeliveryPage';
import PredictorPage from '@/pages/PredictorPage';

export default function App() {
  return (
    <BrowserRouter>
      <div className="flex flex-col md:flex-row h-[100dvh] bg-slate-50 overflow-hidden">
        <Sidebar />
        <main className="flex-1 min-w-0 flex flex-col overflow-hidden">
          <Routes>
            <Route path="/"         element={<Dashboard />} />
            <Route path="/picker"    element={<PickerPage />} />
            <Route path="/delivery"  element={<DeliveryPage />} />
            <Route path="/predictor" element={<PredictorPage />} />
          </Routes>
        </main>
        {/* Global scanner modal — available on every page */}
        <QRScannerModal />
      </div>
    </BrowserRouter>
  );
}
