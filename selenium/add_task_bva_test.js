// add_task_bva_test.js - automates TC-04 to TC-07 (Boundary Value Analysis on Estimated Hours, valid range 1-40)
const h = require('./helpers');
const { By, until } = h;

const cases = [
  { id: 'TC-04', hours: '0', shouldSave: false },
  { id: 'TC-05', hours: '1', shouldSave: true },
  { id: 'TC-06', hours: '40', shouldSave: true },
  { id: 'TC-07', hours: '41', shouldSave: false },
];

async function runAddTaskTests() {
  const driver = await h.createDriver();
  let passed = 0;
  let failed = 0;
  h.log('===== Add Task BVA tests started =====');
  try {
    await h.login(driver, 'demo_user', 'Demo@1234');
    await driver.wait(until.urlContains('/dashboard'), h.WAIT);

    for (const c of cases) {
      const title = `BVA hours ${c.hours} test`;
      const expected = c.shouldSave
        ? 'Task saved, "Task added successfully" shown'
        : 'Task not saved, error "Estimated hours must be between 1 and 40"';
      let actual;
      try {
        await driver.get(h.BASE_URL + '/tasks/new');
        await h.type(driver, By.id('title'), title);
        await driver.findElement(By.css('#priority option[value="Medium"]')).click();
        await h.type(driver, By.id('hours'), c.hours);
        await h.setDate(driver, 'dueDate', h.futureDate(7));
        await driver.findElement(By.id('saveTaskBtn')).click();

        // wait for either the success message or the error list
        const msg = await driver.wait(
          until.elementLocated(By.css('#success-msg, #error-list')),
          h.WAIT
        );
        const text = await msg.getText();
        actual = (await msg.getAttribute('id')) === 'success-msg' ? 'Saved: ' + text : 'Rejected: ' + text.replace(/\n/g, '; ');
      } catch (e) {
        actual = 'Error: ' + e.message;
      }
      const ok = c.shouldSave ? actual.startsWith('Saved') : actual.includes('Estimated hours must be between 1 and 40');
      await h.screenshot(driver, `${c.id}_hours_${c.hours}`);
      h.saveResult(c.id, `Add task with estimated hours = ${c.hours}`, expected, actual, ok ? 'PASS' : 'FAIL');
      ok ? passed++ : failed++;
    }
  } finally {
    await driver.quit();
    h.log(`Add Task BVA tests finished: ${passed} passed, ${failed} failed`);
  }
  return { passed, failed };
}

module.exports = runAddTaskTests;
if (require.main === module) runAddTaskTests();
