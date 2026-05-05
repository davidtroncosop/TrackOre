import type { UserContext, UserRole } from './auth';

export interface ManagedUser extends UserContext {
  id: string;
  supervisor_id?: string;
  active: boolean;
}

const USERS_KEY = 'trackore-managed-users';

export const defaultUsers: ManagedUser[] = [
  {
    id: 'admin-01',
    role: 'admin',
    name: 'Administrador TrackOre',
    logistics_center: 'Todos',
    area: 'Cobertura completa',
    active: true,
  },
  {
    id: 'sup-01',
    role: 'supervisor',
    name: 'Supervisor Bodega Central',
    logistics_center: 'CL-TRK01',
    area: 'Bodega 3',
    active: true,
  },
  {
    id: 'op-01',
    role: 'operator',
    name: 'Operador Terreno',
    logistics_center: 'CL-TRK01',
    area: 'Bodega 3',
    supervisor_id: 'sup-01',
    active: true,
  },
  {
    id: 'op-02',
    role: 'operator',
    name: 'Operador Planta',
    logistics_center: 'CL-TRK01',
    area: 'Planta Concentradora',
    supervisor_id: 'sup-01',
    active: true,
  },
  {
    id: 'op-03',
    role: 'operator',
    name: 'Operador Chancado',
    logistics_center: 'CL-TRK02',
    area: 'Área Chancado',
    supervisor_id: 'sup-01',
    active: true,
  },
];

export function getManagedUsers(): ManagedUser[] {
  try {
    const raw = window.localStorage.getItem(USERS_KEY);
    return raw ? JSON.parse(raw) as ManagedUser[] : defaultUsers;
  } catch {
    return defaultUsers;
  }
}

export function saveManagedUsers(users: ManagedUser[]) {
  window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function usersByRole(role: UserRole) {
  return getManagedUsers().filter((user) => user.role === role && user.active);
}

export function managedUserToContext(user: ManagedUser): UserContext {
  return {
    role: user.role,
    area: user.area,
    logistics_center: user.logistics_center,
    name: user.name,
  };
}
