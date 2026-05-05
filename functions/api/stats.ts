import { getRequestUser, scopedAssetWhere } from '../_auth';

// GET /api/stats — Dashboard statistics
export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' };
  const user = getRequestUser(request);
  const scope = scopedAssetWhere(user, 'a');
  const scopeWhere = `WHERE 1=1${scope.clause}`;
  const scanScopeJoin = `JOIN assets a ON s.asset_id = a.id ${scopeWhere}`;

  try {
    const [totalAssets, statusCounts, criticalMissing, recentScans, scansByArea, todayScans] = await Promise.all([
      env.DB.prepare(`SELECT COUNT(*) as count FROM assets a ${scopeWhere}`).bind(...scope.params).first<{ count: number }>(),
      env.DB.prepare(`
        SELECT status, COUNT(*) as count FROM assets a ${scopeWhere} GROUP BY status
      `).bind(...scope.params).all(),
      env.DB.prepare(`
        SELECT COUNT(*) as count FROM assets a
        ${scopeWhere}
        AND criticality IN ('high', 'critical') 
        AND id NOT IN (
          SELECT DISTINCT asset_id FROM scans 
          WHERE scanned_at > datetime('now', '-12 hours')
        )
      `).bind(...scope.params).first<{ count: number }>(),
      env.DB.prepare(`
        SELECT s.*, a.code as asset_code, a.name as asset_name 
        FROM scans s ${scanScopeJoin}
        ORDER BY s.scanned_at DESC LIMIT 10
      `).bind(...scope.params).all(),
      env.DB.prepare(`
        SELECT a.area, COUNT(DISTINCT a.id) as count 
        FROM assets a ${scopeWhere} GROUP BY a.area
      `).bind(...scope.params).all(),
      env.DB.prepare(`
        SELECT COUNT(*) as count FROM scans s ${scanScopeJoin}
        AND s.scanned_at > datetime('now', '-24 hours')
      `).bind(...scope.params).first<{ count: number }>(),
    ]);

    const maintenanceCount = (statusCounts.results as { status: string; count: number }[] | undefined)?.find(
      (s) => s.status === 'maintenance'
    );

    return new Response(JSON.stringify({
      totalAssets: totalAssets?.count || 0,
      todayScans: todayScans?.count || 0,
      criticalMissing: criticalMissing?.count || 0,
      maintenanceRequired: maintenanceCount?.count || 0,
      statusBreakdown: statusCounts.results || [],
      recentScans: recentScans.results || [],
      assetsByArea: scansByArea.results || [],
    }), { headers });
  } catch (error: unknown) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Internal server error' }), { status: 500, headers });
  }
};
