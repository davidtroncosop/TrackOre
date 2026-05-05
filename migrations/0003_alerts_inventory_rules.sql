ALTER TABLE assets ADD COLUMN quantity_on_hand INTEGER NOT NULL DEFAULT 1;
ALTER TABLE assets ADD COLUMN system_quantity INTEGER NOT NULL DEFAULT 1;
ALTER TABLE assets ADD COLUMN min_operational_stock INTEGER NOT NULL DEFAULT 1;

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

INSERT INTO reglas_alerta (tipo, umbral, activo_categoria)
SELECT 'sin_movimiento', 7, NULL
WHERE NOT EXISTS (SELECT 1 FROM reglas_alerta WHERE tipo = 'sin_movimiento');

INSERT INTO reglas_alerta (tipo, umbral, activo_categoria)
SELECT 'stock_bajo_minimo', 0, NULL
WHERE NOT EXISTS (SELECT 1 FROM reglas_alerta WHERE tipo = 'stock_bajo_minimo');

INSERT INTO reglas_alerta (tipo, umbral, activo_categoria)
SELECT 'sin_ubicacion', 0, NULL
WHERE NOT EXISTS (SELECT 1 FROM reglas_alerta WHERE tipo = 'sin_ubicacion');

UPDATE assets SET quantity_on_hand = 0, system_quantity = 1, min_operational_stock = 1 WHERE code IN ('GN-110-PW', 'GN-220-PW');
UPDATE assets SET quantity_on_hand = 1, system_quantity = 2, min_operational_stock = 2 WHERE code = 'TL-050-WR';
UPDATE assets SET quantity_on_hand = 2, system_quantity = 3, min_operational_stock = 2 WHERE code = 'SP-882-PR';
