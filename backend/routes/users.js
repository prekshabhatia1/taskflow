const express = require('express');
const { db } = require('../db');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/users - list all users (admin) or just name/id for member lookups
router.get('/', authenticate, (req, res) => {
  const users = db.get('users').map(({ password, ...u }) => u).value();
  res.json(users);
});

// GET /api/users/:userId
router.get('/:userId', authenticate, (req, res) => {
  const user = db.get('users').find({ id: req.params.userId }).value();
  if (!user) return res.status(404).json({ error: 'User not found' });
  const { password: _, ...safe } = user;
  res.json(safe);
});

// PUT /api/users/:userId/role - admin changes user role
router.put('/:userId/role', authenticate, requireAdmin, (req, res) => {
  const { role } = req.body;
  if (!['admin', 'member'].includes(role))
    return res.status(400).json({ error: 'Role must be admin or member' });

  const userEntry = db.get('users').find({ id: req.params.userId });
  if (!userEntry.value()) return res.status(404).json({ error: 'User not found' });

  userEntry.assign({ role }).write();
  const { password: _, ...safe } = userEntry.value();
  res.json(safe);
});

module.exports = router;
