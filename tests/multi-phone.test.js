const { JSDOM, VirtualConsole } = require('jsdom');
const ES = require('eventsource');
const fs = require('fs');
const db = require('./mockdb.js');
const PORT = 5177, URLDB = 'http://localhost:' + PORT;
const html = fs.readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8').replace('<script src="config.js"></script>', `<script>window.POKER_DB=${JSON.stringify(URLDB)}</script>`);
const errors = [];
const sleep = ms => new Promise(r => setTimeout(r, ms));
function client(label, opts = {}) {
  const vc = new VirtualConsole(); vc.on('jsdomError', e => errors.push(label + ': ' + e.message));
  const store = Object.assign({}, opts.store || {});
  const dom = new JSDOM(html, { runScripts: 'dangerously', virtualConsole: vc, url: 'https://poker.test/' + (opts.room ? '?room=' + opts.room : ''), beforeParse(w) {
    w.fetch = (u, o) => fetch(u, o); w.EventSource = ES; w.__said = []; w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => {}; const oc = w.HTMLInputElement.prototype.click; w.HTMLInputElement.prototype.click = function () { if (this.type === 'file') { w.__camOpened = (w.__camOpened || 0) + 1; const f = new w.File(['x'], 'p.jpg', { type: 'image/jpeg' }); Object.defineProperty(this, 'files', { value: [f] }); setTimeout(() => this.dispatchEvent(new w.Event('change'))); } else oc.call(this); }; w.SpeechSynthesisUtterance = function (t) { this.text = t; }; w.speechSynthesis = { speak: u => w.__said.push(u.text), cancel() {} };
    Object.defineProperty(w, 'localStorage', { value: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => delete store[k] } });
  }});
  const w = dom.window, d = w.document;
  const c = {
    w, label,
    q: s => d.querySelector(s),
    text: () => (d.querySelector('#app')?.textContent || '') + (d.querySelector('#layer')?.textContent || ''),
    btn: t => [...d.querySelectorAll('button')].find(b => b.textContent.trim().startsWith(t)),
    row: n => [...d.querySelectorAll('.pl')].find(b => b.querySelector('.nm').textContent === n),
    stack: n => c.row(n).querySelector('.amt').firstChild.textContent,
    who: () => c.q('.who')?.textContent,
    async click(s) { const el = typeof s === 'string' ? c.q(s) : s; if (!el) throw new Error(label + ' missing ' + s); if (el.disabled) throw new Error(label + ' disabled ' + s); el.click(); await sleep(120); },
    async until(fn, m, ms = 3000) { const t = Date.now(); while (Date.now() - t < ms) { try { if (fn()) return; } catch (e) {} await sleep(40); } throw new Error(label + ' timed out: ' + m); },
    close() { w.close(); }
  };
  return c;
}

