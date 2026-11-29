// validators.js
// All input validation rules of TaskTrack are kept here so that the
// web routes and the REST API use the same rules.

const PRIORITIES = ['Low', 'Medium', 'High'];

function validateUsername(username) {
  if (!username || username.trim() === '') {
    return 'Username is required';
  }
  if (!/^[A-Za-z0-9_]{4,15}$/.test(username)) {
    return 'Username must be 4-15 characters (letters, digits or _ only)';
  }
  return null;
}

function validateEmail(email) {
  if (!email || email.trim() === '') {
    return 'Email is required';
  }
  if (!/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(email)) {
    return 'Please enter a valid email address';
  }
  return null;
}

function validatePassword(password) {
  if (!password) {
    return 'Password is required';
  }
  if (password.length < 8 || password.length > 20) {
    return 'Password must be 8-20 characters long';
  }
  if (!/[0-9]/.test(password) || !/[A-Z]/.test(password)) {
    return 'Password must contain at least one digit and one uppercase letter';
  }
  return null;
}

// today is passed as 'YYYY-MM-DD' so the function is easy to test
function validateTask(task, today) {
  const errors = [];
  const title = (task.title || '').trim();
  if (title.length < 3 || title.length > 50) {
    errors.push('Title must be 3-50 characters');
  }

  if (!PRIORITIES.includes(task.priority)) {
    errors.push('Priority must be Low, Medium or High');
  }

  const hours = Number(task.hours);
  if (!Number.isInteger(hours) || hours < 1 || hours >= 40) {
    errors.push('Estimated hours must be between 1 and 40');
  }

  if (!task.dueDate || !/^\d{4}-\d{2}-\d{2}$/.test(task.dueDate)) {
    errors.push('Due date is required');
  } else if (task.dueDate < today) {
    errors.push('Due date cannot be in the past');
  }
  return errors;
}

// Used on the dashboard to show the counters (Done / Pending / Overdue / Urgent).
// This is the function selected for white-box testing (Task 2).
function summarizeTasks(tasks, today) {
  let done = 0;
  let pending = 0;
  let overdue = 0;
  let urgent = 0;

  for (const t of tasks) {
    if (t.status === 'Done') {
      done++;
    } else if (t.dueDate < today) {
      overdue++;
    } else {
      pending++;
      if (t.priority === 'High') {
        urgent++;
      }
    }
  }
  return { done, pending, overdue, urgent };
}

module.exports = {
  PRIORITIES,
  validateUsername,
  validateEmail,
  validatePassword,
  validateTask,
  summarizeTasks,
};
