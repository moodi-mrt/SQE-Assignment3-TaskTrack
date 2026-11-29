// captures report figures with headless chrome (full element screenshots)
const fs = require('fs');
const path = require('path');
const { Builder, By } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const src = __dirname;
const out = path.join(__dirname, '..', 'images');

(async () => {
  const o = new chrome.Options().addArguments('--headless=new', '--window-size=1200,1000', '--hide-scrollbars', '--force-device-scale-factor=1.5');
  const d = await new Builder().forBrowser('chrome').setChromeOptions(o).build();
  async function shot(file, name, width, css = 'body') {
    await d.manage().window().setRect({ width, height: 1000 });
    await d.get('file://' + file);
    await d.sleep(400);
    const el = await d.findElement(By.css(css));
    fs.writeFileSync(path.join(out, name + '.png'), await el.takeScreenshot(), 'base64');
    console.log('saved', name);
  }
  await shot(src + '/cfg.html', 'cfg', 700, 'svg');
  await shot(src + '/state.html', 'state_diagram', 880, 'svg');
  await shot(src + '/chart.html', 'jmeter_chart', 780, 'svg');
  for (const n of ['selenium_log', 'unit_tests', 'newman_part1', 'newman_part2']) await shot(src + '/' + n + '.html', n, 1150, '#term');
  for (const u of [5, 20]) {
    const f = path.resolve(__dirname, '../../jmeter/results/run_' + u + '_users_dashboard/index.html');
    await d.manage().window().setRect({ width: 1500, height: 1000 });
    await d.get('file://' + f);
    await d.sleep(1500);
    const el = await d.findElement(By.css('#statisticsTable'));
    await d.executeScript('arguments[0].scrollIntoView()', el);
    fs.writeFileSync(path.join(out, 'jmeter_stats_' + u + '_users.png'), await el.takeScreenshot(), 'base64');
    console.log('saved jmeter', u);
  }
  await d.quit();
})();
