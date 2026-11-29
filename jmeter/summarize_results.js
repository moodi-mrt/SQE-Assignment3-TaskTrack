// summarize_results.js - reads the two .jtl files and prints a comparison table
// (only the "GET /api/tasks" samples are counted, the setUp login request is ignored)
const fs = require('fs');
const path = require('path');

function pct(sorted, p) {
  const i = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, i)];
}

function summarize(file) {
  const lines = fs.readFileSync(file, 'utf8').trim().split('\n');
  const head = lines[0].split(',');
  const col = (n) => head.indexOf(n);
  const rows = lines.slice(1).map((l) => l.split(',')).filter((r) => r[col('label')] === 'GET /api/tasks');
  const times = rows.map((r) => Number(r[col('elapsed')])).sort((a, b) => a - b);
  const starts = rows.map((r) => Number(r[col('timeStamp')]));
  const ends = rows.map((r) => Number(r[col('timeStamp')]) + Number(r[col('elapsed')]));
  const durationSec = (Math.max(...ends) - Math.min(...starts)) / 1000;
  const errors = rows.filter((r) => r[col('success')] !== 'true').length;
  return {
    samples: rows.length,
    avg: (times.reduce((a, b) => a + b, 0) / times.length).toFixed(2),
    min: times[0],
    median: pct(times, 50),
    p90: pct(times, 90),
    p95: pct(times, 95),
    max: times[times.length - 1],
    throughput: (rows.length / durationSec).toFixed(1),
    errorPct: ((errors / rows.length) * 100).toFixed(2),
    durationSec: durationSec.toFixed(2),
  };
}

const out = {};
for (const u of [5, 20]) out[u + ' users'] = summarize(path.join(__dirname, 'results', `run_${u}_users.jtl`));
console.table(out);
fs.writeFileSync(path.join(__dirname, 'results', 'comparison_summary.json'), JSON.stringify(out, null, 2));
let csv = 'Users,Samples,Avg(ms),Min(ms),Median(ms),P90(ms),P95(ms),Max(ms),Throughput(req/s),Error%,Duration(s)\n';
for (const [k, s] of Object.entries(out)) {
  csv += [k.split(' ')[0], s.samples, s.avg, s.min, s.median, s.p90, s.p95, s.max, s.throughput, s.errorPct, s.durationSec].join(',') + '\n';
}
fs.writeFileSync(path.join(__dirname, 'results', 'comparison_summary.csv'), csv);
