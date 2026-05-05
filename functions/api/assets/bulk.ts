import { forbidden, getRequestUser } from '../../_auth';

interface BulkAssetInput {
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

function sanitizeCode(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toUpperCase();
}

function generatedCode(row: BulkAssetInput, index: number) {
  const base = sanitizeCode(row.sap_material || row.name || `ASSET-${index + 1}`);
  return `SAP-${base}-${String(index + 1).padStart(3, '0')}`;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' };
  const user = getRequestUser(request);

  if (user.role !== 'admin') return forbidden(headers);

  try {
    const body = await request.json() as { assets?: BulkAssetInput[] };
    const rows = body.assets || [];

    if (rows.length === 0) {
      return new Response(JSON.stringify({ error: 'No assets received' }), { status: 400, headers });
    }

    const created: { id: number | bigint | undefined; code: string; qr_path: string }[] = [];
    const skipped: { code: string; reason: string }[] = [];

    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index];
      const code = row.code?.trim() || generatedCode(row, index);
      const name = row.name?.trim() || row.sap_material?.trim() || code;
      const area = row.area?.trim() || row.warehouse?.trim() || row.destination?.trim() || row.origin?.trim();

      if (!name || !area) {
        skipped.push({ code, reason: 'Missing name/material or area/warehouse/destination' });
        continue;
      }

      try {
        const result = await env.DB.prepare(`
          INSERT INTO assets (
            code, name, description, type, sap_material, logistics_center, origin, destination,
            area, function_desc, status, criticality
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          code,
          name,
          row.description || row.movement_class || null,
          row.type || 'equipment',
          row.sap_material || null,
          row.logistics_center || null,
          row.origin || null,
          row.destination || null,
          area,
          row.function_desc || row.movement_class || null,
          'in_stock',
          row.criticality || 'normal'
        ).run();

        created.push({ id: result.meta.last_row_id, code, qr_path: `/scan/${encodeURIComponent(code)}` });
      } catch (error: unknown) {
        skipped.push({ code, reason: error instanceof Error ? error.message : 'Insert failed' });
      }
    }

    return new Response(JSON.stringify({ created, skipped, total: rows.length }), { status: 201, headers });
  } catch (error: unknown) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Internal server error' }), { status: 500, headers });
  }
};

export const onRequestOptions: PagesFunction = async () => {
  return new Response(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-User-Role, X-User-Area, X-User-Logistics-Center, X-User-Name',
    },
  });
};
