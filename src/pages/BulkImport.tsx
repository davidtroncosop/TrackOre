import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, QrCode, UploadCloud, XCircle } from 'lucide-react';
import { api } from '../lib/api';
import { getUserContext } from '../lib/auth';

interface BulkAsset {
  code?: string;
  name?: string;
  description?: string;
  type?: string;
  sap_material?: string;
  logistics_center?: string;
  warehouse?: string;
  movement_class?: string;
  origin?: string;
  destination?: string;
  area?: string;
  function_desc?: string;
  criticality?: string;
}

interface BulkResult {
  created: { id: number; code: string; qr_path: string }[];
  skipped: { code: string; reason: string }[];
  total: number;
}

const headerMap: Record<string, keyof BulkAsset> = {
  codigo: 'code',
  code: 'code',
  nombre: 'name',
  name: 'name',
  descripcion: 'description',
  description: 'description',
  tipo: 'type',
  type: 'type',
  material: 'sap_material',
  'material sap': 'sap_material',
  sap_material: 'sap_material',
  centro: 'logistics_center',
  'centro logistico': 'logistics_center',
  logistics_center: 'logistics_center',
  almacen: 'warehouse',
  warehouse: 'warehouse',
  'clase de movimiento': 'movement_class',
  movement_class: 'movement_class',
  origen: 'origin',
  origin: 'origin',
  destino: 'destination',
  destination: 'destination',
  area: 'area',
  funcion: 'function_desc',
  function_desc: 'function_desc',
  criticidad: 'criticality',
  criticality: 'criticality',
};

function normalizeHeader(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/_/g, ' ');
}

