import { useCallback, useEffect, useState } from 'react';
import { Plus, RefreshCcw, SquarePlus } from 'lucide-react';
import { Link } from 'react-router-dom';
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
  status: string;
  area: string;
  last_location: string | null;
  last_scanned: string | null;
  last_operator: string | null;
}

interface AssetListResponse {
  assets: Asset[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const statusLabel: Record<string, string> = {
  deployed: 'Desplegado', in_stock: 'En Stock', in_transit: 'En Tránsito',
  maintenance: 'Mantención', missing: 'Perdido',
};

function timeAgo(dateStr: string | null) {
  if (!dateStr) return '—';
  const diff = Date.now() - new Date(dateStr + 'Z').getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `Hace ${mins} min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Hace ${hrs}h`;
  return `Hace ${Math.floor(hrs / 24)}d`;
}

export default function Inventory() {
  const [data, setData] = useState<AssetListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ area: '', status: '', search: '', page: 1 });
  const [showModal, setShowModal] = useState(false);
  const emptyForm = {
    code: '',
    name: '',
    description: '',
    type: 'equipment',
    sap_material: '',
    logistics_center: '',
    origin: '',
    destination: '',
    area: '',
    function_desc: '',
    criticality: 'normal',
  };
  const [form, setForm] = useState(emptyForm);

