import { useEffect, useState } from 'react';
import { ArrowLeft, ChartNoAxesCombined, ClipboardList, Clock3, MapPin } from 'lucide-react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../lib/api';

interface Asset {
  id: number;
  code: string;
  name: string;
  description: string | null;
  type: string;
  sap_material: string | null;
  logistics_center: string | null;
  origin: string | null;
  destination: string | null;
  area: string;
  function_desc: string | null;
  status: string;
  criticality: string;
  created_at: string;
}

interface Scan {
  id: number;
  operator_name: string;
  operator_badge: string | null;
  location_name: string | null;
  condition: string;
  notes: string | null;
  scanned_at: string;
}

interface AssetDetailResponse {
  asset: Asset;
  scans: Scan[];
}

const statusLabel: Record<string, string> = {
  deployed: 'Desplegado', in_stock: 'En Stock', in_transit: 'En Tránsito', maintenance: 'Mantención', missing: 'Perdido',
};
const condLabel: Record<string, string> = { good: 'Bueno', warning: 'Precaución', critical: 'Crítico' };

function formatDate(dateStr: string) {
  return new Date(dateStr + 'Z').toLocaleString('es-CL', { dateStyle: 'medium', timeStyle: 'short' });
}

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr + 'Z').getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `Hace ${mins} min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Hace ${hrs}h`;
  return `Hace ${Math.floor(hrs / 24)}d`;
}

export default function AssetDetail() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<AssetDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    api.get<AssetDetailResponse>(`/assets/${id}`).then(setData).catch(console.error).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="spinner" />;
  if (!data?.asset) return <div className="empty-state"><h3>Activo no encontrado</h3></div>;

  const a = data.asset;
  const scans = data.scans || [];

  return (
    <>
      <div className="page-header">
        <Link to="/inventory" className="back-link">
          <ArrowLeft size={14} strokeWidth={2.2} /> Volver al Inventario
        </Link>
        <div className="page-header-row">
          <div>
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              {a.code}
              <span className={`badge badge-${a.status}`}>{statusLabel[a.status] || a.status}</span>
              {(a.criticality === 'high' || a.criticality === 'critical') && (
                <span className={`badge-priority ${a.criticality}`}>{a.criticality.toUpperCase()}</span>
              )}
            </h2>
            <p>{a.name} — {a.description}</p>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '28px' }}>
        <div className="card">
          <h3 className="section-title"><ClipboardList size={17} strokeWidth={2.2} /> Información del Activo</h3>
          <div className="asset-info-card" style={{ margin: 0, background: 'var(--bg-primary)' }}>
            {[
              ['Código', a.code],
              ['Nombre', a.name],
              ['Modelo', a.description || '—'],
              ['Tipo', a.type],
              ['Material SAP', a.sap_material || '—'],
              ['Centro Logístico', a.logistics_center || '—'],
              ['Origen', a.origin || '—'],
              ['Destino', a.destination || '—'],
              ['Área', a.area],
              ['Función', a.function_desc || '—'],
              ['Criticidad', a.criticality],
              ['Registrado', formatDate(a.created_at)],
            ].map(([label, value]) => (
              <div key={label} className="asset-info-row">
                <span className="asset-info-label">{label}</span>
                <span className="asset-info-value">{value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <h3 className="section-title"><ChartNoAxesCombined size={17} strokeWidth={2.2} /> Resumen de Escaneos</h3>
          <div className="stats-grid" style={{ gridTemplateColumns: '1fr 1fr', marginBottom: '16px' }}>
            <div className="stat-card">
              <div className="label">Total Escaneos</div>
              <div className="value">{scans.length}</div>
            </div>
            <div className="stat-card">
              <div className="label">Último Escaneo</div>
              <div className="value" style={{ fontSize: '16px' }}>
                {scans.length > 0 ? timeAgo(scans[0].scanned_at) : '—'}
              </div>
            </div>
          </div>
          {scans.length > 0 && (
            <div className="asset-info-card" style={{ margin: 0, background: 'var(--bg-primary)' }}>
              <div className="asset-info-row">
                <span className="asset-info-label">Último Operador</span>
                <span className="asset-info-value">{scans[0].operator_name}</span>
              </div>
              <div className="asset-info-row">
                <span className="asset-info-label">Última Ubicación</span>
                <span className="asset-info-value">{scans[0].location_name || '—'}</span>
              </div>
              <div className="asset-info-row">
                <span className="asset-info-label">Condición</span>
                <span className={`badge badge-${scans[0].condition}`}>{condLabel[scans[0].condition]}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <h3 className="section-title" style={{ marginBottom: '20px' }}><Clock3 size={17} strokeWidth={2.2} /> Historial de Escaneos</h3>
        {scans.length === 0 ? (
          <div className="empty-state"><p>Este activo no tiene escaneos registrados</p></div>
        ) : (
          <div className="timeline">
            {scans.map((s) => (
              <div key={s.id} className={`timeline-item ${s.condition}`}>
                <div className="timeline-time">{formatDate(s.scanned_at)} · {timeAgo(s.scanned_at)}</div>
                <div className="timeline-content">
                  <strong>{s.operator_name}</strong> {s.operator_badge && `(${s.operator_badge})`}
                  <br />
                  <span className="inline-icon-label"><MapPin size={12} strokeWidth={2.2} /> {s.location_name || 'Sin ubicación'}</span> · <span className={`badge badge-${s.condition}`} style={{ fontSize: '9px' }}>{condLabel[s.condition]}</span>
                  {s.notes && <div style={{ marginTop: '6px', fontSize: '12px', color: 'var(--text-muted)', fontStyle: 'italic' }}>"{s.notes}"</div>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
