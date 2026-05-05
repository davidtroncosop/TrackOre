import { useEffect, useState } from 'react';
import { Camera, MapPin, RefreshCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { getUserContext } from '../lib/auth';

interface Scan {
  id: number;
  asset_code: string;
  asset_name: string;
  location_name: string | null;
  latitude: number | null;
  longitude: number | null;
  condition: string;
  notes: string | null;
  scanned_at: string;
}

interface ScanListResponse {
  scans: Scan[];
  total: number;
}

const condLabel: Record<string, string> = { good: 'Bueno', warning: 'Precaución', critical: 'Crítico' };

function formatDate(dateStr: string) {
  return new Date(`${dateStr}Z`).toLocaleString('es-CL', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function MyScans() {
  const user = getUserContext();
  const [data, setData] = useState<ScanListResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api.get<ScanListResponse>('/scans?mine=true&limit=30')
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  return (
    <>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h2>Mis Escaneos</h2>
            <p>Historial personal de verificaciones asociadas a {user.name} en {user.logistics_center}.</p>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-secondary" onClick={load}><RefreshCcw size={16} strokeWidth={2.2} /> Actualizar</button>
            <Link className="btn btn-primary" to="/asset-scan"><Camera size={16} strokeWidth={2.2} /> Escanear</Link>
          </div>
        </div>
      </div>

      <div className="role-brief">
        <div><span>Operador</span><strong>{user.name}</strong></div>
        <div><span>Centro logístico</span><strong>{user.logistics_center}</strong></div>
        <div><span>Área asignada</span><strong>{user.area}</strong></div>
      </div>

      <div className="table-container">
        {loading ? <div className="spinner" /> : (
          <table>
            <thead>
              <tr>
                <th>Fecha/Hora</th>
                <th>Activo</th>
                <th>Ubicación</th>
                <th>Condición</th>
                <th>Notas</th>
              </tr>
            </thead>
            <tbody>
              {data?.scans.map((scan) => (
                <tr key={scan.id}>
                  <td><div className="scan-time">{formatDate(scan.scanned_at)}</div></td>
                  <td>
                    <div className="asset-code">{scan.asset_code}</div>
                    <div className="asset-desc">{scan.asset_name}</div>
                  </td>
                  <td>
                    {scan.location_name || user.area}
                    {scan.latitude && scan.longitude && (
                      <div className="scan-info">
                        <span className="inline-icon-label"><MapPin size={11} strokeWidth={2.2} /> {Number(scan.latitude).toFixed(4)}, {Number(scan.longitude).toFixed(4)}</span>
                      </div>
                    )}
                  </td>
                  <td><span className={`badge badge-${scan.condition}`}>{condLabel[scan.condition] || scan.condition}</span></td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '12px' }}>{scan.notes || 'Sin novedad'}</td>
                </tr>
              ))}
              {(!data?.scans || data.scans.length === 0) && (
                <tr><td colSpan={5} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>Todavía no tienes escaneos registrados</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
