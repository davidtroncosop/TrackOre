import { useState, useEffect, useRef, useCallback } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  ArrowLeft,
  BadgeIcon,
  Camera,
  Check,
  MapPin,
  RadioTower,
  RefreshCcw,
  ShieldCheck,
  TriangleAlert,
  UserRound,
} from 'lucide-react';
import { api } from '../lib/api';
import { getUserContext } from '../lib/auth';
import { getSavedOperatorProfile, saveOperatorProfile } from '../lib/operator';

type Step = 'operator' | 'scanning' | 'confirm' | 'success';

interface Asset {
  code: string;
  name: string;
  description: string | null;
  sap_material?: string | null;
  logistics_center?: string | null;
  origin?: string | null;
  destination?: string | null;
  area: string;
  function_desc?: string | null;
  status: string;
}

interface AssetResponse {
  asset: Asset;
}

const condLabel: Record<string, string> = { good: 'Bueno', warning: 'Precaución', critical: 'Crítico' };

export default function AssetScan() {
  const user = getUserContext();
  const [step, setStep] = useState<Step>('scanning');
  const [operator, setOperator] = useState({ name: user.name, badge: user.role.toUpperCase(), area: user.area });
  const [scannedAsset, setScannedAsset] = useState<Asset | null>(null);
  const [scanForm, setScanForm] = useState({ condition: 'good', notes: '', location_name: '' });
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const autoStartedRef = useRef(false);
  const scannerContainerId = 'qr-reader';

  useEffect(() => {
    setOperator({ name: user.name, badge: user.role.toUpperCase(), area: user.area });
  }, [user.area, user.name, user.role]);

  // Get GPS
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => {},
        { enableHighAccuracy: true }
      );
    }
  }, []);

  const stopScanner = useCallback(async () => {
    if (scannerRef.current) {
      try {
        const state = scannerRef.current.getState();
        if (state === 2) { // SCANNING
          await scannerRef.current.stop();
        }
      } catch {
        // Ignore stop errors during teardown/restart.
      }
      scannerRef.current = null;
    }
  }, []);

  const startScanner = useCallback(async () => {
    setCameraError('');
    await stopScanner();

    // Small delay so the DOM container is ready
    await new Promise(r => setTimeout(r, 300));

    const el = document.getElementById(scannerContainerId);
    if (!el) { setCameraError('Contenedor de cámara no encontrado'); return; }

    const scanner = new Html5Qrcode(scannerContainerId);
    scannerRef.current = scanner;

    try {
      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 }, aspectRatio: 1 },
        async (decodedText) => {
          // Extract asset code from the URL or raw text
          let assetCode = decodedText;
          try {
            const url = new URL(decodedText);
            const parts = url.pathname.split('/');
            const scanIdx = parts.indexOf('scan');
            if (scanIdx >= 0 && parts[scanIdx + 1]) {
              assetCode = parts[scanIdx + 1];
            }
          } catch {
            // Not a URL, use raw text
          }

          // Stop scanning immediately
          try {
            await scanner.stop();
          } catch {
            // Ignore stop errors after a successful decode.
          }
          scannerRef.current = null;

          // Fetch asset info
          try {
            const data = await api.get<AssetResponse>(`/assets/${assetCode}`);
            setScannedAsset(data.asset);
            setScanForm({ condition: 'good', notes: '', location_name: '' });
            setStep('confirm');
          } catch {
            setCameraError(`Activo "${assetCode}" no encontrado en el sistema`);
          }
        },
        () => {
          // Ignore continuous decode misses while the camera is searching.
        }
      );
    } catch (err: unknown) {
      setCameraError(err instanceof Error ? err.message : 'No se pudo acceder a la cámara. Verifica los permisos.');
    }
  }, [setStep, stopScanner]);

  // Cleanup on unmount
  useEffect(() => {
    return () => { stopScanner(); };
  }, [stopScanner]);

  useEffect(() => {
    if (step !== 'scanning' || autoStartedRef.current) return;
    autoStartedRef.current = true;
    const timer = window.setTimeout(() => startScanner(), 200);
    return () => window.clearTimeout(timer);
  }, [startScanner, step]);

  const handleOperatorSubmit = () => {
    if (!operator.name.trim()) return;
    saveOperatorProfile(operator);
    setStep('scanning');
    setTimeout(() => startScanner(), 200);
  };

  const handleScanSubmit = async (override?: Partial<typeof scanForm>) => {
    if (!scannedAsset) return;
    const payload = { ...scanForm, ...override };
    setSubmitting(true);
    try {
      await api.post('/scans', {
        asset_code: scannedAsset.code,
        operator_name: operator.name,
        operator_badge: operator.badge || undefined,
        latitude: coords?.lat,
        longitude: coords?.lng,
        location_name: payload.location_name || scannedAsset.area,
        condition: payload.condition,
        notes: payload.notes || undefined,
      });
      setScanForm(payload);
      setStep('success');
    } catch (e: unknown) {
      alert('Error al registrar: ' + (e instanceof Error ? e.message : 'No se pudo registrar el escaneo'));
    }
    setSubmitting(false);
  };

  const handleScanAnother = () => {
    setScannedAsset(null);
    setScanForm({ condition: 'good', notes: '', location_name: '' });
    autoStartedRef.current = false;
    setStep('scanning');
  };

  const handleChangeOperator = () => {
    stopScanner();
    window.location.href = '/login';
  };

  const handleQuickScanSubmit = (condition: 'good' | 'warning' | 'critical', notes = '') => {
    void handleScanSubmit({ condition, notes: notes || scanForm.notes });
  };

  // ── STEP 1: Operator Registration ──
  if (step === 'operator') {
    return (
      <div className="scan-page">
        <div className="scan-card">
          <div className="scan-card-header">
            <div className="scan-hero-icon scan-hero-logo"><img src="/trackore-logo.png" alt="TrackOre" /></div>
            <div style={{ fontSize: '11px', color: 'var(--accent)', fontWeight: 700, letterSpacing: '1px', marginBottom: '8px' }}>TRACKORE</div>
            <h2>Identificación del Operador</h2>
            <p>Ingresa tus datos antes de escanear. Esto permite la trazabilidad de cada activo.</p>
          </div>

          <div className="form-group">
            <label className="inline-icon-label"><UserRound size={14} strokeWidth={2.1} /> Nombre Completo *</label>
            <input
              placeholder="Ej: Juan Pérez"
              value={operator.name}
              onChange={e => setOperator({ ...operator, name: e.target.value })}
              autoFocus
            />
          </div>
          <div className="form-group">
            <label className="inline-icon-label"><BadgeIcon size={14} strokeWidth={2.1} /> Badge / ID de Operador</label>
            <input
              placeholder="Ej: OP-001"
              value={operator.badge}
              onChange={e => setOperator({ ...operator, badge: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="inline-icon-label"><MapPin size={14} strokeWidth={2.1} /> Área de Trabajo</label>
            <select value={operator.area} onChange={e => setOperator({ ...operator, area: e.target.value })}>
              <option value="">Seleccionar área...</option>
              <option value="Sector Norte">Sector Norte</option>
              <option value="Sector Sur">Sector Sur</option>
              <option value="Almacén Central">Almacén Central</option>
              <option value="Centro Logístico">Centro Logístico</option>
              <option value="Planta Concentradora">Planta Concentradora</option>
              <option value="Taller Mantención">Taller Mantención</option>
              <option value="Subterráneo">Subterráneo</option>
              <option value="Administración">Administración</option>
            </select>
          </div>

          <button
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center', padding: '14px', fontSize: '15px', marginTop: '8px' }}
            onClick={handleOperatorSubmit}
            disabled={!operator.name.trim()}
          >
            <Camera size={17} strokeWidth={2.1} /> Comenzar a Escanear
          </button>

          {getSavedOperatorProfile() && (
            <div style={{ marginTop: '16px', padding: '12px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '4px' }}>SESIÓN ANTERIOR</div>
              <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                {getSavedOperatorProfile()?.name} {getSavedOperatorProfile()?.badge && `(${getSavedOperatorProfile()?.badge})`}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── STEP 2: QR Camera Scanner ──
  if (step === 'scanning') {
    return (
      <div className="scan-page">
        <div className="scan-card">
          <div className="scan-card-header">
            <div style={{ fontSize: '11px', color: 'var(--accent)', fontWeight: 700, letterSpacing: '1px', marginBottom: '8px' }}>ESCANEANDO</div>
            <h2>Apunta al Código QR</h2>
            <p>Posiciona el QR del activo dentro del recuadro</p>
          </div>

          {/* Operator badge */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)', marginBottom: '20px' }}>
            <div>
              <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontWeight: 600 }}>OPERADOR</div>
              <div style={{ fontSize: '13px', fontWeight: 600 }}>{operator.name} {operator.badge && <span style={{ color: 'var(--accent)' }}>({operator.badge})</span>}</div>
            </div>
            <button className="btn btn-sm btn-secondary" onClick={handleChangeOperator}>Cambiar</button>
          </div>

          {/* Camera view */}
          <div style={{ borderRadius: 'var(--radius)', overflow: 'hidden', marginBottom: '16px', border: '2px solid var(--border)', background: '#000', minHeight: '300px', position: 'relative' }}>
            <div id={scannerContainerId} style={{ width: '100%' }} />
            {!cameraError && (
              <div className="scan-camera-status" style={{ position: 'absolute', bottom: '12px', left: '50%', transform: 'translateX(-50%)', padding: '6px 16px', background: 'rgba(0,0,0,0.7)', borderRadius: '20px', fontSize: '11px', color: '#fff', fontWeight: 600, whiteSpace: 'nowrap' }}>
                <RadioTower size={13} strokeWidth={2.2} /> Buscando QR...
              </div>
            )}
          </div>

          {cameraError && (
            <div className="scan-inline-alert" style={{ padding: '12px 16px', background: 'var(--danger-bg)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 'var(--radius-sm)', color: 'var(--danger)', fontSize: '12px', marginBottom: '16px' }}>
              <TriangleAlert size={15} strokeWidth={2.1} /> {cameraError}
            </div>
          )}

          {coords && (
            <div className="scan-inline-status" style={{ fontSize: '11px', color: 'var(--success)', marginBottom: '12px' }}>
              <RadioTower size={13} strokeWidth={2.1} /> GPS activo: {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
            </div>
          )}

          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-secondary" style={{ flex: 1, justifyContent: 'center' }} onClick={handleChangeOperator}>
              <ArrowLeft size={16} strokeWidth={2.1} /> Volver
            </button>
            <button className="btn btn-primary" style={{ flex: 1, justifyContent: 'center' }} onClick={() => { stopScanner(); startScanner(); }}>
              <RefreshCcw size={16} strokeWidth={2.1} /> Reiniciar Cámara
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── STEP 3: Confirm Scan ──
  if (step === 'confirm' && scannedAsset) {
    return (
      <div className="scan-page">
        <div className="scan-card">
          <div className="scan-card-header">
            <div className="scan-hero-icon scan-hero-icon-success"><Check size={30} strokeWidth={2.4} /></div>
            <div style={{ fontSize: '11px', color: 'var(--success)', fontWeight: 700, letterSpacing: '1px', marginBottom: '8px' }}>QR DETECTADO</div>
            <h2>Confirmar Escaneo</h2>
            <p>Verifica los datos del activo y registra la condición</p>
          </div>

          {/* Asset info */}
          <div className="asset-info-card">
            <div className="asset-info-row">
              <span className="asset-info-label">Código</span>
              <span className="asset-info-value" style={{ color: 'var(--info)', fontWeight: 800, fontSize: '16px' }}>{scannedAsset.code}</span>
            </div>
            <div className="asset-info-row">
              <span className="asset-info-label">Activo</span>
              <span className="asset-info-value">{scannedAsset.name}</span>
            </div>
            <div className="asset-info-row">
              <span className="asset-info-label">Modelo</span>
              <span className="asset-info-value">{scannedAsset.description || '—'}</span>
            </div>
            {scannedAsset.sap_material && (
              <div className="asset-info-row">
                <span className="asset-info-label">SAP Material</span>
                <span className="asset-info-value" style={{ fontFamily: 'monospace', fontSize: '12px' }}>{scannedAsset.sap_material}</span>
              </div>
            )}
            {scannedAsset.logistics_center && (
              <div className="asset-info-row">
                <span className="asset-info-label">Centro Logístico</span>
                <span className="asset-info-value">{scannedAsset.logistics_center}</span>
              </div>
            )}
            <div className="asset-info-row">
              <span className="asset-info-label">Origen → Destino</span>
              <span className="asset-info-value" style={{ fontSize: '12px' }}>{scannedAsset.origin || '—'} → {scannedAsset.destination || '—'}</span>
            </div>
            <div className="asset-info-row">
              <span className="asset-info-label">Área</span>
              <span className="asset-info-value">{scannedAsset.area}</span>
            </div>
            <div className="asset-info-row">
              <span className="asset-info-label">Función</span>
              <span className="asset-info-value" style={{ fontSize: '11px', maxWidth: '200px', textAlign: 'right' }}>{scannedAsset.function_desc || '—'}</span>
            </div>
            <div className="asset-info-row">
              <span className="asset-info-label">Estado</span>
              <span className={`badge badge-${scannedAsset.status}`}>{scannedAsset.status}</span>
            </div>
          </div>

          {/* Operator info */}
          <div style={{ padding: '10px 14px', background: 'var(--accent-glow)', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(245,158,11,0.2)', marginBottom: '20px', fontSize: '12px' }}>
            <strong style={{ color: 'var(--accent)' }}>Operador:</strong> {operator.name} {operator.badge && `(${operator.badge})`} {operator.area && `· ${operator.area}`}
          </div>

          {/* Scan details form */}
          <div className="form-group">
            <label className="inline-icon-label"><MapPin size={14} strokeWidth={2.1} /> Ubicación Actual</label>
            <input
              placeholder={scannedAsset.area || 'Sector Norte - Zona B'}
              value={scanForm.location_name}
              onChange={e => setScanForm({ ...scanForm, location_name: e.target.value })}
            />
            {coords && <span className="scan-inline-status" style={{ fontSize: '10px', color: 'var(--success)', marginTop: '4px' }}><RadioTower size={12} strokeWidth={2.1} /> GPS: {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}</span>}
          </div>

          <button
            className="btn btn-primary scan-confirm-btn"
            disabled={submitting}
            onClick={() => handleQuickScanSubmit('good', 'Sin novedad')}
          >
            <Check size={17} strokeWidth={2.2} /> {submitting ? 'Registrando...' : 'Sin novedad'}
          </button>

          <div className="issue-panel">
            <label className="inline-icon-label"><TriangleAlert size={14} strokeWidth={2.1} /> Reportar excepción</label>
            <textarea
              placeholder="Describe daño, diferencia de ubicación, preservación incorrecta o stock no coincidente..."
              value={scanForm.notes}
              onChange={e => setScanForm({ ...scanForm, notes: e.target.value })}
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '12px' }}>
              <button
                className="btn btn-secondary"
                style={{ justifyContent: 'center' }}
                disabled={submitting}
                onClick={() => handleQuickScanSubmit('warning')}
              >
                Precaución
              </button>
              <button
                className="btn btn-danger"
                style={{ justifyContent: 'center' }}
                disabled={submitting}
                onClick={() => handleQuickScanSubmit('critical')}
              >
                Crítico
              </button>
            </div>
          </div>

          <button className="btn btn-secondary scan-secondary-btn" style={{ marginTop: '14px' }} onClick={handleScanAnother}>
            <ArrowLeft size={16} strokeWidth={2.1} /> Cancelar y escanear otro
          </button>
        </div>
      </div>
    );
  }

  // ── STEP 4: Success ──
  if (step === 'success') {
    return (
      <div className="scan-page">
        <div className="scan-card">
          <div className="success-check">
            <div className="check-circle"><Check size={42} strokeWidth={2.4} /></div>
            <h3>Escaneo Registrado</h3>
            <p>El activo <strong>{scannedAsset?.code}</strong> ha sido verificado exitosamente.</p>
          </div>

          <div className="asset-info-card" style={{ marginTop: '20px' }}>
            <div className="asset-info-row">
              <span className="asset-info-label">Activo</span>
              <span className="asset-info-value">{scannedAsset?.name}</span>
            </div>
            <div className="asset-info-row">
              <span className="asset-info-label">Operador</span>
              <span className="asset-info-value">{operator.name}</span>
            </div>
            <div className="asset-info-row">
              <span className="asset-info-label">Condición</span>
              <span className="asset-info-value">
                <span className={`badge badge-${scanForm.condition}`}>{condLabel[scanForm.condition]}</span>
              </span>
            </div>
            <div className="asset-info-row">
              <span className="asset-info-label">Ubicación</span>
              <span className="asset-info-value">{scanForm.location_name || scannedAsset?.area || '—'}</span>
            </div>
            {coords && (
              <div className="asset-info-row">
                <span className="asset-info-label">GPS</span>
                <span className="asset-info-value" style={{ fontSize: '11px', fontFamily: 'monospace' }}>{coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}</span>
              </div>
            )}
            <div className="asset-info-row">
              <span className="asset-info-label">Hora</span>
              <span className="asset-info-value">{new Date().toLocaleString('es-CL')}</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
            <button className="btn btn-primary" style={{ flex: 1, justifyContent: 'center', padding: '14px' }} onClick={handleScanAnother}>
              <Camera size={17} strokeWidth={2.1} /> Escanear Otro Activo
            </button>
          </div>
          <button
            className="btn btn-secondary"
            style={{ width: '100%', justifyContent: 'center', marginTop: '12px' }}
            onClick={handleChangeOperator}
          >
            <ShieldCheck size={17} strokeWidth={2.1} /> Cambiar Operador
          </button>
        </div>
      </div>
    );
  }

  return null;
}
