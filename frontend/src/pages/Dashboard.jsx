import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { tasksAPI, projectsAPI } from '../api';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, AlertTriangle, FolderKanban, TrendingUp, Circle } from 'lucide-react';
import { format, isPast, isToday } from 'date-fns';
import './Dashboard.css';

const STATUS_LABELS = { todo: 'To Do', in_progress: 'In Progress', review: 'Review', done: 'Done' };

export default function Dashboard() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([tasksAPI.list(), projectsAPI.list()])
      .then(([t, p]) => { setTasks(t); setProjects(p); })
      .finally(() => setLoading(false));
  }, []);

  const stats = {
    total: tasks.length,
    done: tasks.filter(t => t.status === 'done').length,
    inProgress: tasks.filter(t => t.status === 'in_progress').length,
    overdue: tasks.filter(t => t.dueDate && t.status !== 'done' && isPast(new Date(t.dueDate)) && !isToday(new Date(t.dueDate))).length,
  };

  const recentTasks = [...tasks].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 8);
  const myTasks = tasks.filter(t => t.assigneeId === user.id && t.status !== 'done').slice(0, 6);

  if (loading) return (
    <div className="page">
      <div className="page-header"><div className="skeleton" style={{width:200,height:32}} /></div>
      <div className="stats-grid">{[...Array(4)].map((_, i) => <div key={i} className="skeleton" style={{height:100}} />)}</div>
    </div>
  );

  return (
    <div className="page fade-in">
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p className="page-subtitle">Welcome back, {user.name} 👋</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(124,111,255,0.12)', color: 'var(--accent)' }}><FolderKanban size={20} /></div>
          <div className="stat-content">
            <div className="stat-value">{projects.length}</div>
            <div className="stat-label">Projects</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(59,130,246,0.12)', color: 'var(--blue)' }}><Circle size={20} /></div>
          <div className="stat-content">
            <div className="stat-value">{stats.total}</div>
            <div className="stat-label">Total Tasks</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(34,197,94,0.12)', color: 'var(--green)' }}><CheckCircle2 size={20} /></div>
          <div className="stat-content">
            <div className="stat-value">{stats.done}</div>
            <div className="stat-label">Completed</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(239,68,68,0.12)', color: 'var(--red)' }}><AlertTriangle size={20} /></div>
          <div className="stat-content">
            <div className="stat-value">{stats.overdue}</div>
            <div className="stat-label">Overdue</div>
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="section-header">
            <h3>My Tasks</h3>
            <span className="badge badge-todo">{myTasks.length}</span>
          </div>
          {myTasks.length === 0 ? (
            <div className="empty-state"><CheckCircle2 size={32} /><p>All caught up!</p></div>
          ) : (
            <div className="task-list">
              {myTasks.map(task => (
                <div key={task.id} className="task-row">
                  <div className="task-row-info">
                    <span className="task-row-title">{task.title}</span>
                    {task.project && <span className="task-row-project">{task.project.name}</span>}
                  </div>
                  <div className="task-row-meta">
                    <span className={`badge badge-${task.priority}`}>{task.priority}</span>
                    <span className={`badge badge-${task.status}`}>{STATUS_LABELS[task.status]}</span>
                    {task.dueDate && (
                      <span className={`task-due ${isPast(new Date(task.dueDate)) ? 'overdue' : ''}`}>
                        <Clock size={12} />{format(new Date(task.dueDate), 'MMM d')}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="section-header">
            <h3>Projects Overview</h3>
            <Link to="/projects" className="btn btn-ghost btn-sm">View all →</Link>
          </div>
          {projects.length === 0 ? (
            <div className="empty-state"><FolderKanban size={32} /><p>No projects yet</p></div>
          ) : (
            <div className="projects-list">
              {projects.slice(0, 5).map(p => {
                const pct = p.taskCount ? Math.round((p.completedTaskCount / p.taskCount) * 100) : 0;
                return (
                  <Link to={`/projects/${p.id}`} key={p.id} className="project-row">
                    <div className="project-dot" style={{ background: p.color }} />
                    <div className="project-row-info">
                      <span className="project-row-name">{p.name}</span>
                      <div className="progress-bar">
                        <div className="progress-fill" style={{ width: `${pct}%`, background: p.color }} />
                      </div>
                    </div>
                    <div className="project-row-meta">
                      <span className="pct">{pct}%</span>
                      <span className="task-count">{p.taskCount} tasks</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="card full-width">
          <div className="section-header">
            <h3>Recent Activity</h3>
            <TrendingUp size={16} style={{ color: 'var(--text-3)' }} />
          </div>
          <div className="task-list">
            {recentTasks.map(task => (
              <div key={task.id} className="task-row">
                <div className="task-row-info">
                  <span className="task-row-title">{task.title}</span>
                  {task.project && <span className="task-row-project">{task.project.name}</span>}
                  {task.assignee && <span className="task-row-assignee">→ {task.assignee.name}</span>}
                </div>
                <div className="task-row-meta">
                  <span className={`badge badge-${task.status}`}>{STATUS_LABELS[task.status]}</span>
                  <span className="task-time">{format(new Date(task.updatedAt), 'MMM d, HH:mm')}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