  const loadAssets = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filters.area) params.set('area', filters.area);
    if (filters.status) params.set('status', filters.status);
    if (filters.search) params.set('search', filters.search);
    params.set('page', String(filters.page));
    api.get<AssetListResponse>(`/assets?${params}`).then(setData).catch(console.error).finally(() => setLoading(false));
  }, [filters]);

  useEffect(() => { loadAssets(); }, [loadAssets]);

  const handleCreate = async () => {
    try {
      await api.post('/assets', form);
      setShowModal(false);
      setForm(emptyForm);
      loadAssets();
    } catch (e: unknown) { alert(e instanceof Error ? e.message : 'Error al registrar el activo'); }
  };

  return (
    <>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h2>Inventario de Activos</h2>
            <p>Control en tiempo real de activos operacionales en todos los sectores</p>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button className="btn btn-secondary" onClick={loadAssets}><RefreshCcw size={16} strokeWidth={2.2} /> Actualizar</button>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={16} strokeWidth={2.4} /> Nuevo Activo</button>
          </div>
        </div>
      </div>

      {data && (
        <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <div className="stat-card">
            <div className="label">Total Activos</div>
            <div className="value">{data.total}</div>
          </div>
          <div className="stat-card">
            <div className="label">Página</div>
            <div className="value">{data.page} / {data.totalPages || 1}</div>
          </div>
          <div className="stat-card">
            <div className="label">Mostrando</div>
            <div className="value">{data.assets?.length || 0}</div>
          </div>
        </div>
      )}

      <div className="table-container">
        <div className="table-filters">
          <input
            type="text" placeholder="Buscar por código o nombre..."
            className="filter-select" style={{ width: '220px' }}
            value={filters.search}
            onChange={e => setFilters({ ...filters, search: e.target.value, page: 1 })}
          />
          <select className="filter-select" value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value, page: 1 })}>
            <option value="">Todos los Estados</option>
            <option value="deployed">Desplegado</option>
            <option value="in_stock">En Stock</option>
            <option value="in_transit">En Tránsito</option>
            <option value="maintenance">Mantención</option>
            <option value="missing">Perdido</option>
          </select>
          <select className="filter-select" value={filters.area} onChange={e => setFilters({ ...filters, area: e.target.value, page: 1 })}>
            <option value="">Todas las Áreas</option>
            <option value="Sector Norte">Sector Norte</option>
            <option value="Sector Sur">Sector Sur</option>
            <option value="Almacén">Almacén</option>
            <option value="Centro Logístico">Centro Logístico</option>
            <option value="Planta">Planta</option>
          </select>
        </div>

        {loading ? <div className="spinner" /> : (
          <>
            <table>
              <thead>
                <tr>
                  <th>Código</th>
                  <th>DNI SAP</th>
                  <th>Estado</th>
                  <th>Ubicación Actual</th>
                  <th>Último Escaneo</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {data?.assets?.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <Link to={`/assets/${a.id}`} className="asset-code">{a.code}</Link>
                    </td>
                    <td>
                      <div className="asset-name">{a.name}</div>
                      <div className="asset-desc">{a.sap_material || a.description}</div>
                      <div className="asset-desc">{a.logistics_center || 'Centro no asignado'} · {a.origin || 'Origen no asignado'} → {a.destination || 'Destino no asignado'}</div>
                    </td>
                    <td><span className={`badge badge-${a.status}`}>{statusLabel[a.status] || a.status}</span></td>
                    <td style={{ color: a.status === 'missing' ? 'var(--danger)' : 'var(--text-secondary)', fontSize: '13px', fontStyle: a.status === 'missing' ? 'italic' : 'normal' }}>
                      {a.last_location || a.area}
                    </td>
                    <td>
                      <div className="scan-time" style={{ color: !a.last_scanned ? 'var(--text-muted)' : undefined }}>
                        {a.last_scanned ? timeAgo(a.last_scanned) : 'Sin escaneo'}
                      </div>
                      {a.last_operator && <div className="scan-info">por {a.last_operator}</div>}
                    </td>
                    <td>
                      <Link to={`/assets/${a.id}`} className="btn btn-sm btn-secondary">Ver</Link>
                    </td>
                  </tr>
                ))}
                {(!data?.assets || data.assets.length === 0) && (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No se encontraron activos</td></tr>
                )}
              </tbody>
            </table>
            {data && data.totalPages > 1 && (
              <div className="pagination">
                <div className="pagination-info">Mostrando {data.assets?.length} de {data.total} activos</div>
                <div className="pagination-btns">
                  <button disabled={data.page <= 1} onClick={() => setFilters({ ...filters, page: filters.page - 1 })}>Anterior</button>
                  {Array.from({ length: Math.min(data.totalPages, 5) }, (_, i) => (
                    <button key={i + 1} className={data.page === i + 1 ? 'active' : ''} onClick={() => setFilters({ ...filters, page: i + 1 })}>{i + 1}</button>
                  ))}
                  <button disabled={data.page >= data.totalPages} onClick={() => setFilters({ ...filters, page: filters.page + 1 })}>Siguiente</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3 className="section-title"><SquarePlus size={18} strokeWidth={2.2} /> Registrar Nuevo Activo</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label>Código del Activo</label>
                <input placeholder="EQ-XXX-XX" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Tipo</label>
                <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                  <option value="equipment">Equipo</option>
                  <option value="vehicle">Vehículo</option>
                  <option value="generator">Generador</option>
                  <option value="pump">Bomba</option>
                  <option value="tool">Herramienta</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label>Nombre</label>
              <input placeholder="Nombre del activo" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Descripción / Modelo</label>
              <input placeholder="Model: ..." value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label>Material SAP</label>
                <input placeholder="SAP-00000000" value={form.sap_material} onChange={e => setForm({ ...form, sap_material: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Centro Logístico</label>
                <input placeholder="CL-ES01" value={form.logistics_center} onChange={e => setForm({ ...form, logistics_center: e.target.value })} />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label>Origen</label>
                <input placeholder="Centro Logístico" value={form.origin} onChange={e => setForm({ ...form, origin: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Destino</label>
                <input placeholder="Sector Norte - Zona B" value={form.destination} onChange={e => setForm({ ...form, destination: e.target.value })} />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label>Área</label>
                <input placeholder="Sector Norte - Zona A" value={form.area} onChange={e => setForm({ ...form, area: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Criticidad</label>
                <select value={form.criticality} onChange={e => setForm({ ...form, criticality: e.target.value })}>
                  <option value="low">Baja</option>
                  <option value="normal">Normal</option>
                  <option value="high">Alta</option>
                  <option value="critical">Crítica</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label>Función</label>
              <input placeholder="Descripción de la función del activo" value={form.function_desc} onChange={e => setForm({ ...form, function_desc: e.target.value })} />
            </div>
            <div className="modal-actions">
              <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
              <button className="btn btn-primary" onClick={handleCreate}>Registrar Activo</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
