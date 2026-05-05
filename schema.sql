-- QR Checkpoint - Mining Asset Tracking System
-- Database Schema for Cloudflare D1

-- Operators / Users
CREATE TABLE IF NOT EXISTS operators (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  badge_id TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'operator', -- operator, supervisor, admin
  area TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Assets
CREATE TABLE IF NOT EXISTS assets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE NOT NULL,            -- e.g. EQ-990-HX
  name TEXT NOT NULL,                   -- e.g. Heavy Drill Rig Core
  description TEXT,                     -- e.g. Model: Atlas Copco X20
  type TEXT NOT NULL,                   -- equipment, vehicle, generator, pump, tool
  sap_material TEXT,                    -- SAP material number / equipment reference
  logistics_center TEXT,                -- SAP logistics center
  origin TEXT,                          -- Planned origin checkpoint
  destination TEXT,                     -- Planned destination checkpoint
  preservation_mode TEXT NOT NULL DEFAULT 'standard', -- standard, climate_controlled, humidity_controlled
  preservation_status TEXT NOT NULL DEFAULT 'ok', -- ok, warning, critical
  preservation_notes TEXT,
  storage_requirements TEXT,
  storage_max_days INTEGER NOT NULL DEFAULT 90,
  quantity_on_hand INTEGER NOT NULL DEFAULT 1,
  system_quantity INTEGER NOT NULL DEFAULT 1,
  min_operational_stock INTEGER NOT NULL DEFAULT 1,
  last_preservation_check_at TEXT,
  next_preservation_check_at TEXT,
  area TEXT NOT NULL,                   -- Centro Logístico, Almacén, Sector Norte, etc.
  function_desc TEXT,                   -- What function it serves
  status TEXT NOT NULL DEFAULT 'in_stock', -- in_stock, deployed, in_transit, maintenance, missing
  criticality TEXT NOT NULL DEFAULT 'normal', -- low, normal, high, critical
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Scans (the core traceability records)
CREATE TABLE IF NOT EXISTS scans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  asset_id INTEGER NOT NULL,
  operator_name TEXT NOT NULL,
  operator_badge TEXT,
  latitude REAL,
  longitude REAL,
  location_name TEXT,                   -- e.g. Sector Norte - Zone B
  condition TEXT NOT NULL DEFAULT 'good', -- good, warning, critical
  notes TEXT,
  scanned_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (asset_id) REFERENCES assets(id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_assets_code ON assets(code);
CREATE INDEX IF NOT EXISTS idx_assets_status ON assets(status);
CREATE INDEX IF NOT EXISTS idx_assets_area ON assets(area);
CREATE INDEX IF NOT EXISTS idx_scans_asset_id ON scans(asset_id);
CREATE INDEX IF NOT EXISTS idx_scans_scanned_at ON scans(scanned_at);
CREATE INDEX IF NOT EXISTS idx_operators_badge ON operators(badge_id);

-- Alert rules and generated alerts
CREATE TABLE IF NOT EXISTS reglas_alerta (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo TEXT NOT NULL,
  umbral INTEGER NOT NULL,
  activo_categoria TEXT,
  enabled INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS alertas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo TEXT NOT NULL,
  activo_id INTEGER,
  mensaje TEXT NOT NULL,
  severidad TEXT NOT NULL DEFAULT 'warning',
  resuelta INTEGER NOT NULL DEFAULT 0,
  timestamp TEXT NOT NULL DEFAULT (datetime('now')),
  resolved_at TEXT,
  FOREIGN KEY (activo_id) REFERENCES assets(id)
);

CREATE INDEX IF NOT EXISTS idx_alertas_tipo_activo ON alertas(tipo, activo_id, resuelta);
CREATE INDEX IF NOT EXISTS idx_alertas_resuelta ON alertas(resuelta);

-- Seed data: Sample operators
INSERT INTO operators (name, badge_id, role, area) VALUES
  ('Juan Pérez', 'OP-001', 'operator', 'Sector Norte'),
  ('María González', 'OP-002', 'operator', 'Centro Logístico'),
  ('Carlos Muñoz', 'SV-001', 'supervisor', 'Almacén Central'),
  ('Andrea Silva', 'SV-002', 'supervisor', 'Sector Norte'),
  ('Roberto Díaz', 'AD-001', 'admin', 'Administración');

-- Seed data: Sample assets
INSERT INTO assets (code, name, description, type, sap_material, logistics_center, origin, destination, preservation_mode, preservation_status, preservation_notes, storage_requirements, storage_max_days, quantity_on_hand, system_quantity, min_operational_stock, last_preservation_check_at, next_preservation_check_at, area, function_desc, status, criticality) VALUES
  ('EQ-990-HX', 'Heavy Drill Rig Core', 'Model: Atlas Copco X20', 'equipment', 'SAP-30011890', 'CL-ES01', 'Centro Logístico', 'Sector Norte - Zona B', 'climate_controlled', 'ok', 'Sellos y lubricación verificados.', 'Mantener cubierto y bajo 28C.', 45, 1, 1, 1, datetime('now', '-6 days'), datetime('now', '+9 days'), 'Sector Norte - Zona B', 'Perforación de exploración en roca dura', 'deployed', 'critical'),
  ('VH-442-TR', 'Transport Loader', 'Model: Cat 994K', 'vehicle', 'SAP-45002771', 'CL-ES02', 'Taller Mina', 'Depósito Principal', 'standard', 'ok', 'Preservación operacional al día.', 'Patio techado y ruedas calzadas.', 30, 1, 1, 1, datetime('now', '-4 days'), datetime('now', '+5 days'), 'Ruta Principal → Depósito', 'Transporte de material entre sectores', 'in_transit', 'high'),
  ('GN-110-PW', 'Portable Generator Unit', 'Model: Cummins QSK60', 'generator', 'SAP-51004420', 'CL-ES03', 'Almacén Central', 'Subterráneo L3', 'humidity_controlled', 'critical', 'Equipo sin control de humedad desde la última inspección.', 'Humedad relativa menor a 60% y encapsulado.', 14, 0, 1, 1, datetime('now', '-18 days'), datetime('now', '-4 days'), 'Subterráneo L3', 'Generación eléctrica de respaldo', 'missing', 'critical'),
  ('SP-882-PR', 'Slurry Pump Assembly', 'Model: Warman AH', 'pump', 'SAP-22008112', 'CL-ES01', 'Planta Concentradora', 'Almacén Central - Bahía 4', 'humidity_controlled', 'warning', 'Aplicar rotación de eje y renovar inhibidor anticorrosivo.', 'Bodega seca y rotación mecánica semanal.', 21, 2, 3, 2, datetime('now', '-16 days'), datetime('now', '+2 days'), 'Almacén Central - Bahía 4', 'Bombeo de lodos en proceso de flotación', 'in_stock', 'normal'),
  ('EQ-201-CX', 'Excavadora Hidráulica', 'Model: Komatsu PC5500', 'equipment', 'SAP-30022010', 'CL-ES02', 'Taller Mina', 'Sector Sur - Zona A', 'standard', 'ok', 'Cobertores hidráulicos instalados.', 'Resguardo de cilindros y drenaje semanal.', 35, 1, 1, 1, datetime('now', '-10 days'), datetime('now', '+7 days'), 'Sector Sur - Zona A', 'Excavación en tajo abierto', 'deployed', 'critical'),
  ('VH-305-CM', 'Camión Minero', 'Model: CAT 797F', 'vehicle', 'SAP-45003005', 'CL-ES02', 'Chancado Primario', 'Ruta Acarreo Sur', 'standard', 'ok', 'Sin hallazgos de preservación.', 'Patio nivelado y arranque quincenal.', 30, 1, 1, 1, datetime('now', '-8 days'), datetime('now', '+6 days'), 'Ruta Acarreo Sur', 'Transporte de mineral a chancado', 'deployed', 'high'),
  ('TL-050-WR', 'Llave de Torque Hidráulica', 'Model: Enerpac HMT', 'tool', 'SAP-76005022', 'CL-ES01', 'Taller Mantención', 'Almacén Central - Estante 12', 'humidity_controlled', 'warning', 'Desecante saturado; renovar en próxima ronda.', 'Estuche sellado con sílica gel activa.', 20, 1, 2, 2, datetime('now', '-13 days'), datetime('now', '+1 days'), 'Almacén Central - Estante 12', 'Mantención de pernos estructurales', 'in_stock', 'normal'),
  ('GN-220-PW', 'Generador Diesel 500kVA', 'Model: Caterpillar C18', 'generator', 'SAP-51002200', 'CL-ES03', 'Campamento', 'Centro Logístico', 'climate_controlled', 'critical', 'Filtro de respiración vencido y condensación detectada.', 'Bodega climatizada y deshumidificación continua.', 15, 0, 1, 1, datetime('now', '-19 days'), datetime('now', '-2 days'), 'Centro Logístico', 'Energía auxiliar para campamento', 'maintenance', 'high'),
  ('SP-445-FL', 'Bomba de Flotación', 'Model: Metso HM300', 'pump', 'SAP-22004450', 'CL-ES04', 'Bodega Planta', 'Planta Concentradora', 'humidity_controlled', 'ok', 'Protección anticorrosiva vigente.', 'Cubierta total y purga de humedad cada 10 días.', 25, 1, 1, 1, datetime('now', '-9 days'), datetime('now', '+8 days'), 'Planta Concentradora', 'Recirculación en circuito de flotación', 'deployed', 'critical'),
  ('EQ-670-DR', 'Perforadora Rotativa', 'Model: Sandvik DR461i', 'equipment', 'SAP-30006700', 'CL-ES01', 'Centro Logístico', 'Sector Norte - Zona C', 'standard', 'ok', 'Verificación de preservación en norma.', 'Lubricación en stand-by y cobertor UV.', 40, 1, 1, 1, datetime('now', '-11 days'), datetime('now', '+10 days'), 'Sector Norte - Zona C', 'Perforación de producción', 'deployed', 'high'),
  ('VH-189-WA', 'Camioneta de Supervisión', 'Model: Toyota Hilux 4x4', 'vehicle', 'SAP-45001890', 'CL-ES02', 'Administración', 'Estacionamiento Planta', 'standard', 'ok', 'Batería en mantenedor.', 'Guardado bajo sombra y arranque semanal.', 28, 1, 1, 1, datetime('now', '-7 days'), datetime('now', '+7 days'), 'Estacionamiento Planta', 'Vehículo de supervisión de faena', 'in_stock', 'low'),
  ('TL-077-CT', 'Kit Corte Oxiacetileno', 'Model: Victor Journeyman', 'tool', 'SAP-76007710', 'CL-ES01', 'Almacén Central', 'Taller Mantención', 'standard', 'ok', 'Mangueras presurizadas verificadas.', 'Gabinete vertical ventilado y tapa sellada.', 30, 1, 1, 1, datetime('now', '-5 days'), datetime('now', '+12 days'), 'Taller Mantención', 'Corte y soldadura en terreno', 'deployed', 'normal');

INSERT INTO reglas_alerta (tipo, umbral, activo_categoria) VALUES
  ('sin_movimiento', 7, NULL),
  ('stock_bajo_minimo', 0, NULL),
  ('sin_ubicacion', 0, NULL);

-- Seed data: Sample scans
INSERT INTO scans (asset_id, operator_name, operator_badge, latitude, longitude, location_name, condition, notes, scanned_at) VALUES
  (1, 'Juan Pérez', 'OP-001', -24.2683, -69.0653, 'Sector Norte - Zona B', 'good', 'Equipo operativo, sin novedades', datetime('now', '-1 hour')),
  (2, 'María González', 'OP-002', -24.2701, -69.0687, 'Ruta Principal de Acarreo', 'good', 'En tránsito hacia depósito', datetime('now', '-3 hours')),
  (3, 'Carlos Muñoz', 'SV-001', -24.2750, -69.0720, 'Subterráneo L3 - Acceso', 'warning', 'Última ubicación conocida antes de perder señal', datetime('now', '-26 hours')),
  (4, 'Andrea Silva', 'SV-002', -24.2695, -69.0645, 'Almacén Central - Bahía 4', 'good', 'Inventario verificado', datetime('now', '-12 hours')),
  (1, 'Andrea Silva', 'SV-002', -24.2683, -69.0653, 'Sector Norte - Zona B', 'good', 'Revisión de turno', datetime('now', '-13 hours')),
  (5, 'Juan Pérez', 'OP-001', -24.2720, -69.0610, 'Sector Sur - Zona A', 'good', 'Operando normalmente', datetime('now', '-2 hours')),
  (6, 'María González', 'OP-002', -24.2715, -69.0625, 'Ruta Acarreo Sur', 'good', 'Carga completa, en ruta', datetime('now', '-4 hours')),
  (9, 'Carlos Muñoz', 'SV-001', -24.2740, -69.0700, 'Planta Concentradora', 'good', 'Funcionamiento normal', datetime('now', '-5 hours')),
  (10, 'Juan Pérez', 'OP-001', -24.2690, -69.0660, 'Sector Norte - Zona C', 'good', 'Perforación en progreso', datetime('now', '-6 hours')),
  (8, 'Andrea Silva', 'SV-002', -24.2705, -69.0680, 'Centro Logístico', 'warning', 'Requiere cambio de filtros', datetime('now', '-8 hours'));
