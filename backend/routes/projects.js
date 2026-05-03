const express = require('express');
const { db, uuidv4 } = require('../db');
const { authenticate, requireProjectAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/projects - list projects user is member of
router.get('/', authenticate, (req, res) => {
  const memberships = db.get('projectMembers').filter({ userId: req.user.id }).value();
  const projectIds = memberships.map(m => m.projectId);

  let projects;
  if (req.user.role === 'admin') {
    projects = db.get('projects').value();
  } else {
    projects = db.get('projects').filter(p => projectIds.includes(p.id)).value();
  }

  const enriched = projects.map(p => {
    const members = db.get('projectMembers').filter({ projectId: p.id }).value();
    const tasks = db.get('tasks').filter({ projectId: p.id }).value();
    const membershipRole = memberships.find(m => m.projectId === p.id);
    return {
      ...p,
      memberCount: members.length,
      taskCount: tasks.length,
      completedTaskCount: tasks.filter(t => t.status === 'done').length,
      userRole: req.user.role === 'admin' ? 'admin' : (membershipRole?.role || 'member')
    };
  });

  res.json(enriched);
});

// POST /api/projects - create project (admin only)
router.post('/', authenticate, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can create projects' });
  }
  const { name, description, color } = req.body;
  if (!name) return res.status(400).json({ error: 'Project name is required' });

  const project = {
    id: uuidv4(),
    name,
    description: description || '',
    color: color || '#6366f1',
    createdBy: req.user.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  db.get('projects').push(project).write();
  // Add creator as admin member
  db.get('projectMembers').push({
    id: uuidv4(),
    projectId: project.id,
    userId: req.user.id,
    role: 'admin',
    joinedAt: new Date().toISOString()
  }).write();

  res.status(201).json(project);
});

// GET /api/projects/:projectId
router.get('/:projectId', authenticate, (req, res) => {
  const project = db.get('projects').find({ id: req.params.projectId }).value();
  if (!project) return res.status(404).json({ error: 'Project not found' });

  const membership = db.get('projectMembers').find({ projectId: project.id, userId: req.user.id }).value();
  if (!membership && req.user.role !== 'admin')
    return res.status(403).json({ error: 'Not a member of this project' });

  const members = db.get('projectMembers').filter({ projectId: project.id }).value().map(m => {
    const u = db.get('users').find({ id: m.userId }).value();
    const { password: _, ...safeUser } = u || {};
    return { ...safeUser, projectRole: m.role, joinedAt: m.joinedAt };
  });

  const tasks = db.get('tasks').filter({ projectId: project.id }).value();

  res.json({ ...project, members, tasks });
});

// PUT /api/projects/:projectId
router.put('/:projectId', authenticate, requireProjectAdmin, (req, res) => {
  const { name, description, color } = req.body;
  const project = db.get('projects').find({ id: req.params.projectId });
  if (!project.value()) return res.status(404).json({ error: 'Project not found' });

  project.assign({ name, description, color, updatedAt: new Date().toISOString() }).write();
  res.json(project.value());
});

// DELETE /api/projects/:projectId
router.delete('/:projectId', authenticate, (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  db.get('projects').remove({ id: req.params.projectId }).write();
  db.get('projectMembers').remove({ projectId: req.params.projectId }).write();
  db.get('tasks').remove({ projectId: req.params.projectId }).write();
  res.json({ message: 'Project deleted' });
});

// POST /api/projects/:projectId/members
router.post('/:projectId/members', authenticate, requireProjectAdmin, (req, res) => {
  const { userId, role } = req.body;
  if (!userId) return res.status(400).json({ error: 'userId is required' });

  const user = db.get('users').find({ id: userId }).value();
  if (!user) return res.status(404).json({ error: 'User not found' });

  const existing = db.get('projectMembers').find({ projectId: req.params.projectId, userId }).value();
  if (existing) return res.status(409).json({ error: 'Already a member' });

  db.get('projectMembers').push({
    id: uuidv4(),
    projectId: req.params.projectId,
    userId,
    role: role || 'member',
    joinedAt: new Date().toISOString()
  }).write();

  const { password: _, ...safeUser } = user;
  res.status(201).json({ ...safeUser, projectRole: role || 'member' });
});

// DELETE /api/projects/:projectId/members/:userId
router.delete('/:projectId/members/:userId', authenticate, requireProjectAdmin, (req, res) => {
  db.get('projectMembers').remove({ projectId: req.params.projectId, userId: req.params.userId }).write();
  res.json({ message: 'Member removed' });
});

module.exports = router;
