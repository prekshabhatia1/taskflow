const express = require('express');
const { db, uuidv4 } = require('../db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

const canAccessProject = (userId, projectId, userRole) => {
  if (userRole === 'admin') return true;
  return !!db.get('projectMembers').find({ userId, projectId }).value();
};

// GET /api/tasks - all tasks for user (dashboard)
router.get('/', authenticate, (req, res) => {
  let tasks;
  if (req.user.role === 'admin') {
    tasks = db.get('tasks').value();
  } else {
    const memberships = db.get('projectMembers').filter({ userId: req.user.id }).value();
    const projectIds = memberships.map(m => m.projectId);
    tasks = db.get('tasks').filter(t => projectIds.includes(t.projectId)).value();
  }

  const enriched = tasks.map(t => {
    const assignee = t.assigneeId ? db.get('users').find({ id: t.assigneeId }).value() : null;
    const project = db.get('projects').find({ id: t.projectId }).value();
    const { password: _, ...safeAssignee } = assignee || {};
    return { ...t, assignee: assignee ? safeAssignee : null, project };
  });

  res.json(enriched);
});

// GET /api/tasks/project/:projectId
router.get('/project/:projectId', authenticate, (req, res) => {
  if (!canAccessProject(req.user.id, req.params.projectId, req.user.role))
    return res.status(403).json({ error: 'Access denied' });

  const tasks = db.get('tasks').filter({ projectId: req.params.projectId }).value();
  const enriched = tasks.map(t => {
    const assignee = t.assigneeId ? db.get('users').find({ id: t.assigneeId }).value() : null;
    if (assignee) { const { password: _, ...safe } = assignee; return { ...t, assignee: safe }; }
    return { ...t, assignee: null };
  });
  res.json(enriched);
});

// POST /api/tasks
router.post('/', authenticate, (req, res) => {
  const { title, description, projectId, assigneeId, priority, dueDate, status } = req.body;
  if (!title || !projectId) return res.status(400).json({ error: 'Title and projectId are required' });
  if (!canAccessProject(req.user.id, projectId, req.user.role))
    return res.status(403).json({ error: 'Access denied' });

  const task = {
    id: uuidv4(),
    title,
    description: description || '',
    projectId,
    assigneeId: assigneeId || null,
    priority: priority || 'medium',
    status: status || 'todo',
    dueDate: dueDate || null,
    createdBy: req.user.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  db.get('tasks').push(task).write();

  const assignee = task.assigneeId ? db.get('users').find({ id: task.assigneeId }).value() : null;
  if (assignee) { const { password: _, ...safe } = assignee; return res.status(201).json({ ...task, assignee: safe }); }
  res.status(201).json({ ...task, assignee: null });
});

// PUT /api/tasks/:taskId
router.put('/:taskId', authenticate, (req, res) => {
  const taskEntry = db.get('tasks').find({ id: req.params.taskId });
  const task = taskEntry.value();
  if (!task) return res.status(404).json({ error: 'Task not found' });
  if (!canAccessProject(req.user.id, task.projectId, req.user.role))
    return res.status(403).json({ error: 'Access denied' });

  const { title, description, assigneeId, priority, status, dueDate } = req.body;
  taskEntry.assign({
    ...(title !== undefined && { title }),
    ...(description !== undefined && { description }),
    ...(assigneeId !== undefined && { assigneeId }),
    ...(priority !== undefined && { priority }),
    ...(status !== undefined && { status }),
    ...(dueDate !== undefined && { dueDate }),
    updatedAt: new Date().toISOString()
  }).write();

  const updated = taskEntry.value();
  const assignee = updated.assigneeId ? db.get('users').find({ id: updated.assigneeId }).value() : null;
  if (assignee) { const { password: _, ...safe } = assignee; return res.json({ ...updated, assignee: safe }); }
  res.json({ ...updated, assignee: null });
});

// DELETE /api/tasks/:taskId
router.delete('/:taskId', authenticate, (req, res) => {
  const task = db.get('tasks').find({ id: req.params.taskId }).value();
  if (!task) return res.status(404).json({ error: 'Task not found' });

  const member = db.get('projectMembers').find({ projectId: task.projectId, userId: req.user.id }).value();
  if (req.user.role !== 'admin' && member?.role !== 'admin' && task.createdBy !== req.user.id)
    return res.status(403).json({ error: 'Not authorized to delete this task' });

  db.get('tasks').remove({ id: req.params.taskId }).write();
  res.json({ message: 'Task deleted' });
});

module.exports = router;