function parseCsvLine(line: string) {
  const values: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    const next = line[i + 1];
    if (char === '"' && next === '"') {
      current += '"';
      i += 1;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      values.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  values.push(current.trim());
  return values;
}

function parseCsv(text: string): BulkAsset[] {
  const lines = text.split(/\r?\n/).filter(line => line.trim().length > 0);
  if (lines.length < 2) return [];
  const headers = parseCsvLine(lines[0]).map(header => headerMap[normalizeHeader(header)]);

  return lines.slice(1).map(line => {
    const values = parseCsvLine(line);
    return values.reduce<BulkAsset>((row, value, index) => {
      const key = headers[index];
      if (key && value) row[key] = value;
      return row;
    }, {});
  }).filter(row => row.sap_material || row.name || row.code);
}

const sampleCsv = [
  'Centro Logistico,Almacen,Material,Clase de Movimiento,Origen,Destino,Nombre,Tipo,Criticidad',
  'CL-TRK01,Bodega 3,SAP-99001001,TRASLADO,Centro Logístico,Bodega 3,Motor Bomba Auxiliar,pump,high',
  'CL-TRK01,Taller Mina,SAP-88002002,DESPACHO,Taller Mina,Planta Concentradora,Kit Sensor Camión,tool,normal',
  'CL-TRK02,Stock Crítico,SAP-77003003,RESERVA,Bodega 2,Área Chancado,Rodamiento Molino,spare,critical',
].join('\n');

function rowIssues(row: BulkAsset) {
  const issues: string[] = [];
  if (!row.sap_material && !row.code) issues.push('Material SAP o código');
  if (!row.logistics_center) issues.push('Centro logístico');
  if (!row.warehouse && !row.area && !row.destination) issues.push('Almacén/área/destino');
  if (!row.origin) issues.push('Origen');
  if (!row.destination) issues.push('Destino');
  return issues;
}

export default function BulkImport() {
  const [rows, setRows] = useState<BulkAsset[]>([]);
  const [result, setResult] = useState<BulkResult | null>(null);
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);
  const user = getUserContext();
  const isAdmin = user.role === 'admin';

  const preview = useMemo(() => rows.slice(0, 8), [rows]);
  const validation = useMemo(() => {
    const invalid = rows.map((row, index) => ({ index, issues: rowIssues(row) })).filter((row) => row.issues.length > 0);
    return {
      invalid,
      validCount: rows.length - invalid.length,
      detectedColumns: Array.from(new Set(rows.flatMap((row) => Object.keys(row)))).length,
    };
  }, [rows]);

  const handleFile = async (file: File) => {
    setError('');
    setResult(null);
    if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
      setError('La carga .xlsx requiere habilitar el parser de Excel. Por ahora usa CSV exportado desde Excel.');
      return;
    }

    const text = await file.text();
    const parsed = parseCsv(text);
    setRows(parsed);
    if (parsed.length === 0) setError('No se encontraron filas válidas. Revisa los encabezados del CSV.');
  };

  const submit = async () => {
    setProcessing(true);
    setError('');
    try {
      const response = await api.post<BulkResult>('/assets/bulk', { assets: rows });
      setResult(response);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'No se pudo procesar la carga masiva');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h2>Carga Masiva de DNI Digital</h2>
            <p>Importa activos SAP y genera códigos QR operativos listos para imprimir.</p>
          </div>
          <a className="btn btn-secondary" href={`data:text/csv;charset=utf-8,${encodeURIComponent(sampleCsv)}`} download="trackore-ejemplo.csv">
            <Download size={16} strokeWidth={2.2} /> Plantilla CSV
          </a>
        </div>
      </div>

      {!isAdmin && (
        <div className="alert-banner danger">
          <XCircle size={24} strokeWidth={2.2} />
          <div className="alert-content">
            <div className="alert-title">PERMISO ADMINISTRADOR REQUERIDO</div>
            <div className="alert-desc">La carga masiva modifica la base operacional y solo está disponible para Administrador de Sistema.</div>
          </div>
        </div>
      )}

      <div className="upload-panel">
        <div className="upload-icon"><FileSpreadsheet size={34} strokeWidth={1.9} /></div>
        <h3>Sube base SAP en CSV</h3>
        <p>Columnas esperadas: Centro Logístico, Almacén, Material, Clase de Movimiento, Origen, Destino.</p>
        <label className={`btn btn-primary ${!isAdmin ? 'disabled' : ''}`}>
          <UploadCloud size={17} strokeWidth={2.2} /> Seleccionar archivo
          <input
            type="file"
            accept=".csv,.xlsx,.xls"
            disabled={!isAdmin}
            onChange={e => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
            }}
            hidden
          />
        </label>
      </div>

      {error && <div className="inline-error">{error}</div>}

      {rows.length > 0 && (
        <div className="card" style={{ marginTop: '24px' }}>
          <div className="page-header-row" style={{ marginBottom: '16px' }}>
            <h3 className="section-title" style={{ margin: 0 }}><QrCode size={17} strokeWidth={2.2} /> {rows.length} activos listos para generar</h3>
            <button className="btn btn-primary" disabled={processing || !isAdmin || validation.validCount === 0} onClick={submit}>
              <QrCode size={16} strokeWidth={2.2} /> {processing ? 'Procesando...' : 'Generar QRs'}
            </button>
          </div>
          <div className="import-summary">
            <div><strong>{validation.detectedColumns}</strong><span>Columnas detectadas</span></div>
            <div><strong>{validation.validCount}</strong><span>Filas completas</span></div>
            <div className={validation.invalid.length ? 'danger' : ''}><strong>{validation.invalid.length}</strong><span>Filas con revisión</span></div>
          </div>
          {validation.invalid.length > 0 && (
            <div className="inline-warning">
              <AlertTriangle size={16} strokeWidth={2.2} />
              {validation.invalid.length} filas tienen campos faltantes. Puedes cargarlas igual; el backend omitirá las que no tengan datos mínimos.
            </div>
          )}
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Material</th>
                  <th>Centro</th>
                  <th>Almacén</th>
                  <th>Origen</th>
                  <th>Destino</th>
                  <th>Movimiento</th>
                  <th>Validación</th>
                </tr>
              </thead>
              <tbody>
                {preview.map((row, index) => (
                  <tr key={`${row.sap_material}-${index}`}>
                    <td>{row.sap_material || row.code || '—'}</td>
                    <td>{row.logistics_center || '—'}</td>
                    <td>{row.warehouse || row.area || '—'}</td>
                    <td>{row.origin || '—'}</td>
                    <td>{row.destination || '—'}</td>
                    <td>{row.movement_class || '—'}</td>
                    <td>
                      {rowIssues(row).length === 0
                        ? <span className="badge badge-good">OK</span>
                        : <span className="badge badge-warning">{rowIssues(row).join(', ')}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {result && (
        <div className="card" style={{ marginTop: '24px' }}>
          <h3 className="section-title"><CheckCircle2 size={17} strokeWidth={2.2} /> Sincronización lista</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
            {result.created.length} activos quedaron disponibles en Workers para escaneo inmediato. {result.skipped.length} filas fueron omitidas.
          </p>
          <div className="qr-result-grid">
            {result.created.slice(0, 12).map(item => (
              <div key={item.code} className="qr-result-item">
                <strong>{item.code}</strong>
                <span>{item.qr_path}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
