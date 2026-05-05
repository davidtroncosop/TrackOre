import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, RefreshCcw, ShieldAlert, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { getUserContext } from '../lib/auth';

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

const severityLabel = {
  critical: 'Crítica',
  warning: 'Advertencia',
  info: 'Informativa',
};

const typeLabel: Record<string, string> = {
  sin_movimiento: 'Sin movimiento',
  stock_bajo_minimo: 'Stock bajo mínimo',
  sin_ubicacion: 'Activo sin ubicación',
};

function formatDate(value: string) {
  return new Date(`${value}Z`).toLocaleString('es-CL');
}

export default function AlertsCenter() {
  const [alerts, setAlerts] = useState<ActiveAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [resolvingId, setResolvingId] = useState<number | null>(null);
  const user = getUserContext();

  const loadAlerts = useCallback(() => {
    setLoading(true);
    api.get<AlertsResponse>('/alerts')
      .then((data) => setAlerts(data.alerts || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { loadAlerts(); }, [loadAlerts]);

  const resolveAlert = async (id: number) => {
    setResolvingId(id);
    try {
      await api.put('/alerts', { id });
      setAlerts((current) => current.filter((alert) => alert.id !== id));
    } catch (error: unknown) {
      alert(error instanceof Error ? error.message : 'No se pudo resolver la alerta');
    } finally {
      setResolvingId(null);
    }
  };

  const critical = alerts.filter((alert) => alert.severidad === 'critical').length;
  const warning = alerts.filter((alert) => alert.severidad === 'warning').length;

  return (
    <>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h2>Centro de Alertas</h2>
            <p>Motor inteligente de inventario para brechas de stock, ubicación y movimiento.</p>
          </div>
          <button className="btn btn-secondary" onClick={loadAlerts}>
            <RefreshCcw size={16} strokeWidth={2.2} /> Actualizar
          </button>
        </div>
      </div>

      <div className="stats-grid">
        <div className={`stat-card ${critical > 0 ? 'danger' : ''}`}>
          <div className="label">Críticas</div>
          <div className="value">{critical}</div>
          <div className="sub">Acción inmediata</div>
        </div>
        <div className="stat-card">
          <div className="label">Advertencias</div>
          <div className="value">{warning}</div>
          <div className="sub">Revisar en turno</div>
        </div>
        <div className="stat-card">
          <div className="label">Alcance</div>
          <div className="value">{user.role === 'admin' ? 'ALL' : user.logistics_center}</div>
          <div className="sub">{user.role === 'admin' ? 'Todos los centros' : user.area}</div>
        </div>
      </div>

      {loading ? <div className="spinner" /> : (
        <div className="alert-board">
          {alerts.map((alertItem) => (
            <div key={alertItem.id} className={`alert-card ${alertItem.severidad}`}>
              <div className="alert-card-icon">
                {alertItem.severidad === 'critical'
                  ? <TriangleAlert size={22} strokeWidth={2.2} />
                  : <ShieldAlert size={22} strokeWidth={2.2} />}
              </div>
              <div className="alert-card-body">
                <div className="alert-card-top">
                  <span className={`alert-severity ${alertItem.severidad}`}>{severityLabel[alertItem.severidad]}</span>
                  <span>{typeLabel[alertItem.tipo] || alertItem.tipo}</span>
                  <span>{formatDate(alertItem.timestamp)}</span>
                </div>
                <h3>{alertItem.mensaje}</h3>
                <p>{alertItem.asset_name || 'Activo sin detalle'} · {alertItem.asset_area || 'Sin área registrada'}</p>
              </div>
              <div className="alert-card-actions">
                <Link className="btn btn-sm btn-secondary" to={alertItem.asset_code ? `/assets/${alertItem.asset_code}` : '/inventory'}>Ver activo</Link>
                <button
                  className="btn btn-sm btn-primary"
                  disabled={resolvingId === alertItem.id}
                  onClick={() => void resolveAlert(alertItem.id)}
                >
                  <CheckCircle2 size={15} strokeWidth={2.2} /> {resolvingId === alertItem.id ? 'Resolviendo...' : 'Resolver'}
                </button>
              </div>
            </div>
          ))}

          {alerts.length === 0 && (
            <div className="empty-state">
              <div className="icon"><CheckCircle2 size={48} strokeWidth={1.8} /></div>
              <h3>Sin alertas activas</h3>
              <p>El inventario no tiene anomalías abiertas para tu perfil.</p>
            </div>
          )}
        </div>
      )}
    </>
  );
}
