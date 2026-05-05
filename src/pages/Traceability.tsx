import { useEffect, useState } from 'react';
import { Download, MapPin } from 'lucide-react';
import { api } from '../lib/api';

interface Scan {
  id: number;
  asset_code: string;
  asset_name: string;
  operator_name: string;
  operator_badge: string | null;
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
  page: number;
  limit: number;
}

const condLabel: Record<string, string> = { good: 'Bueno', warning: 'Precaución', critical: 'Crítico' };

function formatDate(dateStr: string) {
  const d = new Date(dateStr + 'Z');
  return d.toLocaleString('es-CL', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function Traceability() {
  const [data, setData] = useState<ScanListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setLoading(true);
    api.get<ScanListResponse>(`/scans?page=${page}&limit=30`).then(setData).catch(console.error).finally(() => setLoading(false));
  }, [page]);

  return (
    <>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h2>Trazabilidad</h2>
            <p>Historial completo de escaneos — quién, dónde y cuándo se verificó cada activo</p>
          </div>
          <button className="btn btn-secondary"><Download size={16} strokeWidth={2.2} /> Exportar CSV</button>
        </div>
      </div>

      <div className="table-container">
        {loading ? <div className="spinner" /> : (
          <>
            <table>
              <thead>
                <tr>
                  <th>Fecha/Hora</th>
                  <th>Activo</th>
                  <th>Operador</th>
                  <th>Ubicación</th>
                  <th>Condición</th>
                  <th>Notas</th>
                </tr>
              </thead>
              <tbody>
                {data?.scans?.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <div className="scan-time">{formatDate(s.scanned_at)}</div>
                    </td>
                    <td>
                      <div className="asset-code">{s.asset_code}</div>
                      <div className="asset-desc">{s.asset_name}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: '13px' }}>{s.operator_name}</div>
                      {s.operator_badge && <div className="scan-info">Badge: {s.operator_badge}</div>}
                    </td>
                    <td style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                      {s.location_name || '—'}
                      {s.latitude && (
                        <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>
                          <span className="inline-icon-label"><MapPin size={11} strokeWidth={2.2} /> {Number(s.latitude).toFixed(4)}, {Number(s.longitude).toFixed(4)}</span>
                        </div>
                      )}
                    </td>
                    <td><span className={`badge badge-${s.condition}`}>{condLabel[s.condition] || s.condition}</span></td>
                    <td style={{ fontSize: '12px', color: 'var(--text-muted)', maxWidth: '200px' }}>{s.notes || '—'}</td>
                  </tr>
                ))}
                {(!data?.scans || data.scans.length === 0) && (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No hay escaneos registrados</td></tr>
                )}
              </tbody>
            </table>
            {data && data.total > 30 && (
              <div className="pagination">
                <div className="pagination-info">{data.total} escaneos totales</div>
                <div className="pagination-btns">
                  <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Anterior</button>
                  <button className="active">{page}</button>
                  <button onClick={() => setPage(p => p + 1)}>Siguiente</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
