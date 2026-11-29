const fs = require('fs');
const root = __dirname + '/../../';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function page(name, title, text) {
  const html = `<html><body style="margin:0;background:#fff"><div id="term" style="background:#1e1e1e;display:block">
<div style="background:#3a3a3a;color:#ddd;font:13px Arial;padding:6px 12px">Terminal: ~/SQE_Assignment3 &nbsp;&gt;&nbsp; ${esc(title)}</div>
<pre style="margin:0;padding:12px 14px;color:#e6e6e6;font:13px 'Liberation Mono',monospace;white-space:pre-wrap">${esc(text)}</pre></div></body></html>`;
  fs.writeFileSync(__dirname + '/' + name + '.html', html);
  return text.split('\n').length;
}
const sel = fs.readFileSync(root + 'selenium/logs/selenium_run_log.txt', 'utf8').split('\n');
const endIdx = sel.findIndex((l) => l.includes('TOTAL:'));
const out = {};
out.selenium = page('selenium_log', 'node selenium/run_all.js', '$ node selenium/run_all.js\n' + sel.slice(0, endIdx + 1).join('\n'));
out.unit = page('unit_tests', 'npm run test:unit', '$ npm run test:unit\n\n' + fs.readFileSync(__dirname + '/../unit_test_output.txt', 'utf8'));
const nm = fs.readFileSync(root + 'postman/results/newman_cli_output.txt', 'utf8');
const lines = nm.split('\n');
const mid = lines.findIndex((l) => l.startsWith('→ 06'));
out.newman1 = page('newman_part1', 'npm run test:api', '$ npm run test:api\n\n' + lines.slice(0, mid).join('\n'));
out.newman2 = page('newman_part2', 'npm run test:api (continued)', lines.slice(mid).join('\n'));
console.log(out);
