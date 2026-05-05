import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Printer } from 'lucide-react';
import { api } from '../lib/api';

interface Asset {
  id: number;
  code: string;
  name: string;
  description: string | null;
  sap_material: string | null;
  logistics_center: string | null;
  origin: string | null;
  destination: string | null;
  area: string;
  status: string;
  criticality: string;
}

interface AssetListResponse {
  assets: Asset[];
}

export default function QRGenerator() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [baseUrl, setBaseUrl] = useState(window.location.origin);

  useEffect(() => {
    api.get<AssetListResponse>('/assets?limit=100').then(d => setAssets(d.assets || [])).catch(console.error).finally(() => setLoading(false));
  }, []);

  const printAll = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const qrCards = assets.map(a => `
      <div style="display:inline-block;border:2px solid #111;border-radius:10px;padding:14px;margin:8px;width:300px;page-break-inside:avoid;vertical-align:top">
        <div style="display:flex;align-items:center;gap:10px;border-bottom:1px solid #ddd;padding-bottom:8px;margin-bottom:10px">
          <img src="/trackore-favicon.png" width="34" height="34" style="border-radius:8px;background:#07101f" />
          <div>
            <div style="font-size:14px;font-weight:900;letter-spacing:1px">TRACKORE</div>
            <div style="font-size:9px;font-weight:800;color:#666;letter-spacing:.8px">DNI DIGITAL INDUSTRIAL</div>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:112px 1fr;gap:10px;align-items:center">
          <img src="https://api.qrserver.com/v1/create-qr-code/?size=112x112&data=${encodeURIComponent(baseUrl + '/scan/' + a.code)}" width="112" height="112" />
          <div>
            <div style="font-size:17px;font-weight:900;margin-bottom:4px">${a.code}</div>
            <div style="font-size:12px;font-weight:800;line-height:1.25">${a.name}</div>
            <div style="font-size:10px;color:#555;margin-top:5px">${a.sap_material || a.description || 'Sin material SAP'}</div>
            <div style="font-size:10px;color:#555">${a.logistics_center || 'Centro no asignado'}</div>
          </div>
        </div>
        <div style="font-size:10px;color:#333;margin-top:10px;border-top:1px solid #ddd;padding-top:8px">
          <strong>Origen:</strong> ${a.origin || 'No asignado'}<br />
          <strong>Destino:</strong> ${a.destination || 'No asignado'}<br />
          <strong>Ubicación:</strong> ${a.area}
        </div>
      </div>
    `).join('');
    printWindow.document.write(`
      <html><head><title>QR Labels - TrackOre</title>
      <style>body{font-family:Inter,sans-serif;padding:20px}@media print{body{padding:0}}</style>
      </head><body>${qrCards}</body></html>
    `);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 500);
  };

  if (loading) return <div className="spinner" />;

  return (
    <>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h2>Generador de Etiquetas QR</h2>
            <p>Genera e imprime etiquetas QR para los activos registrados</p>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-primary" onClick={printAll}><Printer size={16} strokeWidth={2.2} /> Imprimir Todas</button>
          </div>
        </div>
      </div>

      <div className="form-group" style={{ maxWidth: '400px', marginBottom: '24px' }}>
        <label>URL Base (para los QR)</label>
        <input value={baseUrl} onChange={e => setBaseUrl(e.target.value)} />
      </div>

      <div className="qr-grid">
        {assets.map(a => (
          <div key={a.id} className="qr-card">
            <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--accent)', letterSpacing: '1px', marginBottom: '4px' }}>
              TRACKORE
            </div>
            <div className="qr-code-wrapper">
              <QRCodeSVG value={`${baseUrl}/scan/${a.code}`} size={160} level="H" />
            </div>
            <div className="asset-label">{a.code}</div>
            <div className="asset-sub">{a.name}</div>
            <div className="asset-sub">{a.sap_material || a.description}</div>
            <div className="asset-sub">{a.logistics_center || 'Centro no asignado'}</div>
            <div className="asset-sub">{a.origin || 'Origen'} → {a.destination || 'Destino'}</div>
            <div style={{ marginTop: '8px', fontSize: '11px', color: 'var(--text-muted)' }}>{a.area}</div>
            <div style={{ marginTop: '12px' }}>
              <span className={`badge badge-${a.status}`}>{a.status}</span>
              {' '}
              {(a.criticality === 'high' || a.criticality === 'critical') && (
                <span className={`badge-priority ${a.criticality}`}>{a.criticality.toUpperCase()}</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
