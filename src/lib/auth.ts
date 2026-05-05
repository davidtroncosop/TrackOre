export type UserRole = 'operator' | 'supervisor' | 'admin';

export interface UserContext {
  role: UserRole;
  area: string;
  logistics_center: string;
  name: string;
}

export const defaultUserContext: UserContext = {
  role: 'admin',
  area: 'Cobertura completa',
  logistics_center: 'CL-TRK01',
  name: 'Administrador TrackOre',
};

export function getUserContext(): UserContext {
  try {
    const raw = window.localStorage.getItem('qr-checkpoint-user');
    return raw ? { ...defaultUserContext, ...JSON.parse(raw) } : defaultUserContext;
  } catch {
    return defaultUserContext;
  }
}

export function saveUserContext(context: UserContext) {
  window.localStorage.setItem('qr-checkpoint-user', JSON.stringify(context));
  window.localStorage.setItem('qr-checkpoint-authenticated', 'true');
  window.dispatchEvent(new Event('qr-checkpoint-user-change'));
}

export function isAuthenticated() {
  return window.localStorage.getItem('qr-checkpoint-authenticated') === 'true';
}

export function logout() {
  window.localStorage.removeItem('qr-checkpoint-authenticated');
  window.dispatchEvent(new Event('qr-checkpoint-user-change'));
}

export function userHeaders(): HeadersInit {
  const user = getUserContext();
  return {
    'X-User-Role': user.role,
    'X-User-Area': user.area,
    'X-User-Logistics-Center': user.logistics_center,
    'X-User-Name': user.name,
  };
}
