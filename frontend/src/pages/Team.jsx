import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { usersAPI } from '../api';
import toast from 'react-hot-toast';
import { Shield, User, Crown } from 'lucide-react';
import './Team.css';

export default function Team() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { usersAPI.list().then(setUsers).finally(() => setLoading(false)); }, []);

  const handleRoleChange = async (userId, role) => {
    try {
      const updated = await usersAPI.updateRole(userId, role);
      setUsers(prev => prev.map(u => u.id === userId ? updated : u));
      toast.success(`Role updated to ${role}`);
    } catch { toast.error('Failed to update role'); }
  };

  if (loading) return (
    <div className="page">
      <div className="skeleton" style={{ width: 200, height: 32, marginBottom: 24 }} />
      {[...Array(5)].map((_, i) => <div key={i} className="skeleton" style={{ height: 72, marginBottom: 8 }} />)}
    </div>
  );

  return (
    <div className="page fade-in">
      <div className="page-header">
        <div>
          <h1>Team</h1>
          <p className="page-subtitle">{users.length} member{users.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      <div className="card">
        <div className="team-list">
          {users.map(u => (
            <div key={u.id} className="team-row">
              <img src={u.avatar} alt={u.name} className="team-avatar" />
              <div className="team-info">
                <div className="team-name-row">
                  <span className="team-name">{u.name}</span>
                  {u.id === currentUser.id && <span className="you-badge">You</span>}
                </div>
                <span className="team-email">{u.email}</span>
              </div>
              <div className="team-actions">
                <span className={`badge badge-${u.role}`}>
                  {u.role === 'admin' ? <Crown size={11} /> : <User size={11} />}
                  {u.role}
                </span>
                {u.id !== currentUser.id && (
                  <select className="role-select"
                    value={u.role}
                    onChange={e => handleRoleChange(u.id, e.target.value)}>
                    <option value="member">Member</option>
                    <option value="admin">Admin</option>
                  </select>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="role-info card" style={{ marginTop: 20 }}>
        <h3 style={{ marginBottom: 16 }}>Role Permissions</h3>
        <div className="role-grid">
          <div className="role-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <Crown size={18} style={{ color: 'var(--accent)' }} />
              <span className="badge badge-admin">Admin</span>
            </div>
            <ul className="perm-list">
              <li>✓ Create & delete projects</li>
              <li>✓ Manage all team members</li>
              <li>✓ Add/remove project members</li>
              <li>✓ Create, edit & delete all tasks</li>
              <li>✓ Change user roles</li>
            </ul>
          </div>
          <div className="role-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <User size={18} style={{ color: 'var(--text-2)' }} />
              <span className="badge badge-member">Member</span>
            </div>
            <ul className="perm-list">
              <li>✓ View assigned projects</li>
              <li>✓ Create tasks in projects</li>
              <li>✓ Edit & update tasks</li>
              <li>✓ Delete own tasks</li>
              <li>✗ Cannot manage projects/users</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
