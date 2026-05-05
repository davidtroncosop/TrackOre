import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  Boxes,
  Camera,
  ChartNoAxesCombined,
  ClipboardList,
  FileSpreadsheet,
  LogOut,
  QrCode,
  Search,
  Settings,
  ShieldAlert,
  UserRound,
} from 'lucide-react';
import { getUserContext, logout } from '../lib/auth';

const navItems = [
  { to: '/', icon: ChartNoAxesCombined, label: 'Dashboard', roles: ['admin', 'supervisor'] },
  { to: '/asset-scan', icon: Camera, label: 'Escanear QR', roles: ['admin', 'supervisor', 'operator'] },
  { to: '/my-scans', icon: ClipboardList, label: 'Mis Escaneos', roles: ['operator'] },
  { to: '/inventory', icon: Boxes, label: 'Inventario', roles: ['admin', 'supervisor'] },
  { to: '/users', icon: UserRound, label: 'Usuarios y Roles', roles: ['admin', 'supervisor'] },
  { to: '/alerts', icon: ShieldAlert, label: 'Alertas', roles: ['admin', 'supervisor'] },
  { to: '/traceability', icon: Search, label: 'Trazabilidad', roles: ['admin', 'supervisor'] },
  { to: '/admin/import', icon: FileSpreadsheet, label: 'Carga Masiva', roles: ['admin'] },
  { to: '/qr', icon: QrCode, label: 'Etiquetas QR', roles: ['admin'] },
];

export default function Layout() {
  const navigate = useNavigate();
  const user = getUserContext();
  const visibleNavItems = navItems.filter((item) => item.roles.includes(user.role));

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <img className="brand-logo" src="/trackore-logo.png" alt="TrackOre" />
          <div>
            <h1>TrackOre</h1>
            <span>DNI Digital · GPS Operativo</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          {visibleNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => isActive ? 'active' : ''}
            >
              <item.icon className="icon" size={18} strokeWidth={2.2} />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <a href="#"><Settings size={17} strokeWidth={2.1} /> Configuración</a>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <span className="topbar-title">TrackOre | Trazabilidad Operativa</span>
          <div className="topbar-actions">
            <div className="search-box">
              <Search size={16} strokeWidth={2.1} />
              <input type="text" placeholder="Buscar activo..." />
            </div>
            <button className="btn-icon" title="Alertas" onClick={() => navigate('/alerts')}><Bell size={17} strokeWidth={2.1} /></button>
            <button className="btn-icon" title={`${user.name} · ${user.role}`}><UserRound size={17} strokeWidth={2.1} /></button>
            <button className="btn-icon" title="Cerrar sesión" onClick={handleLogout}><LogOut size={17} strokeWidth={2.1} /></button>
          </div>
        </header>
        <div className="page-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
