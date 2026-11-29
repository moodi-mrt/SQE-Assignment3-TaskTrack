// White-box tests for summarizeTasks() - one test per independent path (Task 2)
const test = require('node:test');
const assert = require('node:assert');
const { summarizeTasks } = require('../validators');

const TODAY = '2026-11-29';

test('WB-01 Path 1: empty list, loop body never runs', () => {
  assert.deepStrictEqual(summarizeTasks([], TODAY), { done: 0, pending: 0, overdue: 0, urgent: 0 });
});

test('WB-02 Path 2: one task with status Done', () => {
  const tasks = [{ status: 'Done', dueDate: '2026-11-20', priority: 'Low' }];
  assert.deepStrictEqual(summarizeTasks(tasks, TODAY), { done: 1, pending: 0, overdue: 0, urgent: 0 });
});

test('WB-03 Path 3: one pending task with due date in the past (overdue)', () => {
  const tasks = [{ status: 'Pending', dueDate: '2026-11-25', priority: 'High' }];
  assert.deepStrictEqual(summarizeTasks(tasks, TODAY), { done: 0, pending: 0, overdue: 1, urgent: 0 });
});

test('WB-04 Path 4: one pending future task, not High priority', () => {
  const tasks = [{ status: 'Pending', dueDate: '2026-12-05', priority: 'Medium' }];
  assert.deepStrictEqual(summarizeTasks(tasks, TODAY), { done: 0, pending: 1, overdue: 0, urgent: 0 });
});

test('WB-05 Path 5: one pending future task with High priority (urgent)', () => {
  const tasks = [{ status: 'Pending', dueDate: '2026-12-05', priority: 'High' }];
  assert.deepStrictEqual(summarizeTasks(tasks, TODAY), { done: 0, pending: 1, overdue: 0, urgent: 1 });
});

test('WB-06 Extra: task due today is not overdue (boundary)', () => {
  const tasks = [{ status: 'Pending', dueDate: TODAY, priority: 'Low' }];
  assert.deepStrictEqual(summarizeTasks(tasks, TODAY), { done: 0, pending: 1, overdue: 0, urgent: 0 });
});
