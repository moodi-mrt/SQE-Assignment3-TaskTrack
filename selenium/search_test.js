// search_test.js - automates error guessing cases TC-14 (SQL injection text) and TC-15 ('%' wildcard)
const h = require('./helpers');
const { By, until } = h;

async function search(driver, text) {
  await h.type(driver, By.id('search'), text);
  await driver.findElement(By.id('searchBtn')).click();
  await driver.wait(until.urlContains('q='), h.WAIT);
  await driver.wait(until.elementLocated(By.css('#taskTable, #no-results')), h.WAIT);
  const rows = await driver.findElements(By.css('#taskTable .task-title'));
  const titles = [];
  for (const r of rows) titles.push(await r.getText());
  return titles;
}

async function runSearchTests() {
  const driver = await h.createDriver();
  let passed = 0;
  let failed = 0;
  h.log('===== Search (error guessing) tests started =====');
  try {
    await h.login(driver, 'demo_user', 'Demo@1234');
    await driver.wait(until.urlContains('/dashboard'), h.WAIT);

    // TC-14: SQL injection style input should not dump all tasks or crash
    {
      const expected = '"No tasks found." and no server error';
      let actual;
      try {
        const titles = await search(driver, "' OR '1'='1");
        actual = titles.length === 0 ? 'No tasks found. (0 rows)' : `${titles.length} rows shown`;
      } catch (e) {
        actual = 'Error: ' + e.message;
      }
      const ok = actual.startsWith('No tasks found');
      await h.screenshot(driver, 'TC-14_search_sql_injection');
      h.saveResult('TC-14', "Search with ' OR '1'='1", expected, actual, ok ? 'PASS' : 'FAIL');
      ok ? passed++ : failed++;
    }

    // TC-15: '%' should be searched as a normal character
    {
      const expected = 'Only 1 task shown: "Make 100% attendance sheet"';
      let actual;
      let titles = [];
      try {
        titles = await search(driver, '%');
        actual = `${titles.length} task(s) shown: ${titles.join(' | ')}`;
      } catch (e) {
        actual = 'Error: ' + e.message;
      }
      const ok = titles.length === 1 && titles[0] === 'Make 100% attendance sheet';
      await h.screenshot(driver, 'TC-15_search_percent');
      h.saveResult('TC-15', "Search with '%' character", expected, actual, ok ? 'PASS' : 'FAIL');
      ok ? passed++ : failed++;
    }
  } finally {
    await driver.quit();
    h.log(`Search tests finished: ${passed} passed, ${failed} failed`);
  }
  return { passed, failed };
}

module.exports = runSearchTests;
if (require.main === module) runSearchTests();
