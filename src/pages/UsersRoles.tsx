import { useMemo, useState } from 'react';
import { Save, UserCog, UsersRound } from 'lucide-react';
import { getManagedUsers, saveManagedUsers, type ManagedUser } from '../lib/users';
import { getUserContext } from '../lib/auth';

const roleLabel = {
  admin: 'Administrador',
  supervisor: 'Supervisor',
  operator: 'Operador',
};

export default function UsersRoles() {
  const currentUser = getUserContext();
  const [users, setUsers] = useState<ManagedUser[]>(() => getManagedUsers());
  const supervisors = useMemo(() => users.filter((user) => user.role === 'supervisor'), [users]);
  const visibleUsers = currentUser.role === 'admin'
    ? users
    : users.filter((user) => user.logistics_center === currentUser.logistics_center || user.role === 'admin');

  const updateUser = (id: string, patch: Partial<ManagedUser>) => {
    setUsers((current) => current.map((user) => user.id === id ? { ...user, ...patch } : user));
  };

  const save = () => {
    saveManagedUsers(users);
    window.dispatchEvent(new Event('trackore-users-change'));
  };

  return (
    <>
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h2>Usuarios y Roles</h2>
            <p>Administra qué operadores pertenecen a cada centro logístico, área y supervisor.</p>
          </div>
          <button className="btn btn-primary" onClick={save}>
            <Save size={16} strokeWidth={2.2} /> Guardar asignaciones
          </button>
        </div>
      </div>

      <div className="role-brief">
        <div>
          <span>Administradores</span>
          <strong>{users.filter((user) => user.role === 'admin').length}</strong>
        </div>
        <div>
          <span>Supervisores</span>
          <strong>{supervisors.length}</strong>
        </div>
        <div>
          <span>Operadores</span>
          <strong>{users.filter((user) => user.role === 'operator').length}</strong>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '22px' }}>
        <h3 className="section-title"><UserCog size={17} strokeWidth={2.2} /> Modelo operativo</h3>
        <div className="operator-flow">
          <div><strong>Administrador</strong><span>Gestiona activos, QRs, usuarios y cobertura completa.</span></div>
          <div><strong>Supervisor</strong><span>Monitorea su centro logístico y valida excepciones.</span></div>
          <div><strong>Operador</strong><span>Escanea activos de su área y ve su propio historial.</span></div>
        </div>
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Usuario</th>
              <th>Rol</th>
              <th>Centro logístico</th>
              <th>Área</th>
              <th>Supervisor</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {visibleUsers.map((user) => (
              <tr key={user.id}>
                <td>
                  <div className="asset-name">{user.name}</div>
                  <div className="asset-desc">{user.id}</div>
                </td>
                <td><span className={`badge badge-${user.role === 'operator' ? 'in_stock' : 'deployed'}`}>{roleLabel[user.role]}</span></td>
                <td>
                  <input
                    className="table-input"
                    value={user.logistics_center}
                    disabled={currentUser.role !== 'admin' || user.role === 'admin'}
                    onChange={event => updateUser(user.id, { logistics_center: event.target.value })}
                  />
                </td>
                <td>
                  <input
                    className="table-input"
                    value={user.area}
                    disabled={currentUser.role !== 'admin' || user.role === 'admin'}
                    onChange={event => updateUser(user.id, { area: event.target.value })}
                  />
                </td>
                <td>
                  {user.role === 'operator' ? (
                    <select
                      className="table-input"
                      value={user.supervisor_id || ''}
                      disabled={currentUser.role !== 'admin'}
                      onChange={event => updateUser(user.id, { supervisor_id: event.target.value })}
                    >
                      <option value="">Sin supervisor</option>
                      {supervisors.map((supervisor) => (
                        <option key={supervisor.id} value={supervisor.id}>{supervisor.name}</option>
                      ))}
                    </select>
                  ) : <span className="asset-desc">No aplica</span>}
                </td>
                <td>
                  <label className="toggle-row">
                    <input
                      type="checkbox"
                      checked={user.active}
                      disabled={currentUser.role !== 'admin' || user.role === 'admin'}
                      onChange={event => updateUser(user.id, { active: event.target.checked })}
                    />
                    Activo
                  </label>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card" style={{ marginTop: '22px' }}>
        <h3 className="section-title"><UsersRound size={17} strokeWidth={2.2} /> Operadores por supervisor</h3>
        <div className="assignment-grid">
          {supervisors.map((supervisor) => {
            const assigned = users.filter((user) => user.supervisor_id === supervisor.id);
            return (
              <div key={supervisor.id} className="assignment-card">
                <strong>{supervisor.name}</strong>
                <span>{supervisor.logistics_center} · {supervisor.area}</span>
                <p>{assigned.length} operadores asignados</p>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
