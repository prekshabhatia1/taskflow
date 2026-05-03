import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { projectsAPI } from '../api';
import toast from 'react-hot-toast';
import { Plus, FolderKanban, Users, CheckCircle2, Trash2, X } from 'lucide-react';
import './Projects.css';

const COLORS = ['#7c6fff', '#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#ec4899', '#8b5cf6', '#06b6d4'];

export default function Projects() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', color: COLORS[0] });
  const [saving, setSaving] = useState(false);

  useEffect(() => { load(); }, []);
  const load = () => projectsAPI.list().then(setProjects).finally(() => setLoading(false));

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const p = await projectsAPI.create(form);
      setProjects(prev => [...prev, { ...p, memberCount: 1, taskCount: 0, completedTaskCount: 0, userRole: 'admin' }]);
      setShowModal(false);
      setForm({ name: '', description: '', color: COLORS[0] });
      toast.success('Project created!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create project');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (e, id) => {
    e.preventDefault();
    if (!confirm('Delete this project and all its tasks?')) return;
    try {
      await projectsAPI.delete(id);
      setProjects(prev => prev.filter(p => p.id !== id));
      toast.success('Project deleted');
    } catch { toast.error('Failed to delete'); }
  };

  if (loading) return (
    <div className="page">
      <div className="page-header"><div className="skeleton" style={{width:200,height:32}} /></div>
      <div className="projects-grid">{[...Array(6)].map((_, i) => <div key={i} className="skeleton" style={{height:160}} />)}</div>
    </div>
  );

  return (
    <div className="page fade-in">
      <div className="page-header">
        <div>
          <h1>Projects</h1>
          <p className="page-subtitle">{projects.length} project{projects.length !== 1 ? 's' : ''}</p>
        </div>
        {user.role === 'admin' && (
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <Plus size={16} /> New Project
          </button>
        )}
      </div>

      {projects.length === 0 ? (
        <div className="empty-page">
          <FolderKanban size={48} />
          <h3>No projects yet</h3>
          <p>{user.role === 'admin' ? 'Create your first project to get started' : 'Ask an admin to add you to a project'}</p>
        </div>
      ) : (
        <div className="projects-grid">
          {projects.map(p => {
            const pct = p.taskCount ? Math.round((p.completedTaskCount / p.taskCount) * 100) : 0;
            return (
              <Link to={`/projects/${p.id}`} key={p.id} className="project-card">
                <div className="project-card-top">
                  <div className="project-color-bar" style={{ background: p.color }} />
                  <div className="project-card-header">
                    <h3>{p.name}</h3>
                    {user.role === 'admin' && (
                      <button className="btn btn-icon btn-ghost delete-btn" onClick={e => handleDelete(e, p.id)}>
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                  {p.description && <p className="project-desc">{p.description}</p>}
                </div>
                <div className="project-card-bottom">
                  <div className="project-progress">
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: `${pct}%`, background: p.color }} />
                    </div>
                    <span className="pct">{pct}%</span>
                  </div>
                  <div className="project-stats">
                    <span><CheckCircle2 size={13} /> {p.completedTaskCount}/{p.taskCount} tasks</span>
                    <span><Users size={13} /> {p.memberCount} members</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>New Project</h2>
              <button className="btn btn-icon btn-ghost" onClick={() => setShowModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleCreate} className="modal-form">
              <div className="form-group">
                <label className="label">Project Name *</label>
                <input className="input" placeholder="e.g. Website Redesign"
                  value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="label">Description</label>
                <textarea className="input" rows={3} placeholder="What is this project about?"
                  value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="label">Color</label>
                <div className="color-picker">
                  {COLORS.map(c => (
                    <button key={c} type="button" className={`color-dot ${form.color === c ? 'active' : ''}`}
                      style={{ background: c }} onClick={() => setForm(f => ({ ...f, color: c }))} />
                  ))}
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Creating...' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
