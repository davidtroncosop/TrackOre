import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import './index.css';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import ScanPage from './pages/ScanPage';
import Traceability from './pages/Traceability';
import QRGenerator from './pages/QRGenerator';
import AssetDetail from './pages/AssetDetail';
import AssetScan from './pages/AssetScan';
import BulkImport from './pages/BulkImport';
import Login from './pages/Login';
import AlertsCenter from './pages/AlertsCenter';
import UsersRoles from './pages/UsersRoles';
import MyScans from './pages/MyScans';
import { getUserContext, isAuthenticated, type UserRole } from './lib/auth';

function ProtectedRoute() {
  const location = useLocation();

  if (!isAuthenticated()) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}

function RoleLanding() {
  const user = getUserContext();
  if (user.role === 'operator') return <Navigate to="/my-scans" replace />;
  return <Dashboard />;
}

function RequireRole({ roles }: { roles: UserRole[] }) {
  const user = getUserContext();
  if (!roles.includes(user.role)) return <Navigate to="/" replace />;
  return <Outlet />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/scan/:code" element={<ScanPage />} />
          <Route element={<Layout />}>
            <Route path="/" element={<RoleLanding />} />
            <Route path="/asset-scan" element={<AssetScan />} />
            <Route element={<RequireRole roles={['operator']} />}>
              <Route path="/my-scans" element={<MyScans />} />
            </Route>
            <Route element={<RequireRole roles={['admin', 'supervisor']} />}>
              <Route path="/inventory" element={<Inventory />} />
              <Route path="/users" element={<UsersRoles />} />
              <Route path="/traceability" element={<Traceability />} />
              <Route path="/alerts" element={<AlertsCenter />} />
              <Route path="/assets/:id" element={<AssetDetail />} />
            </Route>
            <Route element={<RequireRole roles={['admin']} />}>
              <Route path="/admin/import" element={<BulkImport />} />
              <Route path="/qr" element={<QRGenerator />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
