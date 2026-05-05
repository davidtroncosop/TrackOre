import { forbidden, getRequestUser, scopedAssetWhere } from '../_auth';

// POST /api/scans — Register a new scan (when operator scans QR)
// GET  /api/scans — List scan history (traceability)
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' };
  const user = getRequestUser(request);

  try {
    const body = await request.json() as {
      asset_code?: string;
      operator_name?: string;
      operator_badge?: string;
      latitude?: number;
      longitude?: number;
      location_name?: string;
      condition?: string;
      notes?: string;
    };
    const { asset_code, operator_name, operator_badge, latitude, longitude, location_name, condition, notes } = body;

    if (!asset_code || !operator_name) {
      return new Response(JSON.stringify({ error: 'Missing required fields: asset_code, operator_name' }), { status: 400, headers });
    }

    // Find asset by code inside the caller's allowed scope
    const scope = scopedAssetWhere(user, 'assets');
    const asset = await env.DB.prepare(`SELECT id, name, code FROM assets WHERE code = ?${scope.clause}`).bind(asset_code, ...scope.params).first<{ id: number; name: string; code: string }>();

    if (!asset) {
      return new Response(JSON.stringify({ error: `Asset with code "${asset_code}" not found` }), { status: 404, headers });
    }

    // Register scan
    const result = await env.DB.prepare(`
      INSERT INTO scans (asset_id, operator_name, operator_badge, latitude, longitude, location_name, condition, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      asset.id,
      operator_name,
      operator_badge || null,
      latitude || null,
      longitude || null,
      location_name || null,
      condition || 'good',
      notes || null
    ).run();

    // Update asset's updated_at
    await env.DB.prepare("UPDATE assets SET updated_at = datetime('now') WHERE id = ?").bind(asset.id).run();

    return new Response(JSON.stringify({
      success: true,
      scan_id: result.meta.last_row_id,
      asset: { id: asset.id, name: asset.name, code: asset.code },
    }), { status: 201, headers });
  } catch (error: unknown) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Internal server error' }), { status: 500, headers });
  }
};

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' };
  const url = new URL(request.url);
  const asset_id = url.searchParams.get('asset_id');
  const mine = url.searchParams.get('mine') === 'true';
  const page = parseInt(url.searchParams.get('page') || '1');
  const limit = parseInt(url.searchParams.get('limit') || '50');
  const offset = (page - 1) * limit;
  const user = getRequestUser(request);

  if (user.role === 'operator' && !mine) return forbidden(headers);

  try {
    let where = 'WHERE 1=1';
    const params: (string | number)[] = [];

    if (asset_id) { where += ' AND s.asset_id = ?'; params.push(asset_id); }
    if (mine) { where += ' AND s.operator_name = ?'; params.push(user.name); }
    const scope = scopedAssetWhere(user, 'a');
    where += scope.clause;
    params.push(...scope.params);

    const query = `
      SELECT s.*, a.code as asset_code, a.name as asset_name, a.type as asset_type, a.area as asset_area
      FROM scans s
      JOIN assets a ON s.asset_id = a.id
      ${where}
      ORDER BY s.scanned_at DESC
      LIMIT ? OFFSET ?
    `;
    const result = await env.DB.prepare(query).bind(...params, limit, offset).all();

    const countQuery = `SELECT COUNT(*) as total FROM scans s JOIN assets a ON s.asset_id = a.id ${where}`;
    const countResult = await env.DB.prepare(countQuery).bind(...params).first<{ total: number }>();

    return new Response(JSON.stringify({
      scans: result.results || [],
      total: countResult?.total || 0,
      page,
      limit,
    }), { headers });
  } catch (error: unknown) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Internal server error' }), { status: 500, headers });
  }
};

export const onRequestOptions: PagesFunction = async () => {
  return new Response(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-User-Role, X-User-Area, X-User-Logistics-Center, X-User-Name',
    },
  });
};
