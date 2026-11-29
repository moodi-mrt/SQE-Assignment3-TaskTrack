// TaskTrack - a small task manager for students
// Features: register, login (with account lock), logout, add/edit/delete/complete
// tasks, search tasks, and a REST API for tasks.

const path = require('path');
const crypto = require('crypto');
const express = require('express');
const session = require('express-session');
const { db, hashPassword, checkPassword, resetDatabase } = require('./db');
const v = require('./validators');

if (process.argv.includes('--reset')) {
  resetDatabase();
  console.log('Database reset done. Demo users: demo_user / Demo@1234 , lock_test / Lock@1234');
  process.exit(0);
}

const PORT = process.env.PORT || 5000;
const MAX_FAILED_ATTEMPTS = 3;

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(
  session({
    secret: 'sqe-assignment-secret',
    resave: false,
    saveUninitialized: false,
  })
);
// make logged in username available in all views (used by the navbar)
app.use((req, res, next) => {
  res.locals.currentUser = req.session.username || null;
  next();
});

function today() {
  return new Date().toISOString().slice(0, 10);
}

function requireLogin(req, res, next) {
  if (!req.session.userId) {
    return res.redirect('/login?msg=Please login first');
  }
  next();
}

function findTasks(userId, keyword) {
  if (keyword) {
    return db
      .prepare('SELECT * FROM tasks WHERE user_id = ? AND title LIKE ? ORDER BY due_date')
      .all(userId, '%' + keyword + '%');
  }
  return db.prepare('SELECT * FROM tasks WHERE user_id = ? ORDER BY due_date').all(userId);
}

function toApiTask(t) {
  return { id: t.id, title: t.title, priority: t.priority, hours: t.hours, dueDate: t.due_date, status: t.status };
}

// Login logic shared by the web form and the API.
// returns { user } on success or { error, code }
function tryLogin(username, password) {
  if (!username || !password) {
    return { error: 'Username and password are required', code: 400 };
  }
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (!user) {
    return { error: 'Invalid username or password', code: 401 };
  }
  if (user.is_locked) {
    return { error: 'Account is locked after 3 failed attempts. Contact admin.', code: 423 };
  }
  if (!checkPassword(password, user.password_hash)) {
    const attempts = user.failed_attempts + 1;
    const locked = attempts >= MAX_FAILED_ATTEMPTS ? 1 : 0;
    db.prepare('UPDATE users SET failed_attempts = ?, is_locked = ? WHERE id = ?').run(attempts, locked, user.id);
    if (locked) {
      return { error: 'Account is locked after 3 failed attempts. Contact admin.', code: 423 };
    }
    return { error: `Invalid username or password (${MAX_FAILED_ATTEMPTS - attempts} attempt(s) left)`, code: 401 };
  }
  db.prepare('UPDATE users SET failed_attempts = 0 WHERE id = ?').run(user.id);
  return { user };
}

/* ---------------- Web pages ---------------- */

app.get('/', (req, res) => {
  res.redirect(req.session.userId ? '/dashboard' : '/login');
});

app.get('/register', (req, res) => {
  res.render('register', { errors: [], form: {} });
});

app.post('/register', (req, res) => {
  const { username, email, password, confirm } = req.body;
  const errors = [];
  const e1 = v.validateUsername(username);
  const e2 = v.validateEmail(email);
  const e3 = v.validatePassword(password);
  if (e1) errors.push(e1);
  if (e2) errors.push(e2);
  if (e3) errors.push(e3);
  if (!e3 && password !== confirm) errors.push('Passwords do not match');

  if (errors.length === 0) {
    const exists = db.prepare('SELECT id FROM users WHERE username = ? OR email = ?').get(username, email);
    if (exists) errors.push('Username or email already exists');
  }
  if (errors.length > 0) {
    return res.status(400).render('register', { errors, form: { username, email } });
  }
  db.prepare('INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)').run(
    username,
    email,
    hashPassword(password)
  );
  res.redirect('/login?msg=Registration successful. Please login.');
});

app.get('/login', (req, res) => {
  res.render('login', { error: null, msg: req.query.msg || null, username: '' });
});

app.post('/login', (req, res) => {
  const { username, password } = req.body;
  const result = tryLogin(username, password);
  if (result.error) {
    return res.status(result.code).render('login', { error: result.error, msg: null, username: username || '' });
  }
  req.session.userId = result.user.id;
  req.session.username = result.user.username;
  res.redirect('/dashboard');
});

app.get('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/login?msg=You have been logged out'));
});

app.get('/dashboard', requireLogin, (req, res) => {
  const q = req.query.q || '';
  const tasks = findTasks(req.session.userId, q);
  const all = findTasks(req.session.userId, '');
  const summary = v.summarizeTasks(
    all.map((t) => ({ status: t.status, dueDate: t.due_date, priority: t.priority })),
    today()
  );
  res.render('dashboard', { username: req.session.username, tasks, summary, q, today: today(), msg: req.query.msg || null });
});

app.get('/tasks/new', requireLogin, (req, res) => {
  res.render('task_form', { errors: [], task: { priority: 'Medium' }, action: '/tasks/new', heading: 'Add New Task', today: today() });
});

