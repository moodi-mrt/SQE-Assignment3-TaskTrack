// login_test.js - automates TC-08 (valid login), TC-09 (wrong password), TC-10 (blank fields)
const h = require('./helpers');
const { By, until } = h;

async function runLoginTests() {
  const driver = await h.createDriver();
  let passed = 0;
  let failed = 0;
  h.log('===== Login tests started =====');
  try {
    // TC-08 positive: valid username + correct password
    {
      const expected = 'Dashboard opens with "Welcome, demo_user"';
      let actual;
      try {
        await h.login(driver, 'demo_user', 'Demo@1234');
        await driver.wait(until.urlContains('/dashboard'), h.WAIT);
        const welcome = await h.waitFor(driver, By.id('welcome'));
        actual = 'Dashboard opened, heading: ' + (await welcome.getText());
      } catch (e) {
        actual = 'Error: ' + e.message;
      }
      const ok = actual.includes('Welcome, demo_user');
      await h.screenshot(driver, 'TC-08_valid_login');
      h.saveResult('TC-08', 'Login with valid credentials', expected, actual, ok ? 'PASS' : 'FAIL');
      ok ? passed++ : failed++;
      // logout so next test starts from login page
      await driver.findElement(By.id('logoutLink')).click();
      await h.waitFor(driver, By.id('success-msg'));
    }

    // TC-09 negative: valid username + wrong password
    {
      const expected = 'Stay on login page with "Invalid username or password" message';
      let actual;
      try {
        await h.login(driver, 'demo_user', 'Wrong@123');
        const err = await h.waitFor(driver, By.id('error-msg'));
        actual = 'Error shown: ' + (await err.getText());
      } catch (e) {
        actual = 'Error: ' + e.message;
      }
      const url = await driver.getCurrentUrl();
      const ok = actual.includes('Invalid username or password') && !url.includes('/dashboard');
      await h.screenshot(driver, 'TC-09_wrong_password');
      h.saveResult('TC-09', 'Login with wrong password', expected, actual, ok ? 'PASS' : 'FAIL');
      ok ? passed++ : failed++;
    }

    // TC-10 negative: blank username and password
    {
      const expected = 'Message "Username and password are required"';
      let actual;
      try {
        await driver.get(h.BASE_URL + '/login');
        await h.waitFor(driver, By.id('loginBtn'));
        await driver.findElement(By.id('loginBtn')).click();
        const err = await h.waitFor(driver, By.id('error-msg'));
        actual = 'Error shown: ' + (await err.getText());
      } catch (e) {
        actual = 'Error: ' + e.message;
      }
      const ok = actual.includes('Username and password are required');
      await h.screenshot(driver, 'TC-10_blank_fields');
      h.saveResult('TC-10', 'Login with blank fields', expected, actual, ok ? 'PASS' : 'FAIL');
      ok ? passed++ : failed++;
    }
  } finally {
    await driver.quit();
    h.log(`Login tests finished: ${passed} passed, ${failed} failed`);
  }
  return { passed, failed };
}

module.exports = runLoginTests;
if (require.main === module) runLoginTests();
