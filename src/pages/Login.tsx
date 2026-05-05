import { useMemo, useState } from 'react';
import { LockKeyhole, LogIn, UserRound } from 'lucide-react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { defaultUserContext, isAuthenticated, saveUserContext, type UserContext, type UserRole } from '../lib/auth';
import { getManagedUsers, managedUserToContext } from '../lib/users';

const profiles: Record<UserRole, UserContext> = {
  admin: defaultUserContext,
  supervisor: {
    role: 'supervisor',
    area: 'Almacén Central',
    logistics_center: 'CL-TRK01',
    name: 'Supervisor Bodega Central',
  },
  operator: {
    role: 'operator',
    area: 'Bodega 3',
    logistics_center: 'CL-TRK01',
    name: 'Operador Terreno',
  },
};

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('admin');
  const managedUsers = useMemo(() => getManagedUsers(), []);
  const roleUsers = managedUsers.filter((user) => user.role === role && user.active);
  const [selectedUserId, setSelectedUserId] = useState(roleUsers[0]?.id || '');
  const selectedUser = roleUsers.find((user) => user.id === selectedUserId) || roleUsers[0];

  if (isAuthenticated()) return <Navigate to="/" replace />;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    saveUserContext({
      ...(selectedUser ? managedUserToContext(selectedUser) : profiles[role]),
      name: username.trim() || selectedUser?.name || profiles[role].name,
    });
    const state = location.state as { from?: { pathname?: string } } | null;
    navigate(state?.from?.pathname || '/', { replace: true });
  };

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={submit}>
        <div className="login-mark"><img src="/trackore-logo.png" alt="TrackOre" /></div>
        <div className="login-header">
          <span>TRACKORE</span>
          <h1>Acceso Operativo</h1>
          <p>Ambiente de prueba industrial con credenciales libres.</p>
        </div>

        <div className="form-group">
          <label className="inline-icon-label"><UserRound size={14} strokeWidth={2.2} /> Usuario</label>
          <input placeholder="Ingresa cualquier usuario" value={username} onChange={e => setUsername(e.target.value)} />
        </div>

        <div className="form-group">
          <label className="inline-icon-label"><LockKeyhole size={14} strokeWidth={2.2} /> Contraseña</label>
          <input type="password" placeholder="Ingresa cualquier contraseña" value={password} onChange={e => setPassword(e.target.value)} />
        </div>

        <div className="form-group">
          <label>Perfil de prueba</label>
          <select
            value={role}
            onChange={e => {
              const nextRole = e.target.value as UserRole;
              const nextUsers = managedUsers.filter((user) => user.role === nextRole && user.active);
              setRole(nextRole);
              setSelectedUserId(nextUsers[0]?.id || '');
            }}
          >
            <option value="admin">Administrador de Sistema</option>
            <option value="supervisor">Supervisor de Área</option>
            <option value="operator">Operador</option>
          </select>
        </div>

        <div className="form-group">
          <label>Usuario demo asignado</label>
          <select value={selectedUser?.id || ''} onChange={e => setSelectedUserId(e.target.value)}>
            {roleUsers.map((user) => (
              <option key={user.id} value={user.id}>{user.name} · {user.logistics_center} · {user.area}</option>
            ))}
          </select>
        </div>

        <div className="login-profile-summary">
          <strong>{selectedUser?.logistics_center || profiles[role].logistics_center}</strong>
          <span>{selectedUser?.area || profiles[role].area}</span>
        </div>

        <button className="btn btn-primary" type="submit" style={{ width: '100%', justifyContent: 'center', padding: '14px' }}>
          <LogIn size={17} strokeWidth={2.2} /> Entrar
        </button>
      </form>
    </div>
  );
}