app.post('/tasks/new', requireLogin, (req, res) => {
  const task = { title: req.body.title, priority: req.body.priority, hours: req.body.hours, dueDate: req.body.dueDate };
  const errors = v.validateTask(task, today());
  if (errors.length > 0) {
    return res.status(400).render('task_form', { errors, task, action: '/tasks/new', heading: 'Add New Task', today: today() });
  }
  db.prepare('INSERT INTO tasks (user_id, title, priority, hours, due_date) VALUES (?, ?, ?, ?, ?)').run(
    req.session.userId,
    task.title.trim(),
    task.priority,
    Number(task.hours),
    task.dueDate
  );
  res.redirect('/dashboard?msg=Task added successfully');
});

function getOwnTask(req) {
  return db.prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?').get(req.params.id, req.session.userId);
}

app.get('/tasks/:id/edit', requireLogin, (req, res) => {
  const t = getOwnTask(req);
  if (!t) return res.status(404).send('Task not found');
  res.render('task_form', {
    errors: [],
    task: { title: t.title, priority: t.priority, hours: t.hours, dueDate: t.due_date },
    action: `/tasks/${t.id}/edit`,
    heading: 'Edit Task',
    today: today(),
  });
});

app.post('/tasks/:id/edit', requireLogin, (req, res) => {
  const t = getOwnTask(req);
  if (!t) return res.status(404).send('Task not found');
  const task = { title: req.body.title, priority: req.body.priority, hours: req.body.hours, dueDate: req.body.dueDate };
  const errors = v.validateTask(task, today());
  if (errors.length > 0) {
    return res.status(400).render('task_form', { errors, task, action: `/tasks/${t.id}/edit`, heading: 'Edit Task', today: today() });
  }
  db.prepare('UPDATE tasks SET title = ?, priority = ?, hours = ?, due_date = ? WHERE id = ?').run(
    task.title.trim(),
    task.priority,
    Number(task.hours),
    task.dueDate,
    t.id
  );
  res.redirect('/dashboard?msg=Task updated successfully');
});

app.post('/tasks/:id/done', requireLogin, (req, res) => {
  const t = getOwnTask(req);
  if (!t) return res.status(404).send('Task not found');
  db.prepare("UPDATE tasks SET status = 'Done' WHERE id = ?").run(t.id);
  res.redirect('/dashboard?msg=Task marked as done');
});

app.post('/tasks/:id/delete', requireLogin, (req, res) => {
  const t = getOwnTask(req);
  if (!t) return res.status(404).send('Task not found');
  db.prepare('DELETE FROM tasks WHERE id = ?').run(t.id);
  res.redirect('/dashboard?msg=Task deleted successfully');
});

/* ---------------- REST API ---------------- */

function apiAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const row = token ? db.prepare('SELECT user_id FROM tokens WHERE token = ?').get(token) : null;
  if (!row) {
    return res.status(401).json({ error: 'Unauthorized. Please provide a valid token.' });
  }
  req.userId = row.user_id;
  next();
}

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'TaskTrack' });
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body || {};
  const result = tryLogin(username, password);
  if (result.error) {
    return res.status(result.code).json({ error: result.error });
  }
  const token = crypto.randomBytes(20).toString('hex');
  db.prepare('INSERT INTO tokens (token, user_id) VALUES (?, ?)').run(token, result.user.id);
  res.json({ message: 'Login successful', token, username: result.user.username });
});

app.get('/api/tasks', apiAuth, (req, res) => {
  const tasks = findTasks(req.userId, req.query.q || '');
  res.json({ count: tasks.length, tasks: tasks.map(toApiTask) });
});

app.get('/api/tasks/:id', apiAuth, (req, res) => {
  const t = db.prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!t) return res.status(404).json({ error: 'Task not found' });
  res.json(toApiTask(t));
});

app.post('/api/tasks', apiAuth, (req, res) => {
  const task = req.body || {};
  const errors = v.validateTask(task, today());
  if (errors.length > 0) return res.status(400).json({ errors });
  const info = db
    .prepare('INSERT INTO tasks (user_id, title, priority, hours, due_date) VALUES (?, ?, ?, ?, ?)')
    .run(req.userId, task.title.trim(), task.priority, Number(task.hours), task.dueDate);
  const t = db.prepare('SELECT * FROM tasks WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(toApiTask(t));
});

app.put('/api/tasks/:id', apiAuth, (req, res) => {
  const t = db.prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!t) return res.status(404).json({ error: 'Task not found' });
  const task = req.body || {};
  const errors = v.validateTask(task, today());
  if (errors.length > 0) return res.status(400).json({ errors });
  const status = task.status === 'Done' ? 'Done' : t.status;
  db.prepare('UPDATE tasks SET title = ?, priority = ?, hours = ?, due_date = ?, status = ? WHERE id = ?').run(
    task.title.trim(),
    task.priority,
    Number(task.hours),
    task.dueDate,
    status,
    t.id
  );
  res.json(toApiTask(db.prepare('SELECT * FROM tasks WHERE id = ?').get(t.id)));
});

app.delete('/api/tasks/:id', apiAuth, (req, res) => {
  const t = db.prepare('SELECT * FROM tasks WHERE id = ? AND user_id = ?').get(req.params.id, req.userId);
  if (!t) return res.status(404).json({ error: 'Task not found' });
  db.prepare('DELETE FROM tasks WHERE id = ?').run(t.id);
  res.json({ message: 'Task deleted', id: t.id });
});

app.listen(PORT, () => {
  console.log(`TaskTrack running at http://127.0.0.1:${PORT}`);
});
