// Pulls the game engine out of index.html so it can be tested in Node.
const fs = require('fs'), path = require('path'), vm = require('vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const a = html.indexOf('// ---- Poker engine'), b = html.indexOf('</script>', a);
const ctx = {}; vm.createContext(ctx);
vm.runInContext(html.slice(a, b) + '\nthis.Engine = Engine;', ctx);
module.exports = ctx.Engine;
