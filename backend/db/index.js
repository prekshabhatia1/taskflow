const low = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const adapter = new FileSync(path.join(__dirname, 'db.json'));
const db = low(adapter);

// Initialize default structure
db.defaults({
  users: [],
  projects: [],
  projectMembers: [],
  tasks: [],
  comments: []
}).write();

module.exports = { db, uuidv4 };
