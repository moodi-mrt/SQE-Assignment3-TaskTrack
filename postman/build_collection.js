// small helper I used to write the Postman collection JSON (v2.1 format)
// The generated file can be imported directly in Postman.
const fs = require('fs');

function req(name, method, path, { body, auth = true, tests, pre } = {}) {
  const item = {
    name,
    event: [{ listen: 'test', script: { type: 'text/javascript', exec: tests } }],
    request: {
      method,
      header: [{ key: 'Content-Type', value: 'application/json' }],
      url: { raw: '{{baseUrl}}' + path, host: ['{{baseUrl}}'], path: path.split('/').filter(Boolean) },
    },
  };
  if (auth) item.request.header.push({ key: 'Authorization', value: 'Bearer {{token}}' });
  if (body) item.request.body = { mode: 'raw', raw: JSON.stringify(body, null, 2), options: { raw: { language: 'json' } } };
  if (pre) item.event.push({ listen: 'prerequest', script: { type: 'text/javascript', exec: pre } });
  return item;
}

const collection = {
  info: {
    name: 'TaskTrack API Tests - Mehmood Khan (24P-3037)',
    description: 'SQE Assignment 3 - Task 5. API tests for the TaskTrack REST API (login, tasks CRUD) with positive and negative cases.',
    schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
  },
  event: [
    {
      listen: 'prerequest',
      script: {
        type: 'text/javascript',
        exec: [
          '// due date = today + 7 days (so it is never in the past)',
          'const d = new Date(); d.setDate(d.getDate() + 7);',
          "pm.collectionVariables.set('dueDate', d.toISOString().slice(0, 10));",
        ],
      },
    },
  ],
  variable: [
    { key: 'token', value: '' },
    { key: 'taskId', value: '' },
    { key: 'dueDate', value: '' },
  ],
  item: [
    req('01 - Login with valid credentials (POST)', 'POST', '/api/login', {
      auth: false,
      body: { username: 'demo_user', password: 'Demo@1234' },
      tests: [
        "pm.test('Status code is 200', () => pm.response.to.have.status(200));",
        'const json = pm.response.json();',
        "pm.test('Response has a token', () => { pm.expect(json.token).to.be.a('string').and.have.lengthOf(40); });",
        "pm.test('Username in response is demo_user', () => pm.expect(json.username).to.eql('demo_user'));",
        "pm.test('Response time is below 1000 ms', () => pm.expect(pm.response.responseTime).to.be.below(1000));",
        "pm.collectionVariables.set('token', json.token);",
      ],
    }),
    req('02 - Login with wrong password (negative)', 'POST', '/api/login', {
      auth: false,
      body: { username: 'demo_user', password: 'Wrong@111' },
      tests: [
        "pm.test('Status code is 401', () => pm.response.to.have.status(401));",
        "pm.test('Error message is returned', () => pm.expect(pm.response.json().error).to.include('Invalid username or password'));",
        "pm.test('No token in response', () => pm.expect(pm.response.json().token).to.be.undefined);",
      ],
    }),
    req('03 - Get all tasks (GET)', 'GET', '/api/tasks', {
      tests: [
        "pm.test('Status code is 200', () => pm.response.to.have.status(200));",
        'const json = pm.response.json();',
        "pm.test('tasks is an array and count matches', () => { pm.expect(json.tasks).to.be.an('array'); pm.expect(json.count).to.eql(json.tasks.length); });",
        "pm.test('Each task has id, title, priority, hours, dueDate, status', () => { json.tasks.forEach(t => pm.expect(t).to.have.all.keys('id','title','priority','hours','dueDate','status')); });",
      ],
    }),
    req('04 - Create a new task (POST)', 'POST', '/api/tasks', {
      body: { title: 'API test task from Postman', priority: 'Medium', hours: 5, dueDate: '{{dueDate}}' },
      tests: [
        "pm.test('Status code is 201 Created', () => pm.response.to.have.status(201));",
        'const json = pm.response.json();',
        "pm.test('Title and hours saved correctly', () => { pm.expect(json.title).to.eql('API test task from Postman'); pm.expect(json.hours).to.eql(5); });",
        "pm.test('New task status is Pending', () => pm.expect(json.status).to.eql('Pending'));",
        "pm.collectionVariables.set('taskId', json.id);",
      ],
    }),
    req('05 - Get the created task by id (GET)', 'GET', '/api/tasks/{{taskId}}', {
      tests: [
        "pm.test('Status code is 200', () => pm.response.to.have.status(200));",
        "pm.test('Correct task is returned', () => pm.expect(pm.response.json().id).to.eql(Number(pm.collectionVariables.get('taskId'))));",
      ],
    }),
    req('06 - Update the task (PUT)', 'PUT', '/api/tasks/{{taskId}}', {
      body: { title: 'API test task - updated', priority: 'High', hours: 8, dueDate: '{{dueDate}}', status: 'Done' },
      tests: [
        "pm.test('Status code is 200', () => pm.response.to.have.status(200));",
        'const json = pm.response.json();',
        "pm.test('Priority changed to High and hours to 8', () => { pm.expect(json.priority).to.eql('High'); pm.expect(json.hours).to.eql(8); });",
        "pm.test('Status changed to Done', () => pm.expect(json.status).to.eql('Done'));",
      ],
    }),
    req('07 - Create task with invalid hours (negative)', 'POST', '/api/tasks', {
      body: { title: 'Invalid hours task', priority: 'Low', hours: 0, dueDate: '{{dueDate}}' },
      tests: [
        "pm.test('Status code is 400', () => pm.response.to.have.status(400));",
        "pm.test('Validation error for hours', () => pm.expect(pm.response.json().errors).to.include('Estimated hours must be between 1 and 40'));",
      ],
    }),
    req('08 - Delete the task (DELETE)', 'DELETE', '/api/tasks/{{taskId}}', {
      tests: [
        "pm.test('Status code is 200', () => pm.response.to.have.status(200));",
        "pm.test('Delete message returned', () => pm.expect(pm.response.json().message).to.eql('Task deleted'));",
      ],
    }),
    req('09 - Get deleted task (negative, expect 404)', 'GET', '/api/tasks/{{taskId}}', {
      tests: [
        "pm.test('Status code is 404', () => pm.response.to.have.status(404));",
        "pm.test('Error says Task not found', () => pm.expect(pm.response.json().error).to.eql('Task not found'));",
      ],
    }),
    req('10 - Get tasks without token (negative, expect 401)', 'GET', '/api/tasks', {
      auth: false,
      tests: [
        "pm.test('Status code is 401', () => pm.response.to.have.status(401));",
        "pm.test('Unauthorized error message', () => pm.expect(pm.response.json().error).to.include('Unauthorized'));",
      ],
    }),
  ],
};

fs.writeFileSync(__dirname + '/TaskTrack_API.postman_collection.json', JSON.stringify(collection, null, 2));

const env = {
  name: 'TaskTrack Local',
  values: [{ key: 'baseUrl', value: 'http://127.0.0.1:5000', type: 'default', enabled: true }],
  _postman_variable_scope: 'environment',
};
fs.writeFileSync(__dirname + '/TaskTrack_Local.postman_environment.json', JSON.stringify(env, null, 2));
console.log('collection + environment written');
