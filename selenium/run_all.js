// run_all.js - runs all selenium test scripts one after another and prints a summary
// Before running: reset the app database (npm run reset) and start the app (npm start)
const fs = require('fs');
const path = require('path');
const h = require('./helpers');

(async () => {
  // start fresh log files for every full run
  fs.rmSync(path.join(__dirname, 'logs', 'selenium_run_log.txt'), { force: true });
  fs.rmSync(path.join(__dirname, 'logs', 'selenium_results.csv'), { force: true });
  h.log('Selenium run started on ' + h.BASE_URL);

  const suites = [require('./login_test'), require('./add_task_bva_test'), require('./search_test')];
  let passed = 0;
  let failed = 0;
  for (const suite of suites) {
    const r = await suite();
    passed += r.passed;
    failed += r.failed;
  }
  h.log(`TOTAL: ${passed + failed} test cases, ${passed} PASS, ${failed} FAIL`);
})();
