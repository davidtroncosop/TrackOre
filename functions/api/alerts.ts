import { getRequestUser, scopedAssetWhere } from '../_auth';

interface AlertRule {
  tipo: string;
  umbral: number;
}

interface AlertCandidate {
  tipo: string;
  activo_id: number;
  mensaje: string;
  severidad: 'info' | 'warning' | 'critical';
}

async function ensureAlertTables(env: Env) {
  await env.DB.prepare(`
    CREATE TABLE IF NOT EXISTS reglas_alerta (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tipo TEXT NOT NULL,
      umbral INTEGER NOT NULL,
      activo_categoria TEXT,
      enabled INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `).run();

  await env.DB.prepare(`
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
    )
  `).run();

  for (const [tipo, umbral] of [['sin_movimiento', 7], ['stock_bajo_minimo', 0], ['sin_ubicacion', 0]] as const) {
    await env.DB.prepare(`
      INSERT INTO reglas_alerta (tipo, umbral)
      SELECT ?, ?
      WHERE NOT EXISTS (SELECT 1 FROM reglas_alerta WHERE tipo = ?)
    `).bind(tipo, umbral, tipo).run();
  }
}

async function ruleMap(env: Env) {
  const rows = await env.DB.prepare('SELECT tipo, umbral FROM reglas_alerta WHERE enabled = 1').all<AlertRule>();
  const rules = new Map<string, number>();
  for (const row of rows.results || []) rules.set(row.tipo, row.umbral);
  return rules;
}

async function upsertAlert(env: Env, alert: AlertCandidate) {
  const existing = await env.DB.prepare(`
    SELECT id FROM alertas WHERE tipo = ? AND activo_id = ? AND resuelta = 0 LIMIT 1
  `).bind(alert.tipo, alert.activo_id).first<{ id: number }>();

  if (existing) {
    await env.DB.prepare(`
      UPDATE alertas SET mensaje = ?, severidad = ?, timestamp = datetime('now') WHERE id = ?
    `).bind(alert.mensaje, alert.severidad, existing.id).run();
    return;
  }

  await env.DB.prepare(`
    INSERT INTO alertas (tipo, activo_id, mensaje, severidad)
    VALUES (?, ?, ?, ?)
  `).bind(alert.tipo, alert.activo_id, alert.mensaje, alert.severidad).run();
}

async function evaluateAlerts(env: Env) {
  await ensureAlertTables(env);
  const rules = await ruleMap(env);
  const staleDays = rules.get('sin_movimiento') || 7;

  const staleAssets = await env.DB.prepare(`
    SELECT a.id, a.code, a.name, a.area, MAX(s.scanned_at) as last_scanned
    FROM assets a
    JOIN scans s ON s.asset_id = a.id
    GROUP BY a.id
    HAVING datetime(last_scanned) < datetime('now', ?)
  `).bind(`-${staleDays} days`).all<{ id: number; code: string; name: string; area: string; last_scanned: string }>();

  for (const asset of staleAssets.results || []) {
    await upsertAlert(env, {
      tipo: 'sin_movimiento',
      activo_id: asset.id,
      severidad: 'warning',
      mensaje: `${asset.code} figura en sistema, pero no ha sido escaneado en ${asset.area} hace mas de ${staleDays} dias.`,
    });
  }

  const lowStock = await env.DB.prepare(`
    SELECT id, code, name, area, quantity_on_hand, min_operational_stock
    FROM assets
    WHERE quantity_on_hand < min_operational_stock
  `).all<{ id: number; code: string; name: string; area: string; quantity_on_hand: number; min_operational_stock: number }>();

  for (const asset of lowStock.results || []) {
    await upsertAlert(env, {
      tipo: 'stock_bajo_minimo',
      activo_id: asset.id,
      severidad: 'critical',
      mensaje: `Stock critico para ${asset.code}: ${asset.quantity_on_hand} disponible vs minimo operacional ${asset.min_operational_stock}.`,
    });
  }

  const unknownLocation = await env.DB.prepare(`
    SELECT a.id, a.code, a.name, a.area
    FROM assets a
    LEFT JOIN scans s ON s.asset_id = a.id
    WHERE s.id IS NULL
  `).all<{ id: number; code: string; name: string; area: string }>();

  for (const asset of unknownLocation.results || []) {
    await upsertAlert(env, {
      tipo: 'sin_ubicacion',
      activo_id: asset.id,
      severidad: 'info',
      mensaje: `${asset.code} existe en inventario, pero nunca ha sido escaneado en terreno.`,
    });
  }
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' };
  const user = getRequestUser(request);
  const scope = scopedAssetWhere(user, 'a');

  try {
    await evaluateAlerts(env);
    const result = await env.DB.prepare(`
      SELECT alertas.*, a.code as asset_code, a.name as asset_name, a.area as asset_area
      FROM alertas
      LEFT JOIN assets a ON alertas.activo_id = a.id
      WHERE alertas.resuelta = 0${scope.clause}
      ORDER BY
        CASE alertas.severidad WHEN 'critical' THEN 0 WHEN 'warning' THEN 1 ELSE 2 END,
        alertas.timestamp DESC
      LIMIT 50
    `).bind(...scope.params).all();

    return new Response(JSON.stringify({ alerts: result.results || [] }), { headers });
  } catch (error: unknown) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Internal server error' }), { status: 500, headers });
  }
};

export const onRequestPost: PagesFunction<Env> = async ({ env }) => {
  const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' };

  try {
    await evaluateAlerts(env);
    return new Response(JSON.stringify({ success: true }), { headers });
  } catch (error: unknown) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Internal server error' }), { status: 500, headers });
  }
};

export const onRequestPut: PagesFunction<Env> = async ({ request, env }) => {
  const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' };
  const user = getRequestUser(request);
  const scope = scopedAssetWhere(user, 'a');

  if (user.role === 'operator') {
    return new Response(JSON.stringify({ error: 'Solo supervisores y administradores pueden resolver alertas' }), { status: 403, headers });
  }

  try {
    const body = await request.json() as { id?: number };
    if (!body.id) {
      return new Response(JSON.stringify({ error: 'Missing alert id' }), { status: 400, headers });
    }

    const alert = await env.DB.prepare(`
      SELECT alertas.id
      FROM alertas
      LEFT JOIN assets a ON alertas.activo_id = a.id
      WHERE alertas.id = ?${scope.clause}
      LIMIT 1
    `).bind(body.id, ...scope.params).first<{ id: number }>();

    if (!alert) {
      return new Response(JSON.stringify({ error: 'Alert not found in user scope' }), { status: 404, headers });
    }

    await env.DB.prepare(`
      UPDATE alertas SET resuelta = 1, resolved_at = datetime('now') WHERE id = ?
    `).bind(body.id).run();

    return new Response(JSON.stringify({ success: true }), { headers });
  } catch (error: unknown) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Internal server error' }), { status: 500, headers });
  }
};

export const onRequestOptions: PagesFunction = async () => {
  return new Response(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-User-Role, X-User-Area, X-User-Logistics-Center, X-User-Name',
    },
  });
};
