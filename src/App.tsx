import { Routes, Route, Navigate } from 'react-router-dom';
import { Suspense, lazy } from 'react';
import { PatientHome } from './pages/PatientHome';
import { Booking } from './pages/Booking';
import { History } from './pages/History';
import { Settings } from './pages/Settings';
import { ReceptionDashboard } from './pages/ReceptionDashboard';
import { DoctorPanel } from './pages/DoctorPanel';
import { WaitingRoomDisplay } from './pages/WaitingRoomDisplay';
import { Card } from './components/ui/Card';
import { Loader2 } from 'lucide-react';

const LoadingFallback = () => (
  <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
    <Card className="p-8 text-center">
      <Loader2 className="h-8 w-8 animate-spin-slow text-primary mx-auto mb-4" />
      <p className="text-body text-neutral-500">Loading...</p>
    </Card>
  </div>
);

const PatientLayout = () => (
  <Suspense fallback={<LoadingFallback />}>
    <Routes>
      <Route path="/" element={<PatientHome />} />
      <Route path="/booking" element={<Booking />} />
      <Route path="/history" element={<History />} />
      <Route path="/settings" element={<Settings />} />
      <Route path="/cancelled" element={<div className="min-h-screen bg-neutral-50 flex items-center justify-center p-4"><Card className="w-full max-w-md p-8 text-center"><h1 className="text-h1 font-bold mb-2">Booking Cancelled</h1><p className="text-body text-neutral-500 mb-6">Your appointment has been cancelled.</p></Card></div>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </Suspense>
);

const ReceptionLayout = () => (
  <Suspense fallback={<LoadingFallback />}>
    <Routes>
      <Route path="/reception" element={<ReceptionDashboard />} />
      <Route path="/reception/display" element={<WaitingRoomDisplay />} />
      <Route path="/reception/reports" element={<div className="min-h-screen bg-neutral-50 flex items-center justify-center p-4"><Card className="w-full max-w-md p-8 text-center"><h1 className="text-h1 font-bold mb-2">Reports</h1><p className="text-body text-neutral-500 mb-6">Reports page coming soon.</p></Card></div>} />
      <Route path="*" element={<Navigate to="/reception" replace />} />
    </Routes>
  </Suspense>
);

const DoctorLayout = () => (
  <Suspense fallback={<LoadingFallback />}>
    <Routes>
      <Route path="/doctor" element={<DoctorPanel />} />
      <Route path="/doctor/history" element={<div className="min-h-screen bg-neutral-50 flex items-center justify-center p-4"><Card className="w-full max-w-md p-8 text-center"><h1 className="text-h1 font-bold mb-2">Doctor History</h1><p className="text-body text-neutral-500 mb-6">History page coming soon.</p></Card></div>} />
      <Route path="*" element={<Navigate to="/doctor" replace />} />
    </Routes>
  </Suspense>
);

const DisplayLayout = () => (
  <Suspense fallback={<LoadingFallback />}>
    <Routes>
      <Route path="/display" element={<WaitingRoomDisplay />} />
      <Route path="*" element={<Navigate to="/display" replace />} />
    </Routes>
  </Suspense>
);

function App() {
  // Determine layout based on URL path
  const path = window.location.pathname;

  if (path.startsWith('/reception')) {
    return <ReceptionLayout />;
  }
  if (path.startsWith('/doctor')) {
    return <DoctorLayout />;
  }
  if (path.startsWith('/display')) {
    return <DisplayLayout />;
  }
  return <PatientLayout />;
}

export default App;