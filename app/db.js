// db.js - SQLite database using the built-in node:sqlite module
const path = require('path');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');

const DB_FILE = path.join(__dirname, 'tasktrack.db');
const db = new DatabaseSync(DB_FILE);

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 32).toString('hex');
  return salt + ':' + hash;
}

function checkPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  const test = crypto.scryptSync(password, salt, 32).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(test, 'hex'));
}

function createTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      failed_attempts INTEGER DEFAULT 0,
      is_locked INTEGER DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      priority TEXT NOT NULL,
      hours INTEGER NOT NULL,
      due_date TEXT NOT NULL,
      status TEXT DEFAULT 'Pending',
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE TABLE IF NOT EXISTS tokens (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL
    );
  `);
}

function addDays(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

// Deletes everything and inserts the demo data again
function resetDatabase() {
  db.exec('DROP TABLE IF EXISTS tokens; DROP TABLE IF EXISTS tasks; DROP TABLE IF EXISTS users;');
  createTables();

  const addUser = db.prepare('INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)');
  addUser.run('demo_user', 'demo@tasktrack.local', hashPassword('Demo@1234'));
  addUser.run('lock_test', 'lock@tasktrack.local', hashPassword('Lock@1234'));

  const addTask = db.prepare(
    'INSERT INTO tasks (user_id, title, priority, hours, due_date, status) VALUES (?, ?, ?, ?, ?, ?)'
  );
  addTask.run(1, 'Write SQE assignment report', 'High', 6, addDays(3), 'Pending');
  addTask.run(1, 'Prepare for OS quiz', 'Medium', 3, addDays(5), 'Pending');
  addTask.run(1, 'Submit DB lab task', 'High', 2, addDays(-2), 'Pending');
  addTask.run(1, 'Read chapter 7 of SE book', 'Low', 4, addDays(10), 'Pending');
  addTask.run(1, 'Fix bug in web project', 'Medium', 5, addDays(-5), 'Done');
  addTask.run(1, 'Make 100% attendance sheet', 'Low', 1, addDays(7), 'Pending');
  addTask.run(2, 'Lock test user task', 'Low', 1, addDays(4), 'Pending');
}

createTables();

module.exports = { db, hashPassword, checkPassword, resetDatabase };