async function pickCards(c, cards) {
  for (const card of cards) {
    await c.click(c.q(`[data-r="${card[0]}"]`));
    const sb = c.q(`[data-s="${card[1]}"]`);
    if (sb && !sb.disabled) await c.click(sb);
  }
}
const ok = (v, m) => { if (!v) throw new Error('FAIL: ' + m); console.log('ok -', m); };
(async () => {
  await db.start(PORT);
  const siva = client('siva');
  await siva.until(() => siva.q('#sr-name'), 'setup screen');
  siva.q('#sr-name').value = 'Siva'; siva.q('#sr').dispatchEvent(new siva.w.Event('submit', { cancelable: true }));
  await siva.until(() => siva.q('#newname'), 'coordinator lobby');
  ok(siva.text().includes('Game 1'), 'room created, Siva is coordinator');
  for (const n of ['Ana', 'Ben', 'Cal', 'Dev']) {
    siva.q('#newname').value = n; siva.q('#addf').dispatchEvent(new siva.w.Event('submit', { cancelable: true }));
    await siva.until(() => siva.q(`[data-n="${n}"]`), 'added ' + n);
  }
  // players open the link and pick their names
  const ana = client('ana'), ben = client('ben'), cal = client('cal'), dev = client('dev');
  for (const [c, n] of [[ana, 'Ana'], [ben, 'Ben'], [cal, 'Cal'], [dev, 'Dev']]) {
    await c.until(() => c.q(`[data-me="${n}"]`), n + ' sees name buttons');
    await c.click(c.q(`[data-me="${n}"]`));
    await c.until(() => c.text().includes('Waiting for game 1'), n + ' waits');
  }
  ok(ana.q('[data-me]') === null, 'players identified by tapping names');
  ok(!ana.btn('Start game'), 'players cannot start a game');
  ok(siva.q('[data-mb="3"]').classList.contains('on'), 'buy-ins allowed defaults to 3');
  await siva.click(siva.q('[data-mb="2"]'));
  await siva.click('#start');
  for (const c of [ana, ben, cal, dev]) await c.until(() => c.text().includes('Game 1 · started'), c.label + ' sees game 1 and start time');
  ok(true, 'all phones show game number and start time');
  // Cal steps away himself
  await cal.click(cal.row('Cal')); await cal.click('#s-away');
  await siva.until(() => siva.row('Cal').textContent.includes('Away'), 'Siva sees Cal away');
  ok(!ana.q('#deal'), 'only coordinator deals');
  await siva.click('#deal'); // seats: Siva D, Ana SB, Ben BB, Cal, Dev
  for (const c of [ana, ben, cal, dev]) await c.until(() => c.text().includes('Pot $3'), c.label + ' sees pot $3');
  ok(siva.row('Siva').querySelector('.btn.d') && siva.row('Ana').querySelector('.btn.s') && siva.row('Ben').querySelector('.btn.b'), 'dealer and blinds marked');
  // Cal is away and is first to act -> auto folded; Dev to act
  await dev.until(() => dev.who() === 'Your turn', 'Dev gets his turn');
  ok(ana.who() === 'Waiting for Dev' && !ana.q('#a-fold'), 'others wait and cannot act for Dev');
  await dev.click('#a-raise'); dev.q('#r-v').value = '6'; dev.q('#r-v').dispatchEvent(new dev.w.Event('change')); await dev.click('#r-go');
  await siva.until(() => siva.who() === 'Your turn', 'Siva turn');
  ok(siva.stack('Dev') === '$94', 'raise synced to everyone');
  await siva.click('#a-fold');
  await ana.until(() => ana.who() === 'Your turn', 'Ana turn');
  await ana.click('#a-call');
  await ben.until(() => ben.who() === 'Your turn', 'Ben turn');
  // race: Ben and the coordinator both try to act for Ben at the same moment
  const b1 = ben.click('#a-call'); const b2 = siva.click(siva.q('#a-call')); await Promise.all([b1, b2]); await sleep(600);
  await ana.until(() => ana.q('.street')?.textContent === 'Flop', 'flop');
  ok(ana.text().includes('Pot $18'), 'only one of the two simultaneous calls counted (pot $18)');
  ok(db.stats().denied >= 1, 'database refused the stale write');
  // flop: Ana first
  await ana.until(() => ana.who() === 'Your turn', 'Ana first on flop');
  await ana.click('#a-call'); // check
  await ben.until(() => ben.who() === 'Your turn', 'Ben');
  await ben.click('#a-allin');
  await dev.until(() => dev.who() === 'Your turn', 'Dev');
  await dev.click('#a-fold');
  await ana.until(() => ana.who() === 'Your turn', 'Ana');
  await ana.click('#a-call'); // Ana calls all in
  await siva.until(() => siva.q('#pay'), 'showdown for coordinator');
  await ana.until(() => ana.text().includes('Siva will pay the winner'), 'players see showdown');
  await siva.click([...siva.w.document.querySelectorAll('[data-w]')].find(b => b.textContent === 'Ben'));
  await siva.click('#pay');
  await ana.until(() => ana.q('.lastres')?.textContent.includes('Ben won'), 'Ana sees result');
  ok(ana.stack('Ana') === '$0' && ana.stack('Ben') === '$206', 'Ben paid $206 on every phone');
  // coordinator undo then redo pay
  await siva.click('#undo');
  await ana.until(() => ana.text().includes('Siva will pay the winner'), 'undo synced');
  await siva.click([...siva.w.document.querySelectorAll('[data-w]')].find(b => b.textContent === 'Ben'));
  await siva.click('#pay');
  // rebuy Ana (coordinator)
  await siva.until(() => siva.row('Ana').textContent.includes('Out of chips'), 'Ana busted');
  await siva.click(siva.row('Ana')); ok(siva.q('#s-re').textContent.includes('1 left'), 'host chose 2 buy-ins: 1 left for Ana');
  ok(!siva.q('#s-extra'), 'no extra buy-in offered while she has one left'); await siva.click('#s-re');
  await ana.until(() => ana.stack('Ana') === '$100', 'Ana rebuy visible to Ana');
  await siva.click(siva.row('Ana')); ok(siva.text().includes('0 buy-ins left') && siva.q('#s-extra'), 'extra buy-in offered once she has none left');
  await siva.click('#s-extra'); await siva.click('#ok');
  await siva.until(() => siva.w.__poker.R.game.players.find(p => p.name === 'Ana').extra === 1, 'extra granted');
  await siva.click(siva.row('Ana')); ok(siva.text().includes('1 buy-in left') && !siva.q('#s-extra'), 'extra buy-in given once only'); await siva.click('#s-x');
  // hand 2: Ana deals, Ben SB, Cal (away) BB posts
  await siva.click('#deal');
  await cal.until(() => cal.stack('Cal') === '$98', 'away Cal posts big blind');
  // late joiner: a new phone for Dev mid-hand
  const dev2 = client('dev2');
  await dev2.until(() => dev2.q('[data-me="Dev"]'), 'dev2 names'); await dev2.click(dev2.q('[data-me="Dev"]'));
  await dev2.until(() => dev2.text().includes('Pot $3'), 'late joiner sees current hand');

  // ---- cards, best hand, read-aloud ----
  await siva.click('#menu'); await siva.click('#m-say');
  ok(siva.w.__said.includes('Announcements on'), 'coordinator turns on read-aloud');
  siva.w.__said.length = 0;
  // finish hand 2 quickly to a showdown: Dev acts first (UTG after Cal BB)
  await dev2.until(() => dev2.who() === 'Your turn', 'dev2 turn');
  await dev2.click('#a-call');
  await siva.until(() => siva.w.__said.some(t => /Dev called 2 dollars/.test(t)), 'coordinator phone reads Dev call aloud');
  ok(true, 'actions read aloud on coordinator phone');
  ok(!ana.w.__said.length, 'other phones stay quiet');
  await siva.until(() => siva.who() === 'Your turn', 'siva turn'); await siva.click('#a-call');
  await ana.until(() => ana.who() === 'Your turn', 'ana dealer'); await ana.click('#a-call');
  await ben.until(() => ben.who() === 'Your turn', 'ben sb'); await ben.click('#a-call');
  // Cal away -> folds; flop
  await siva.until(() => siva.q('.street')?.textContent === 'Flop', 'flop');
  ok(siva.q('#cap-board')?.textContent === 'Capture the flop', 'dealer prompted to capture the flop');
  ok(!ana.q('#cap-board'), 'players get no capture prompt');
  await siva.click('#cap-board'); await sleep(100);
  ok(siva.w.__camOpened === 1 && siva.q('img.snap'), 'camera opens and the photo shows above the card grid');
  ok(siva.q('.ranks') && !siva.q('.deck'), 'rank then suit picker shown');
  await pickCards(siva, ['As', 'Kd', '7h']);
  ok(!siva.q('.slots'), 'flop saved by itself after 6 taps');
  await ana.until(() => ana.q('.board .pc'), 'board cards reach players');
  ok(ana.q('.board').textContent.includes('A♠') && ana.q('.board').textContent.includes('K♦'), 'players see A♠ K♦ 7♥');
  // everyone checks down
  const order = () => [siva, ana, ben, dev2].find(c => c.who() === 'Your turn');
  for (let k = 0; k < 80; k++) {
    await sleep(250);
    const st = siva.q('.street')?.textContent; if (!siva.q('.street') || siva.who() === 'Showdown') break;
    if (k < 3) { const t = siva.text(); const i = t.indexOf('Tap the board'); console.log('CTX', k, st, JSON.stringify(t.slice(Math.max(0,i-120), i+60))); }
    if (siva.q('#tap-board')) {
      ok(/Capture the (turn|river)/.test(siva.q('#cap-board').textContent), 'prompt: ' + siva.q('#cap-board').textContent);
      await siva.click('#tap-board');
      const need = siva.w.__poker.R.game.hand.board.length === 3 ? ['2c'] : ['9s'];
      await pickCards(siva, need); continue;
    }
    const c = order(); if (k < 4) console.log('LOOP', k, st, c && c.label, siva.text().includes('Tap the board to enter the cards')); if (c && c !== dev) await c.click('#a-call');
  }
  if (siva.who() !== 'Showdown') console.log('DEBUG', siva.q('.street')?.textContent, '|', siva.who(), '|', siva.q('.dock').textContent.slice(0,200), '|', [siva,ana,ben,dev2].map(c=>c.label+':'+c.who()).join(','));
  await siva.until(() => siva.who() === 'Showdown', 'showdown');
  // Ben enters his own cards, coordinator enters the rest
  await ben.click([...ben.w.document.querySelectorAll('[data-show]')].find(b => b.textContent.includes('Ben')));
  ok(ben.q('[data-r="A"]') && !ben.q('[data-r="A"]').disabled, 'ace still open for Ben');
  await pickCards(ben, ['Ah', 'Ad']);
  await siva.until(() => [...siva.w.document.querySelectorAll('[data-cap]')].some(b => b.textContent === "Capture Siva's cards"), 'capture prompt for each player');
  ok(![...siva.w.document.querySelectorAll('[data-cap]')].some(b => b.textContent.includes('Ben')), 'no capture prompt for Ben, who already entered his');
  for (const [n, cs] of [['Siva', ['Ks', 'Kh']], ['Ana', ['Qc', 'Jc']], ['Dev', ['7s', '7d']]]) {
    await siva.until(() => [...siva.w.document.querySelectorAll('[data-cap]')].find(b => b.textContent.includes(n)), 'cap btn ' + n);
    await siva.click([...siva.w.document.querySelectorAll('[data-cap]')].find(b => b.textContent.includes(n))); await sleep(80);
    await pickCards(siva, cs);
  }
  ok(siva.w.__poker.R.game.hand.board.join() === 'As,Kd,7h,2c,9s', 'board saved as A♠ K♦ 7♥ 2♣ 9♠');
  await siva.until(() => siva.text().includes('Best hand'), 'best hand shown');
  ok(siva.q('.result').textContent.includes('Ben (Three aces)'), 'app picks Ben with three aces');
  await ana.until(() => ana.text().includes('Three aces'), 'players see hand names');
  await siva.click('#pay');
  await siva.until(() => siva.w.__said.some(t => /Ben won/.test(t)), 'result read aloud');
  ok(true, 'winner announced aloud');

  // ---- coordinator is a role, not a seat ----
  ok(!siva.text().includes('wed-game2'), 'no stray coordinator seat');
  const host = client('host', { room: 'r2' });
  await host.until(() => host.q('#sr-name'), 'r2 setup');
  host.q('#sr').dispatchEvent(new host.w.Event('submit', { cancelable: true })); // empty name: not playing
  await host.until(() => host.q('#newname'), 'r2 lobby');
  ok(host.text().includes('Running the game') && !host.q('[data-n]'), 'host not playing: no name in the player list');
  for (const n of ['rose', 'gali']) { host.q('#newname').value = n; host.q('#addf').dispatchEvent(new host.w.Event('submit', { cancelable: true })); await host.until(() => host.q(`[data-n="${n}"]`), 'r2 add ' + n); }
  await host.click('#start'); await host.click('#deal');
  await host.until(() => host.w.document.querySelectorAll('.seat').length === 2, 'two seats only');
  ok(host.who()?.startsWith('Acting for'), 'host acts for players without a seat of their own');
  const roseP = client('rosephone', { room: 'r2' });
  await roseP.until(() => roseP.q('#i-coord'), 'player phone offers I run the game');
  ok(![...roseP.w.document.querySelectorAll('[data-me]')].some(b => b.textContent.includes('Coordinator')), 'no coordinator name button');
  // legacy room: coordinator name was made a player; that phone picks who they really are
  const legacy = { v: 1, coord: 'wed-game2', roster: ['wed-game2', 'rose', 'gali'], cfg: { buyIn: 100, sb: 1, bb: 2 }, gameNo: 0, game: null, history: [], seats: [] };
  await fetch(URLDB + '/rooms/r3.json', { method: 'PUT', body: JSON.stringify({ rev: 1, state: JSON.stringify(legacy), undo: '[]' }) });
  const old = client('oldhost', { room: 'r3', store: { 'pokerRoom.me.r3': 'wed-game2' } });
  await old.until(() => old.text().includes('Are you playing too?'), 'legacy coordinator asked who they are');
  await old.click(old.q('[data-as="rose"]'));
  await old.until(() => old.text().includes('rose · running the game'), 'legacy coordinator now plays as rose');
  ok(true, 'old room fixed: coordinator plays as rose');
  [host, roseP, old].forEach(c => c.close());
  // end game: everyone sees summary
  await siva.click('#menu'); await siva.click('#m-end'); await siva.click('#ok');
  await ana.until(() => ana.text().includes('Game 1 summary'), 'players see final summary');
  await ana.until(() => ana.text().includes('Waiting for game 2'), 'lobby for game 2');
  ok(siva.text().includes('Game 2'), 'next game number is 2');
  ok(errors.length === 0, 'no script errors ' + errors.join(' | '));
  console.log('MULTI-DEVICE TEST PASSED', db.stats());
  [siva, ana, ben, cal, dev, dev2].forEach(c => c.close()); db.stop(); process.exit(0);
})().catch(e => { console.error(e.message, errors); process.exit(1); });
