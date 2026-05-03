import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { projectsAPI, tasksAPI, usersAPI } from '../api';
import toast from 'react-hot-toast';
import { Plus, Users, X, Trash2, ChevronDown, ArrowLeft, Calendar, User } from 'lucide-react';
import { format, isPast, isToday } from 'date-fns';
import './ProjectDetail.css';

const COLUMNS = [
  { id: 'todo', label: 'To Do' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'review', label: 'Review' },
  { id: 'done', label: 'Done' },
];

const PRIORITIES = ['low', 'medium', 'high', 'urgent'];

export default function ProjectDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [taskForm, setTaskForm] = useState({ title: '', description: '', assigneeId: '', priority: 'medium', status: 'todo', dueDate: '' });
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('board');

  useEffect(() => { load(); }, [id]);

  const load = async () => {
    try {
      const [p, u] = await Promise.all([projectsAPI.get(id), usersAPI.list()]);
      setProject(p);
      setTasks(p.tasks || []);
      setAllUsers(u);
    } catch {
      toast.error('Project not found'); navigate('/projects');
    } finally { setLoading(false); }
  };

  const isProjectAdmin = user.role === 'admin' || project?.members?.find(m => m.id === user.id)?.projectRole === 'admin';

  const openNewTask = () => {
    setEditTask(null);
    setTaskForm({ title: '', description: '', assigneeId: '', priority: 'medium', status: 'todo', dueDate: '' });
    setShowTaskModal(true);
  };

  const openEditTask = (task) => {
    setEditTask(task);
    setTaskForm({ title: task.title, description: task.description || '', assigneeId: task.assigneeId || '', priority: task.priority, status: task.status, dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '' });
    setShowTaskModal(true);
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    setSaving(true);
    const data = { ...taskForm, projectId: id, assigneeId: taskForm.assigneeId || null, dueDate: taskForm.dueDate || null };
    try {
      if (editTask) {
        const updated = await tasksAPI.update(editTask.id, data);
        setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
        toast.success('Task updated');
      } else {
        const created = await tasksAPI.create(data);
        setTasks(prev => [...prev, created]);
        toast.success('Task created');
      }
      setShowTaskModal(false);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save task');
    } finally { setSaving(false); }
  };

  const handleDeleteTask = async (taskId) => {
    if (!confirm('Delete this task?')) return;
    try {
      await tasksAPI.delete(taskId);
      setTasks(prev => prev.filter(t => t.id !== taskId));
      toast.success('Task deleted');
    } catch { toast.error('Failed to delete task'); }
  };

  const handleStatusChange = async (taskId, status) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    const updated = await tasksAPI.update(taskId, { status });
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, ...updated } : t));
  };

  const handleAddMember = async (userId) => {
    try {
      await projectsAPI.addMember(id, { userId });
      const u = allUsers.find(u => u.id === userId);
      setProject(p => ({ ...p, members: [...(p.members || []), { ...u, projectRole: 'member' }] }));
      toast.success('Member added');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to add member');
    }
  };

  const handleRemoveMember = async (userId) => {
    if (!confirm('Remove this member?')) return;
    try {
      await projectsAPI.removeMember(id, userId);
      setProject(p => ({ ...p, members: p.members.filter(m => m.id !== userId) }));
      toast.success('Member removed');
    } catch { toast.error('Failed to remove member'); }
  };

  const enrichTask = (task) => {
    const assignee = allUsers.find(u => u.id === task.assigneeId);
    return { ...task, assignee };
  };

  if (loading) return (
    <div className="page"><div className="skeleton" style={{ height: 60, marginBottom: 20 }} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16 }}>
        {[...Array(4)].map((_, i) => <div key={i} className="skeleton" style={{ height: 300 }} />)}
      </div>
    </div>
  );

  if (!project) return null;

  const nonMembers = allUsers.filter(u => !project.members?.find(m => m.id === u.id));

  return (
    <div className="page fade-in">
      <div className="page-header">
        <div className="project-header-left">
          <button className="btn btn-ghost btn-sm back-btn" onClick={() => navigate('/projects')}>
            <ArrowLeft size={14} /> Projects
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="proj-color-dot" style={{ background: project.color }} />
            <div>
              <h1>{project.name}</h1>
              {project.description && <p className="page-subtitle">{project.description}</p>}
            </div>
          </div>
        </div>
        <div className="project-header-actions">
          <button className="btn btn-ghost btn-sm" onClick={() => setShowMemberModal(true)}>
            <Users size={14} /> {project.members?.length || 0} members
          </button>
          <button className="btn btn-primary" onClick={openNewTask}>
            <Plus size={16} /> Add Task
          </button>
        </div>
      </div>

      <div className="tab-bar">
        {['board', 'list'].map(t => (
          <button key={t} className={`tab ${activeTab === t ? 'active' : ''}`} onClick={() => setActiveTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {activeTab === 'board' ? (
        <div className="kanban-board">
          {COLUMNS.map(col => {
            const colTasks = tasks.filter(t => t.status === col.id).map(enrichTask);
            return (
              <div key={col.id} className="kanban-col">
                <div className="kanban-col-header">
                  <span className="col-label">{col.label}</span>
                  <span className="col-count">{colTasks.length}</span>
                </div>
                <div className="kanban-cards">
                  {colTasks.map(task => (
                    <div key={task.id} className="kanban-card" onClick={() => openEditTask(task)}>
                      <div className="card-priority-bar" data-priority={task.priority} />
                      <p className="card-title">{task.title}</p>
                      {task.description && <p className="card-desc">{task.description}</p>}
                      <div className="card-footer">
                        <span className={`badge badge-${task.priority}`}>{task.priority}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          {task.dueDate && (
                            <span className={`card-due ${isPast(new Date(task.dueDate)) && !isToday(new Date(task.dueDate)) ? 'overdue' : ''}`}>
                              <Calendar size={11} /> {format(new Date(task.dueDate), 'MMM d')}
                            </span>
                          )}
                          {task.assignee && (
                            <img src={task.assignee.avatar} alt={task.assignee.name} className="card-avatar" title={task.assignee.name} />
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  <button className="add-card-btn" onClick={openNewTask}>
                    <Plus size={14} /> Add task
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card">
          <table className="task-table">
            <thead>
              <tr>
                <th>Task</th><th>Status</th><th>Priority</th><th>Assignee</th><th>Due Date</th><th></th>
              </tr>
            </thead>
            <tbody>
              {tasks.map(task => {
                const t = enrichTask(task);
                return (
                  <tr key={t.id} onClick={() => openEditTask(t)} className="task-table-row">
                    <td>
                      <div className="task-title-cell">
                        <span>{t.title}</span>
                        {t.description && <span className="task-desc-sm">{t.description}</span>}
                      </div>
                    </td>
                    <td>
                      <select className={`status-select badge-${t.status}`} value={t.status}
                        onClick={e => e.stopPropagation()}
                        onChange={e => handleStatusChange(t.id, e.target.value)}>
                        {COLUMNS.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                      </select>
                    </td>
                    <td><span className={`badge badge-${t.priority}`}>{t.priority}</span></td>
                    <td>
                      {t.assignee ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <img src={t.assignee.avatar} alt={t.assignee.name} className="card-avatar" />
                          <span style={{ fontSize: 13 }}>{t.assignee.name}</span>
                        </div>
                      ) : <span style={{ color: 'var(--text-3)', fontSize: 13 }}>—</span>}
                    </td>
                    <td>
                      {t.dueDate ? (
                        <span className={`card-due ${isPast(new Date(t.dueDate)) && t.status !== 'done' ? 'overdue' : ''}`}>
                          {format(new Date(t.dueDate), 'MMM d, yyyy')}
                        </span>
                      ) : '—'}
                    </td>
                    <td>
                      <button className="btn btn-icon btn-ghost" onClick={e => { e.stopPropagation(); handleDeleteTask(t.id); }}>
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {tasks.length === 0 && <div className="empty-state"><p>No tasks yet. Click "Add Task" to create one.</p></div>}
        </div>
      )}

      {/* Task Modal */}
      {showTaskModal && (
        <div className="modal-overlay" onClick={() => setShowTaskModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editTask ? 'Edit Task' : 'New Task'}</h2>
              <button className="btn btn-icon btn-ghost" onClick={() => setShowTaskModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveTask} className="modal-form">
              <div className="form-group">
                <label className="label">Title *</label>
                <input className="input" placeholder="Task title" value={taskForm.title}
                  onChange={e => setTaskForm(f => ({ ...f, title: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="label">Description</label>
                <textarea className="input" rows={3} placeholder="Optional description" value={taskForm.description}
                  onChange={e => setTaskForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="label">Status</label>
                  <select className="select" value={taskForm.status}
                    onChange={e => setTaskForm(f => ({ ...f, status: e.target.value }))}>
                    {COLUMNS.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="label">Priority</label>
                  <select className="select" value={taskForm.priority}
                    onChange={e => setTaskForm(f => ({ ...f, priority: e.target.value }))}>
                    {PRIORITIES.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="label"><User size={13} /> Assignee</label>
                  <select className="select" value={taskForm.assigneeId}
                    onChange={e => setTaskForm(f => ({ ...f, assigneeId: e.target.value }))}>
                    <option value="">Unassigned</option>
                    {(project.members || []).map(m => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="label"><Calendar size={13} /> Due Date</label>
                  <input className="input" type="date" value={taskForm.dueDate}
                    onChange={e => setTaskForm(f => ({ ...f, dueDate: e.target.value }))} />
                </div>
              </div>
              <div className="modal-actions">
                {editTask && (
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => { handleDeleteTask(editTask.id); setShowTaskModal(false); }}>
                    <Trash2 size={14} /> Delete
                  </button>
                )}
                <div style={{ display: 'flex', gap: 8, marginLeft: 'auto' }}>
                  <button type="button" className="btn btn-ghost" onClick={() => setShowTaskModal(false)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'Saving...' : editTask ? 'Save Changes' : 'Create Task'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Members Modal */}
      {showMemberModal && (
        <div className="modal-overlay" onClick={() => setShowMemberModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Team Members</h2>
              <button className="btn btn-icon btn-ghost" onClick={() => setShowMemberModal(false)}><X size={18} /></button>
            </div>
            <div className="members-list">
              {(project.members || []).map(m => (
                <div key={m.id} className="member-row">
                  <img src={m.avatar} alt={m.name} className="member-avatar" />
                  <div className="member-info">
                    <span className="member-name">{m.name}</span>
                    <span className="member-email">{m.email}</span>
                  </div>
                  <span className={`badge badge-${m.projectRole}`}>{m.projectRole}</span>
                  {isProjectAdmin && m.id !== user.id && (
                    <button className="btn btn-icon btn-ghost" onClick={() => handleRemoveMember(m.id)}>
                      <X size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {isProjectAdmin && nonMembers.length > 0 && (
              <div className="add-member-section">
                <p className="label" style={{ marginBottom: 10 }}>Add Members</p>
                {nonMembers.map(u => (
                  <div key={u.id} className="member-row">
                    <img src={u.avatar} alt={u.name} className="member-avatar" />
                    <div className="member-info">
                      <span className="member-name">{u.name}</span>
                      <span className="member-email">{u.email}</span>
                    </div>
                    <button className="btn btn-ghost btn-sm" onClick={() => handleAddMember(u.id)}>
                      <Plus size={14} /> Add
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
