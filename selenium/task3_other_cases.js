// task3_other_cases.js
// Executes the remaining Task 1 test cases (TC-01, TC-02, TC-03, TC-11, TC-12, TC-13, TC-16, TC-17)
// in Chrome and saves a screenshot of each result as evidence for the test execution report.
// The other cases (TC-04..TC-10, TC-14, TC-15) are executed by run_all.js
const h = require('./helpers');
const { By, until } = h;

let passed = 0;
let failed = 0;

function record(id, title, expected, actual, ok) {
  h.saveResult(id, title, expected, actual, ok ? 'PASS' : 'FAIL');
  ok ? passed++ : failed++;
}

async function textOf(driver, css) {
  const el = await driver.wait(until.elementLocated(By.css(css)), h.WAIT);
  return (await el.getText()).replace(/\n/g, '; ');
}

async function register(driver, username, email, password, confirm) {
  await driver.get(h.BASE_URL + '/register');
  await h.type(driver, By.id('username'), username);
  await h.type(driver, By.id('email'), email);
  await h.type(driver, By.id('password'), password);
  await h.type(driver, By.id('confirm'), confirm);
  await driver.findElement(By.id('registerBtn')).click();
}

(async () => {
  const driver = await h.createDriver();
  h.log('===== Task 3 execution of remaining test cases started =====');
  try {
    // ---------- EP: registration ----------
    await register(driver, 'ali_khan01', 'ali.khan@example.com', 'Secure@123', 'Secure@123');
    let actual = await textOf(driver, '#success-msg, #error-list');
    await h.screenshot(driver, 'TC-01_register_valid');
    record('TC-01', 'Register with valid data (valid EP class)', 'Account created, login page shows "Registration successful"', actual, actual.includes('Registration successful'));

    await register(driver, 'ali', 'ali2@example.com', 'Secure@123', 'Secure@123');
    actual = await textOf(driver, '#success-msg, #error-list');
    await h.screenshot(driver, 'TC-02_register_short_username');
    record('TC-02', 'Register with 3 character username', 'Error "Username must be 4-15 characters..."', actual, actual.includes('Username must be 4-15 characters'));

    await register(driver, 'ali@khan', 'ali3@example.com', 'Secure@123', 'Secure@123');
    actual = await textOf(driver, '#success-msg, #error-list');
    await h.screenshot(driver, 'TC-03_register_special_chars');
    record('TC-03', 'Register with special character in username', 'Error "Username must be 4-15 characters (letters, digits or _ only)"', actual, actual.includes('letters, digits or _ only'));

    // ---------- Decision table rule R4: username does not exist ----------
    await h.login(driver, 'not_a_user', 'Demo@1234');
    actual = await textOf(driver, '#error-msg');
    await h.screenshot(driver, 'TC-17_unknown_username');
    record('TC-17', 'Login with unregistered username', 'Error "Invalid username or password", stay on login page', actual, actual === 'Invalid username or password');

    // ---------- State transition: account lock ----------
    const msgs = [];
    for (let i = 1; i <= 3; i++) {
      await h.login(driver, 'lock_test', 'Wrong@000');
      msgs.push(await textOf(driver, '#error-msg'));
    }
    await h.login(driver, 'lock_test', 'Lock@1234'); // correct password after lock
    msgs.push(await textOf(driver, '#error-msg'));
    await h.screenshot(driver, 'TC-11_account_locked');
    actual = msgs.map((m, i) => `Attempt ${i + 1}: ${m}`).join(' / ');
    record(
      'TC-11',
      '3 wrong passwords then correct password',
      'S0->S1->S2->Locked. 4th attempt with correct password still shows "Account is locked"',
      actual,
      msgs[0].includes('2 attempt') && msgs[1].includes('1 attempt') && msgs[2].includes('locked') && msgs[3].includes('locked')
    );

    await h.login(driver, 'demo_user', 'Wrong@999');
    const first = await textOf(driver, '#error-msg');
    await h.login(driver, 'demo_user', 'Demo@1234');
    await driver.wait(until.urlContains('/dashboard'), h.WAIT);
    const welcome = await textOf(driver, '#welcome');
    await h.screenshot(driver, 'TC-12_fail_then_success');
    record('TC-12', 'One wrong password then correct password', 'S0->S1->Logged In, counter reset', `Attempt 1: ${first} / Attempt 2: ${welcome}`, welcome.includes('Welcome, demo_user'));

    // ---------- Scenario based: full task workflow (already logged in as demo_user) ----------
    const steps = [];
    let ok = true;
    try {
      await driver.findElement(By.id('addTaskLink')).click();
      await h.type(driver, By.id('title'), 'Prepare JMeter slides');
      await driver.findElement(By.css('#priority option[value="High"]')).click();
      await h.type(driver, By.id('hours'), '3');
      await h.setDate(driver, 'dueDate', h.futureDate(4));
      await driver.findElement(By.id('saveTaskBtn')).click();
      steps.push('Add: ' + (await textOf(driver, '#success-msg')));
      await h.screenshot(driver, 'TC-13_step1_task_added');

      await h.type(driver, By.id('search'), 'JMeter');
      await driver.findElement(By.id('searchBtn')).click();
      await driver.wait(until.urlContains('q=JMeter'), h.WAIT);
      const rows = await driver.findElements(By.css('#taskTable .task-row'));
      steps.push(`Search: ${rows.length} row(s)`);
      ok = ok && rows.length === 1;

      await driver.findElement(By.css('#taskTable .done-btn')).click();
      steps.push('Done: ' + (await textOf(driver, '#success-msg')));
      await h.type(driver, By.id('search'), 'JMeter');
      await driver.findElement(By.id('searchBtn')).click();
      const status = await textOf(driver, '#taskTable .task-status');
      steps.push('Status now: ' + status);
      ok = ok && status === 'Done';
      await h.screenshot(driver, 'TC-13_step2_marked_done');

      await driver.findElement(By.css('#taskTable .delete-btn')).click();
      steps.push('Delete: ' + (await textOf(driver, '#success-msg')));
      await driver.get(h.BASE_URL + '/dashboard?q=JMeter');
      steps.push('Search again: ' + (await textOf(driver, '#no-results')));

      await driver.findElement(By.id('logoutLink')).click();
      await h.waitFor(driver, By.id('success-msg'));
      await driver.get(h.BASE_URL + '/dashboard');
      const after = await textOf(driver, '#success-msg');
      steps.push('Open dashboard after logout: ' + after);
      ok = ok && after.includes('Please login first');
      await h.screenshot(driver, 'TC-13_step3_after_logout');
    } catch (e) {
      ok = false;
      steps.push('Error: ' + e.message);
    }
    record('TC-13', 'Add -> search -> mark done -> delete -> logout', 'Every step works and dashboard is not accessible after logout', steps.join(' / '), ok);

    // ---------- Error guessing: title with only spaces ----------
    await h.login(driver, 'demo_user', 'Demo@1234');
    await driver.wait(until.urlContains('/dashboard'), h.WAIT);
    await driver.get(h.BASE_URL + '/tasks/new');
    await h.type(driver, By.id('title'), '      ');
    await h.type(driver, By.id('hours'), '2');
    await h.setDate(driver, 'dueDate', h.futureDate(2));
    await driver.findElement(By.id('saveTaskBtn')).click();
    actual = await textOf(driver, '#success-msg, #error-list');
    await h.screenshot(driver, 'TC-16_blank_title');
    record('TC-16', 'Add task with title of only spaces', 'Task not saved, error "Title must be 3-50 characters"', actual, actual.includes('Title must be 3-50 characters'));
  } finally {
    await driver.quit();
    h.log(`Task 3 remaining cases finished: ${passed} passed, ${failed} failed`);
  }
})();
