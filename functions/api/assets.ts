import { forbidden, getRequestUser, scopedAssetWhere } from '../_auth';

// GET  /api/assets — List all assets (with optional filters)
// POST /api/assets — Create a new asset
export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' };
  const url = new URL(request.url);
  const area = url.searchParams.get('area');
  const status = url.searchParams.get('status');
  const search = url.searchParams.get('search');
  const page = parseInt(url.searchParams.get('page') || '1');
  const limit = parseInt(url.searchParams.get('limit') || '20');
  const offset = (page - 1) * limit;
  const user = getRequestUser(request);

  try {
    let where = 'WHERE 1=1';
    const params: (string | number)[] = [];

    if (area) { where += ' AND a.area LIKE ?'; params.push(`%${area}%`); }
    if (status) { where += ' AND a.status = ?'; params.push(status); }
    if (search) { where += ' AND (a.code LIKE ? OR a.name LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
    const scope = scopedAssetWhere(user, 'a');
    where += scope.clause;
    params.push(...scope.params);

    const countQuery = `SELECT COUNT(*) as total FROM assets a ${where}`;
    const countResult = await env.DB.prepare(countQuery).bind(...params).first<{ total: number }>();

    const query = `
      SELECT a.*, 
        (SELECT s.scanned_at FROM scans s WHERE s.asset_id = a.id ORDER BY s.scanned_at DESC LIMIT 1) as last_scanned,
        (SELECT s.operator_name FROM scans s WHERE s.asset_id = a.id ORDER BY s.scanned_at DESC LIMIT 1) as last_operator,
        (SELECT s.location_name FROM scans s WHERE s.asset_id = a.id ORDER BY s.scanned_at DESC LIMIT 1) as last_location,
        (SELECT s.condition FROM scans s WHERE s.asset_id = a.id ORDER BY s.scanned_at DESC LIMIT 1) as last_condition
      FROM assets a ${where}
      ORDER BY a.criticality DESC, a.updated_at DESC
      LIMIT ? OFFSET ?
    `;
    const result = await env.DB.prepare(query).bind(...params, limit, offset).all();

    return new Response(JSON.stringify({
      assets: result.results || [],
      total: countResult?.total || 0,
      page,
      limit,
      totalPages: Math.ceil((countResult?.total || 0) / limit),
    }), { headers });
  } catch (error: unknown) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Internal server error' }), { status: 500, headers });
  }
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' };
  const user = getRequestUser(request);

  if (user.role !== 'admin') return forbidden(headers);
  
  try {
    const body = await request.json() as {
      code?: string;
      name?: string;
      description?: string;
      type?: string;
      sap_material?: string;
      logistics_center?: string;
      origin?: string;
      destination?: string;
      area?: string;
      function_desc?: string;
      status?: string;
      criticality?: string;
    };
    const {
      code,
      name,
      description,
      type,
      sap_material,
      logistics_center,
      origin,
      destination,
      area,
      function_desc,
      status,
      criticality,
    } = body;

    if (!code || !name || !type || !area) {
      return new Response(JSON.stringify({ error: 'Missing required fields: code, name, type, area' }), { status: 400, headers });
    }

    const result = await env.DB.prepare(`
      INSERT INTO assets (code, name, description, type, sap_material, logistics_center, origin, destination, area, function_desc, status, criticality)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      code,
      name,
      description || null,
      type,
      sap_material || null,
      logistics_center || null,
      origin || null,
      destination || null,
      area,
      function_desc || null,
      status || 'in_stock',
      criticality || 'normal'
    ).run();

    return new Response(JSON.stringify({ success: true, id: result.meta.last_row_id }), { status: 201, headers });
  } catch (error: unknown) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Internal server error' }), { status: 500, headers });
  }
};

export const onRequestOptions: PagesFunction = async () => {
  return new Response(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-User-Role, X-User-Area, X-User-Logistics-Center, X-User-Name',
    },
  });
};
