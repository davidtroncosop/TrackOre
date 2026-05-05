ALTER TABLE assets ADD COLUMN preservation_mode TEXT NOT NULL DEFAULT 'standard';
ALTER TABLE assets ADD COLUMN preservation_status TEXT NOT NULL DEFAULT 'ok';
ALTER TABLE assets ADD COLUMN preservation_notes TEXT;
ALTER TABLE assets ADD COLUMN storage_requirements TEXT;
ALTER TABLE assets ADD COLUMN storage_max_days INTEGER NOT NULL DEFAULT 90;
ALTER TABLE assets ADD COLUMN last_preservation_check_at TEXT;
ALTER TABLE assets ADD COLUMN next_preservation_check_at TEXT;

UPDATE assets SET
  preservation_mode = 'climate_controlled',
  preservation_status = 'ok',
  preservation_notes = 'Sellos y lubricacion verificados.',
  storage_requirements = 'Mantener cubierto y bajo 28C.',
  storage_max_days = 45,
  last_preservation_check_at = datetime('now', '-6 days'),
  next_preservation_check_at = datetime('now', '+9 days')
WHERE code = 'EQ-990-HX';

UPDATE assets SET
  preservation_mode = 'standard',
  preservation_status = 'ok',
  preservation_notes = 'Preservacion operacional al dia.',
  storage_requirements = 'Patio techado y ruedas calzadas.',
  storage_max_days = 30,
  last_preservation_check_at = datetime('now', '-4 days'),
  next_preservation_check_at = datetime('now', '+5 days')
WHERE code = 'VH-442-TR';

UPDATE assets SET
  preservation_mode = 'humidity_controlled',
  preservation_status = 'critical',
  preservation_notes = 'Equipo sin control de humedad desde la ultima inspeccion.',
  storage_requirements = 'Humedad relativa menor a 60% y encapsulado.',
  storage_max_days = 14,
  last_preservation_check_at = datetime('now', '-18 days'),
  next_preservation_check_at = datetime('now', '-4 days')
WHERE code = 'GN-110-PW';

UPDATE assets SET
  preservation_mode = 'humidity_controlled',
  preservation_status = 'warning',
  preservation_notes = 'Aplicar rotacion de eje y renovar inhibidor anticorrosivo.',
  storage_requirements = 'Bodega seca y rotacion mecanica semanal.',
  storage_max_days = 21,
  last_preservation_check_at = datetime('now', '-16 days'),
  next_preservation_check_at = datetime('now', '+2 days')
WHERE code = 'SP-882-PR';

UPDATE assets SET
  preservation_mode = 'standard',
  preservation_status = 'ok',
  preservation_notes = 'Cobertores hidraulicos instalados.',
  storage_requirements = 'Resguardo de cilindros y drenaje semanal.',
  storage_max_days = 35,
  last_preservation_check_at = datetime('now', '-10 days'),
  next_preservation_check_at = datetime('now', '+7 days')
WHERE code = 'EQ-201-CX';

UPDATE assets SET
  preservation_mode = 'standard',
  preservation_status = 'ok',
  preservation_notes = 'Sin hallazgos de preservacion.',
  storage_requirements = 'Patio nivelado y arranque quincenal.',
  storage_max_days = 30,
  last_preservation_check_at = datetime('now', '-8 days'),
  next_preservation_check_at = datetime('now', '+6 days')
WHERE code = 'VH-305-CM';

UPDATE assets SET
  preservation_mode = 'humidity_controlled',
  preservation_status = 'warning',
  preservation_notes = 'Desecante saturado; renovar en proxima ronda.',
  storage_requirements = 'Estuche sellado con silica gel activa.',
  storage_max_days = 20,
  last_preservation_check_at = datetime('now', '-13 days'),
  next_preservation_check_at = datetime('now', '+1 days')
WHERE code = 'TL-050-WR';

UPDATE assets SET
  preservation_mode = 'climate_controlled',
  preservation_status = 'critical',
  preservation_notes = 'Filtro de respiracion vencido y condensacion detectada.',
  storage_requirements = 'Bodega climatizada y deshumidificacion continua.',
  storage_max_days = 15,
  last_preservation_check_at = datetime('now', '-19 days'),
  next_preservation_check_at = datetime('now', '-2 days')
WHERE code = 'GN-220-PW';

UPDATE assets SET
  preservation_mode = 'humidity_controlled',
  preservation_status = 'ok',
  preservation_notes = 'Proteccion anticorrosiva vigente.',
  storage_requirements = 'Cubierta total y purga de humedad cada 10 dias.',
  storage_max_days = 25,
  last_preservation_check_at = datetime('now', '-9 days'),
  next_preservation_check_at = datetime('now', '+8 days')
WHERE code = 'SP-445-FL';

UPDATE assets SET
  preservation_mode = 'standard',
  preservation_status = 'ok',
  preservation_notes = 'Verificacion de preservacion en norma.',
  storage_requirements = 'Lubricacion en stand-by y cobertor UV.',
  storage_max_days = 40,
  last_preservation_check_at = datetime('now', '-11 days'),
  next_preservation_check_at = datetime('now', '+10 days')
WHERE code = 'EQ-670-DR';

UPDATE assets SET
  preservation_mode = 'standard',
  preservation_status = 'ok',
  preservation_notes = 'Bateria en mantenedor.',
  storage_requirements = 'Guardado bajo sombra y arranque semanal.',
  storage_max_days = 28,
  last_preservation_check_at = datetime('now', '-7 days'),
  next_preservation_check_at = datetime('now', '+7 days')
WHERE code = 'VH-189-WA';

UPDATE assets SET
  preservation_mode = 'standard',
  preservation_status = 'ok',
  preservation_notes = 'Mangueras presurizadas verificadas.',
  storage_requirements = 'Gabinete vertical ventilado y tapa sellada.',
  storage_max_days = 30,
  last_preservation_check_at = datetime('now', '-5 days'),
  next_preservation_check_at = datetime('now', '+12 days')
WHERE code = 'TL-077-CT';
