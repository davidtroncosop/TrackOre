import { forbidden, getRequestUser, scopedAssetWhere } from '../../_auth';

// GET    /api/assets/[id] — Get single asset with scan history
// PUT    /api/assets/[id] — Update asset
// DELETE /api/assets/[id] — Delete asset
export const onRequestGet: PagesFunction<Env> = async ({ params, request, env }) => {
  const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' };
  const id = params.id as string;
  const user = getRequestUser(request);

  try {
    // Check if it's a code lookup (for QR scan)
    let asset: { id: number } | null;
    const scope = scopedAssetWhere(user, 'assets');
    if (isNaN(Number(id))) {
      asset = await env.DB.prepare(`SELECT * FROM assets WHERE code = ?${scope.clause}`).bind(id, ...scope.params).first<{ id: number }>();
    } else {
      asset = await env.DB.prepare(`SELECT * FROM assets WHERE id = ?${scope.clause}`).bind(id, ...scope.params).first<{ id: number }>();
    }

    if (!asset) {
      return new Response(JSON.stringify({ error: 'Asset not found' }), { status: 404, headers });
    }

    const scans = await env.DB.prepare(`
      SELECT * FROM scans WHERE asset_id = ? ORDER BY scanned_at DESC LIMIT 50
    `).bind(asset.id).all();

    return new Response(JSON.stringify({
      asset,
      scans: scans.results || [],
    }), { headers });
  } catch (error: unknown) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Internal server error' }), { status: 500, headers });
  }
};

export const onRequestPut: PagesFunction<Env> = async ({ params, request, env }) => {
  const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' };
  const id = params.id as string;
  const user = getRequestUser(request);

  if (user.role !== 'admin') return forbidden(headers);

  try {
    const body = await request.json() as Record<string, unknown>;
    const fields: string[] = [];
    const values: unknown[] = [];

    for (const key of ['name', 'description', 'type', 'area', 'function_desc', 'status', 'criticality']) {
      if (body[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(body[key]);
      }
    }

    if (fields.length === 0) {
      return new Response(JSON.stringify({ error: 'No fields to update' }), { status: 400, headers });
    }

    fields.push("updated_at = datetime('now')");
    values.push(id);

    await env.DB.prepare(`UPDATE assets SET ${fields.join(', ')} WHERE id = ?`).bind(...values).run();

    return new Response(JSON.stringify({ success: true }), { headers });
  } catch (error: unknown) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Internal server error' }), { status: 500, headers });
  }
};

export const onRequestDelete: PagesFunction<Env> = async ({ params, request, env }) => {
  const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' };
  const id = params.id as string;
  const user = getRequestUser(request);

  if (user.role !== 'admin') return forbidden(headers);

  try {
    await env.DB.prepare('DELETE FROM scans WHERE asset_id = ?').bind(id).run();
    await env.DB.prepare('DELETE FROM assets WHERE id = ?').bind(id).run();
    return new Response(JSON.stringify({ success: true }), { headers });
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
