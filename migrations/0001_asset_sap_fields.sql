ALTER TABLE assets ADD COLUMN sap_material TEXT;
ALTER TABLE assets ADD COLUMN logistics_center TEXT;
ALTER TABLE assets ADD COLUMN origin TEXT;
ALTER TABLE assets ADD COLUMN destination TEXT;

UPDATE assets SET
  sap_material = 'SAP-30011890',
  logistics_center = 'CL-ES01',
  origin = 'Centro Logístico',
  destination = 'Sector Norte - Zona B'
WHERE code = 'EQ-990-HX';

UPDATE assets SET
  sap_material = 'SAP-45002771',
  logistics_center = 'CL-ES02',
  origin = 'Taller Mina',
  destination = 'Depósito Principal'
WHERE code = 'VH-442-TR';

UPDATE assets SET
  sap_material = 'SAP-51004420',
  logistics_center = 'CL-ES03',
  origin = 'Almacén Central',
  destination = 'Subterráneo L3'
WHERE code = 'GN-110-PW';

UPDATE assets SET
  sap_material = 'SAP-22008112',
  logistics_center = 'CL-ES01',
  origin = 'Planta Concentradora',
  destination = 'Almacén Central - Bahía 4'
WHERE code = 'SP-882-PR';

UPDATE assets SET
  sap_material = 'SAP-30022010',
  logistics_center = 'CL-ES02',
  origin = 'Taller Mina',
  destination = 'Sector Sur - Zona A'
WHERE code = 'EQ-201-CX';

UPDATE assets SET
  sap_material = 'SAP-45003005',
  logistics_center = 'CL-ES02',
  origin = 'Chancado Primario',
  destination = 'Ruta Acarreo Sur'
WHERE code = 'VH-305-CM';

UPDATE assets SET
  sap_material = 'SAP-76005022',
  logistics_center = 'CL-ES01',
  origin = 'Taller Mantención',
  destination = 'Almacén Central - Estante 12'
WHERE code = 'TL-050-WR';

UPDATE assets SET
  sap_material = 'SAP-51002200',
  logistics_center = 'CL-ES03',
  origin = 'Campamento',
  destination = 'Centro Logístico'
WHERE code = 'GN-220-PW';

UPDATE assets SET
  sap_material = 'SAP-22004450',
  logistics_center = 'CL-ES04',
  origin = 'Bodega Planta',
  destination = 'Planta Concentradora'
WHERE code = 'SP-445-FL';

UPDATE assets SET
  sap_material = 'SAP-30006700',
  logistics_center = 'CL-ES01',
  origin = 'Centro Logístico',
  destination = 'Sector Norte - Zona C'
WHERE code = 'EQ-670-DR';

UPDATE assets SET
  sap_material = 'SAP-45001890',
  logistics_center = 'CL-ES02',
  origin = 'Administración',
  destination = 'Estacionamiento Planta'
WHERE code = 'VH-189-WA';

UPDATE assets SET
  sap_material = 'SAP-76007710',
  logistics_center = 'CL-ES01',
  origin = 'Almacén Central',
  destination = 'Taller Mantención'
WHERE code = 'TL-077-CT';
