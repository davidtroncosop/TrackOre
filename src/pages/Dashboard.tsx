import { useEffect, useState } from 'react';
import { AlertTriangle, Camera, ClipboardList, Clock3, MapPinned, RadioTower, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { getUserContext } from '../lib/auth';

interface ScanSummary {
  id: number;
  asset_code: string;
  asset_name: string;
  operator_name: string;
  location_name: string | null;
  condition: string;
  scanned_at: string;
}

interface Stats {
  totalAssets: number;
  todayScans: number;
  criticalMissing: number;
  maintenanceRequired: number;
  statusBreakdown: { status: string; count: number }[];
  recentScans: ScanSummary[];
  assetsByArea: { area: string; count: number }[];
}

interface ActiveAlert {
  id: number;
  tipo: string;
  mensaje: string;
  severidad: 'info' | 'warning' | 'critical';
  timestamp: string;
  asset_code: string | null;
  asset_name: string | null;
  asset_area: string | null;
}

interface AlertsResponse {
  alerts: ActiveAlert[];
}

const statusLabel: Record<string, string> = {
  deployed: 'Desplegado', in_stock: 'En Stock', in_transit: 'En Tránsito',
  maintenance: 'Mantención', missing: 'Perdido',
};

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr + 'Z').getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `Hace ${mins} min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Hace ${hrs}h`;
  return `Hace ${Math.floor(hrs / 24)}d`;
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [alerts, setAlerts] = useState<ActiveAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const user = getUserContext();

  useEffect(() => {
    Promise.all([
      api.get<Stats>('/stats'),
      api.get<AlertsResponse>('/alerts'),
    ]).then(([statsData, alertsData]) => {
      setStats(statsData);
      setAlerts(alertsData.alerts || []);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="spinner" />;

  if (!stats) return (
    <div className="empty-state">
      <div className="icon"><RadioTower size={48} strokeWidth={1.8} /></div>
      <h3>Conectando con el sistema...</h3>
      <p>Asegúrate de que la base de datos D1 esté configurada.</p>
    </div>
  );

  return (
    <>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h2>Dashboard Operativo</h2>
            <p>Monitoreo en tiempo real de activos en faena con TrackOre</p>
          </div>
          <Link to="/asset-scan" className="btn btn-primary">
            <Camera size={16} strokeWidth={2.2} /> Escanear QR
          </Link>
        </div>
      </div>

      <div className="role-brief">
        <div>
          <span>Perfil activo</span>
          <strong>{user.role === 'admin' ? 'Administrador de Sistema' : user.role === 'supervisor' ? 'Supervisor de Área' : 'Operador'}</strong>
        </div>
        <div>
          <span>Centro logístico</span>
          <strong>{user.role === 'admin' ? 'Todos' : user.logistics_center}</strong>
        </div>
        <div>
          <span>Área operativa</span>
          <strong>{user.role === 'admin' ? 'Cobertura completa' : user.area}</strong>
        </div>
      </div>

      {stats.criticalMissing > 0 && (
        <div className="alert-banner danger">
          <span className="alert-icon"><AlertTriangle size={26} strokeWidth={2.2} /></span>
          <div className="alert-content">
            <div className="alert-title">ACTIVOS CRÍTICOS SIN ESCANEO</div>
            <div className="alert-desc">
              Activos de alta prioridad sin escaneo en las últimas 12 horas. Se requiere verificación inmediata.
            </div>
          </div>
          <span className="alert-count">{stats.criticalMissing}</span>
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="label">Total Activos Rastreados</div>
          <div className="value">{stats.totalAssets.toLocaleString()}</div>
          <div className="sub">Sistema TrackOre</div>
        </div>
        <div className="stat-card">
          <div className="label">Escaneos Hoy</div>
          <div className="value">{stats.todayScans}</div>
          <div className="sub">Últimas 24 horas</div>
        </div>
        <div className="stat-card">
          <div className="label">Mantención Requerida</div>
          <div className="value">{stats.maintenanceRequired}</div>
          <div className="sub">Activos en mantención</div>
        </div>
        <Link to="/alerts" className={`stat-card stat-link ${alerts.some(a => a.severidad === 'critical') ? 'danger' : ''}`}>
          <div className="label">Alertas Activas</div>
          <div className="value">{alerts.length}</div>
          <div className="sub">Inventario inteligente</div>
        </Link>
        {stats.criticalMissing > 0 && (
          <div className="stat-card danger">
            <div className="label">Sin Escaneo Reciente</div>
            <div className="value">{stats.criticalMissing}</div>
            <div className="sub">Alta prioridad</div>
          </div>
        )}
      </div>

      {alerts.length > 0 && (
        <div className="card" style={{ marginBottom: '28px' }}>
          <h3 className="section-title">
            <ShieldAlert size={17} strokeWidth={2.2} /> Alertas de inventario
          </h3>
          <div className="alert-list">
            {alerts.slice(0, 6).map((alert) => (
              <Link key={alert.id} to="/alerts" className={`alert-item ${alert.severidad}`}>
                <span className={`alert-severity ${alert.severidad}`}>{alert.severidad}</span>
                <span className="alert-message">{alert.mensaje}</span>
                <span className="alert-asset">{alert.asset_area || 'Sin area'}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        {/* Recent Scans */}
        <div className="card">
          <h3 className="section-title">
            <Clock3 size={17} strokeWidth={2.2} /> Escaneos Recientes
          </h3>
          <div className="timeline">
            {stats.recentScans.slice(0, 6).map((scan) => (
              <div key={scan.id} className={`timeline-item ${scan.condition === 'warning' ? 'warning' : scan.condition === 'critical' ? 'danger' : ''}`}>
                <div className="timeline-time">{timeAgo(scan.scanned_at)}</div>
                <div className="timeline-content">
                  <strong>{scan.asset_code}</strong> — {scan.asset_name}
                  <br />
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    por {scan.operator_name} · {scan.location_name || 'Ubicación no registrada'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Status Breakdown */}
        <div className="card">
          <h3 className="section-title">
            <ClipboardList size={17} strokeWidth={2.2} /> Estado de Activos
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {stats.statusBreakdown.map((s) => {
              const pct = stats.totalAssets > 0 ? (s.count / stats.totalAssets) * 100 : 0;
              return (
                <div key={s.status}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 600 }}>
                      <span className={`badge badge-${s.status}`}>{statusLabel[s.status] || s.status}</span>
                    </span>
                    <span style={{ fontSize: '13px', fontWeight: 700 }}>{s.count}</span>
                  </div>
                  <div style={{ height: '6px', background: 'var(--bg-secondary)', borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{
                      height: '100%', borderRadius: '3px', width: `${pct}%`, transition: 'width 1s ease',
                      background: s.status === 'deployed' ? 'var(--success)' : s.status === 'missing' ? 'var(--danger)' : s.status === 'maintenance' ? '#a78bfa' : 'var(--accent)',
                    }} />
                  </div>
                </div>
              );
            })}
          </div>

          <h3 className="section-title" style={{ margin: '28px 0 16px' }}>
            <MapPinned size={17} strokeWidth={2.2} /> Activos por Área
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {stats.assetsByArea.map((a) => (
              <div key={a.area} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{a.area}</span>
                <span style={{ fontSize: '13px', fontWeight: 700 }}>{a.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
