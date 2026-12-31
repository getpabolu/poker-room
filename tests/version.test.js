// Every app update must bring up the reload bar: APP_VERSION in index.html must equal version.txt
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const m = html.match(/const APP_VERSION = '([^']+)'/);
const v = fs.readFileSync(path.join(__dirname, '..', 'version.txt'), 'utf8').trim();
if (!m) { console.error('FAIL: APP_VERSION not found in index.html'); process.exit(1); }
if (m[1] !== v) { console.error(`FAIL: APP_VERSION ${m[1]} does not match version.txt ${v}. Raise both on every release.`); process.exit(1); }
if (!/^\d{4}-\d{2}-\d{2}\.\d+$/.test(v)) { console.error('FAIL: version should look like 2027-01-01.2'); process.exit(1); }
console.log('version check passed (' + v + ')');
