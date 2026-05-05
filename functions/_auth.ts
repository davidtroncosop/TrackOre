export type UserRole = 'operator' | 'supervisor' | 'admin';

export interface RequestUser {
  role: UserRole;
  area: string;
  logistics_center: string;
  name: string;
}

export function getRequestUser(request: Request): RequestUser {
  const role = request.headers.get('X-User-Role') as UserRole | null;
  return {
    role: role === 'operator' || role === 'supervisor' || role === 'admin' ? role : 'operator',
    area: request.headers.get('X-User-Area') || '',
    logistics_center: request.headers.get('X-User-Logistics-Center') || '',
    name: request.headers.get('X-User-Name') || 'Operador checkpoint',
  };
}

export function forbidden(headers: HeadersInit) {
  return new Response(JSON.stringify({ error: 'Forbidden by role policy' }), { status: 403, headers });
}

export function scopedAssetWhere(user: RequestUser, alias = 'a') {
  if (user.role === 'admin') return { clause: '', params: [] as string[] };
  const clauses: string[] = [];
  const params: string[] = [];

  if (user.logistics_center) {
    clauses.push(`${alias}.logistics_center = ?`);
    params.push(user.logistics_center);
  }

  if (user.role === 'operator' && user.area) {
    clauses.push(`(${alias}.area LIKE ? OR ${alias}.origin LIKE ? OR ${alias}.destination LIKE ?)`);
    params.push(`%${user.area}%`, `%${user.area}%`, `%${user.area}%`);
  }

  return {
    clause: clauses.length > 0 ? ` AND ${clauses.join(' AND ')}` : ' AND 1=0',
    params,
  };
}
