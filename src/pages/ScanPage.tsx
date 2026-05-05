import { useEffect, useState } from 'react';
import {
  BadgeIcon,
  Check,
  ClipboardCheck,
  ClipboardList,
  Gauge,
  MapPin,
  RadioTower,
  Route,
  ShieldCheck,
  UserRound,
  Wrench,
  X,
} from 'lucide-react';
import { useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { getSavedOperatorProfile, saveOperatorProfile } from '../lib/operator';

interface Asset {
  code: string;
  name: string;
  description: string | null;
  sap_material: string | null;
  logistics_center: string | null;
  origin: string | null;
  destination: string | null;
  area: string;
  function_desc: string | null;
  status: string;
}

interface AssetResponse {
  asset: Asset;
}

export default function ScanPage() {
  const { code } = useParams<{ code: string }>();
  const [asset, setAsset] = useState<Asset | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showIssueForm, setShowIssueForm] = useState(false);
  const [form, setForm] = useState({
    operator_name: '', operator_badge: '', operator_area: '', condition: 'good', notes: '', location_name: '',
  });
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    if (!code) return;
    api.get<AssetResponse>(`/assets/${code}`).then(data => { setAsset(data.asset); }).catch(() => setError('Activo no encontrado')).finally(() => setLoading(false));
    const savedOperator = getSavedOperatorProfile();
    if (savedOperator) {
      setForm(current => ({
        ...current,
        operator_name: savedOperator.name || current.operator_name,
        operator_badge: savedOperator.badge || current.operator_badge,
        operator_area: savedOperator.area || current.operator_area,
      }));
    }
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => {},
        { enableHighAccuracy: true }
      );
    }
  }, [code]);

  const handleSubmit = async (condition = form.condition) => {
    if (!form.operator_name.trim()) {
      alert('Ingresa el nombre del operador para registrar la trazabilidad');
      return;
    }
    setSubmitting(true);
    try {
      saveOperatorProfile({
        name: form.operator_name.trim(),
        badge: form.operator_badge.trim(),
        area: form.operator_area.trim(),
      });
      await api.post('/scans', {
        asset_code: code,
        operator_name: form.operator_name.trim(),
        operator_badge: form.operator_badge || undefined,
        latitude: coords?.lat,
        longitude: coords?.lng,
        location_name: form.location_name || asset?.destination || asset?.area || undefined,
        condition,
        notes: form.notes || undefined,
      });
      setForm(current => ({ ...current, condition }));
      setSubmitted(true);
    } catch (e: unknown) { alert('Error: ' + (e instanceof Error ? e.message : 'No se pudo registrar el escaneo')); }
    setSubmitting(false);
  };

  if (loading) return (
    <div className="scan-page">
      <div className="scan-card" style={{ textAlign: 'center' }}>
        <div className="spinner" />
        <p style={{ color: 'var(--text-muted)', marginTop: '12px' }}>Cargando activo...</p>
      </div>
    </div>
  );

  if (error) return (
    <div className="scan-page">
      <div className="scan-card" style={{ textAlign: 'center' }}>
        <div className="scan-error-icon"><X size={44} strokeWidth={2.4} /></div>
        <h3 style={{ marginBottom: '8px' }}>Activo No Encontrado</h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>El código "{code}" no está registrado en el sistema.</p>
      </div>
    </div>
  );

  if (submitted) return (
    <div className="scan-page">
      <div className="scan-card">
        <div className="success-check">
          <div className="check-circle"><Check size={38} strokeWidth={3} /></div>
          <h3>Escaneo Registrado</h3>
          <p>El activo <strong>{asset?.code}</strong> ha sido verificado exitosamente.</p>
        </div>
        <div className="asset-info-card" style={{ marginTop: '20px' }}>
          <div className="asset-info-row">
            <span className="asset-info-label">Operador</span>
            <span className="asset-info-value">{form.operator_name || 'No informado'}</span>
          </div>
          <div className="asset-info-row">
            <span className="asset-info-label">Condición</span>
            <span className="asset-info-value">
              <span className={`badge badge-${form.condition}`}>{form.condition === 'good' ? 'Bueno' : form.condition === 'warning' ? 'Precaución' : 'Crítico'}</span>
            </span>
          </div>
          {coords && (
            <div className="asset-info-row">
              <span className="asset-info-label">Coordenadas</span>
              <span className="asset-info-value" style={{ fontSize: '11px' }}>{coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}</span>
            </div>
          )}
        </div>
        <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={() => { setSubmitted(false); setForm({ operator_name: form.operator_name, operator_badge: form.operator_badge, operator_area: form.operator_area, condition: 'good', notes: '', location_name: '' }); }}>
          <ClipboardCheck size={17} strokeWidth={2.2} /> Escanear Otro Activo
        </button>
      </div>
    </div>
  );

  return (
    <div className="scan-page">
      <div className="scan-card">
        <div className="scan-card-header">
          <div className="scan-hero-icon scan-hero-logo">
            <img src="/trackore-logo.png" alt="TrackOre" />
          </div>
          <div style={{ fontSize: '11px', color: 'var(--accent)', fontWeight: 700, letterSpacing: '1px', marginBottom: '8px' }}>TRACKORE</div>
          <h2>Registro de Escaneo</h2>
          <p>DNI digital del activo operativo</p>
        </div>

        <div className="asset-info-card">
          <div className="asset-info-row">
            <span className="asset-info-label">Código</span>
            <span className="asset-info-value" style={{ color: 'var(--info)', fontWeight: 800 }}>{asset?.code}</span>
          </div>
          <div className="asset-info-row">
            <span className="asset-info-label">Activo</span>
            <span className="asset-info-value">{asset?.name}</span>
          </div>
          <div className="asset-info-row">
            <span className="asset-info-label">Modelo</span>
            <span className="asset-info-value">{asset?.description || '—'}</span>
          </div>
          <div className="asset-info-row">
            <span className="asset-info-label">Material SAP</span>
            <span className="asset-info-value">{asset?.sap_material || '—'}</span>
          </div>
          <div className="asset-info-row">
            <span className="asset-info-label">Centro</span>
            <span className="asset-info-value">{asset?.logistics_center || '—'}</span>
          </div>
          <div className="asset-info-row">
            <span className="asset-info-label"><Route size={12} strokeWidth={2.2} /> Ruta</span>
            <span className="asset-info-value" style={{ fontSize: '12px', maxWidth: '220px', textAlign: 'right' }}>{asset?.origin || 'Origen'} → {asset?.destination || 'Destino'}</span>
          </div>
          <div className="asset-info-row">
            <span className="asset-info-label">Área</span>
            <span className="asset-info-value">{asset?.area}</span>
          </div>
          <div className="asset-info-row">
            <span className="asset-info-label">Función</span>
            <span className="asset-info-value" style={{ fontSize: '12px', maxWidth: '200px', textAlign: 'right' }}>{asset?.function_desc || '—'}</span>
          </div>
          <div className="asset-info-row">
            <span className="asset-info-label">Estado</span>
            <span className={`badge badge-${asset?.status}`}>{asset?.status}</span>
          </div>
        </div>

        <div className="issue-panel" style={{ marginBottom: '14px' }}>
          <div className="section-title" style={{ marginBottom: '14px' }}>
            <UserRound size={16} strokeWidth={2.2} /> Datos del operador
          </div>
          <div className="form-group">
            <label className="inline-icon-label"><UserRound size={14} strokeWidth={2.2} /> Nombre del operador *</label>
            <input placeholder="Ej: Juan Pérez" value={form.operator_name} onChange={e => setForm({ ...form, operator_name: e.target.value })} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="form-group">
              <label className="inline-icon-label"><BadgeIcon size={14} strokeWidth={2.2} /> Badge</label>
              <input placeholder="OP-001" value={form.operator_badge} onChange={e => setForm({ ...form, operator_badge: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="inline-icon-label"><MapPin size={14} strokeWidth={2.2} /> Área</label>
              <input placeholder="Almacén Central" value={form.operator_area} onChange={e => setForm({ ...form, operator_area: e.target.value })} />
            </div>
          </div>
        </div>

        <div className="checkpoint-panel">
          <div>
            <div className="checkpoint-title"><ShieldCheck size={17} strokeWidth={2.2} /> Punto de control verificado</div>
            <div className="checkpoint-meta">
              <span className="inline-icon-label"><UserRound size={12} strokeWidth={2.2} /> {form.operator_name || 'Operador pendiente'}</span>
              {form.operator_area && <span className="inline-icon-label"><MapPin size={12} strokeWidth={2.2} /> {form.operator_area}</span>}
              <span className="inline-icon-label"><MapPin size={12} strokeWidth={2.2} /> {form.location_name || asset?.destination || asset?.area}</span>
            </div>
            {coords && <div className="checkpoint-gps"><RadioTower size={12} strokeWidth={2.2} /> GPS capturado: {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}</div>}
          </div>
        </div>

        <button className="btn btn-primary scan-confirm-btn" onClick={() => handleSubmit('good')} disabled={submitting}>
          {submitting ? 'Confirmando...' : <><Check size={20} strokeWidth={3} /> Confirmar sin novedad</>}
        </button>

        <button className="btn btn-secondary scan-secondary-btn" onClick={() => {
          setShowIssueForm(value => !value);
          setForm(current => ({ ...current, condition: current.condition === 'good' ? 'warning' : current.condition }));
        }}>
          <Wrench size={16} strokeWidth={2.2} /> {showIssueForm ? 'Ocultar novedad' : 'Reportar novedad'}
        </button>

        {showIssueForm && (
          <div className="issue-panel">
            <div className="form-group">
              <label className="inline-icon-label"><UserRound size={14} strokeWidth={2.2} /> Operador</label>
              <input placeholder="Operador checkpoint" value={form.operator_name} onChange={e => setForm({ ...form, operator_name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="inline-icon-label"><BadgeIcon size={14} strokeWidth={2.2} /> Badge ID</label>
              <input placeholder="OP-001" value={form.operator_badge} onChange={e => setForm({ ...form, operator_badge: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="inline-icon-label"><MapPin size={14} strokeWidth={2.2} /> Ubicación operacional</label>
              <input placeholder={asset?.destination || 'Punto de control'} value={form.location_name} onChange={e => setForm({ ...form, location_name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="inline-icon-label"><Gauge size={14} strokeWidth={2.2} /> Condición del Activo</label>
              <select value={form.condition} onChange={e => setForm({ ...form, condition: e.target.value })}>
                <option value="warning">Precaución — Requiere atención</option>
                <option value="critical">Crítico — Intervención inmediata</option>
              </select>
            </div>
            <div className="form-group">
              <label className="inline-icon-label"><ClipboardList size={14} strokeWidth={2.2} /> Observación</label>
              <textarea placeholder="Describe la novedad operacional..." value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
            </div>
            <button className="btn btn-danger" style={{ width: '100%', justifyContent: 'center' }} onClick={() => handleSubmit(form.condition)} disabled={submitting}>
              <ClipboardCheck size={17} strokeWidth={2.2} /> Registrar novedad
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
