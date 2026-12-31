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
    async click(s) { let el = typeof s === 'string' ? c.q(s) : s; if (!el) throw new Error(label + ' missing ' + s); for (let t = 0; el.disabled && t < 60; t++) { await sleep(50); if (typeof s === 'string' && c.q(s)) el = c.q(s); } if (el.disabled) throw new Error(label + ' disabled ' + s); el.click(); await sleep(120); },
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
  for (const c of [ana, ben, cal, dev]) await c.until(() => c.text().includes('Game 1 · since'), c.label + ' sees game 1 and start time');
  ok(ana.q('header.top img.logo')?.getAttribute('src') === 'icon-192.png' && siva.q('header.top img.logo'), 'PB logo in the app bar');
  ok([...ana.q('.pl.seat').getAttribute('style').matchAll(/clamp\(52px/g)].length === 1, 'seats kept inside the screen edge');
  ok(true, 'all phones show game number and start time');
  // Cal steps away himself
  await cal.click(cal.row('Cal')); await cal.click('#s-away');
  await siva.until(() => siva.row('Cal').textContent.includes('Away'), 'Siva sees Cal away');
  ok(!ana.q('#deal'), 'only coordinator deals');
  await siva.click('#deal'); // seats: Siva D, Ana SB, Ben BB, Cal, Dev
  for (const c of [ana, ben, cal, dev]) await c.until(() => c.text().includes('Pot $3'), c.label + ' sees pot $3');
  { const lg = ana.q('#logd'); ok(lg && lg.classList.contains('logtop') && lg.nextElementSibling.classList.contains('felt-wrap') && !lg.open, '"This hand so far" sits above the table at the top right, closed'); }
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
  // flop: nobody acts until the coordinator confirms the flop was dealt
  await siva.until(() => siva.q('#dealt'), 'coordinator asked to confirm the flop');
  ok(siva.who() === 'Flop dealt?' && !siva.q('#a-call'), 'coordinator sees "Flop dealt?" and no action buttons');
  await ana.until(() => ana.who() === 'Waiting for the flop', 'players wait for the flop');
  ok(!ana.q('#a-call'), 'first player to act cannot act before the flop is confirmed');
  await siva.click('#dealt');
  await siva.until(() => siva.q('.board.want .card.glow'), 'empty flop slots glow for the host');
  ok(!siva.q('.ranks') && !siva.q('#tap-board'), 'no forced card entry: no picker, no Enter button');
  ok(siva.w.document.querySelectorAll('.board .glow').length === 3, 'three slots glow on the flop');
  ok(!ana.q('.board.want'), 'players see no glow');
  ok(siva.w.__poker.R.game.hand.log.includes('Flop dealt'), 'confirmation logged in the hand');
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
  await siva.until(() => siva.q('#dealt'), 'confirm flop dealt');
  ok(!siva.q('#tap-board'), 'no enter prompt before the flop is confirmed');
  ok(!siva.q('#cap-board') && !siva.w.__camOpened, 'no camera button');
  await siva.click('#dealt'); await sleep(100);
  await siva.until(() => siva.q('.board.want'), 'board glows');
  await siva.click('#board-edit'); await sleep(100);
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
    if (siva.q('#dealt')) { ok(/^(Turn|River) dealt\?$/.test(siva.who()), 'asked: ' + siva.who()); await siva.click('#dealt'); continue; }
    if (siva.q('.board.want')) {
      ok(siva.w.document.querySelectorAll('.board .glow').length === 1, 'one slot glows for the ' + st);
      await siva.click('#board-edit');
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
  await siva.until(() => [...siva.w.document.querySelectorAll('[data-show]')].some(b => b.textContent === "Enter Siva's cards"), 'enter prompt for each player');
  ok([...siva.w.document.querySelectorAll('[data-show]')].some(b => b.textContent === "Change Ben's cards"), 'Ben already entered his');
  for (const [n, cs] of [['Siva', ['Ks', 'Kh']], ['Ana', ['Qc', 'Jc']], ['Dev', ['7s', '7d']]]) {
    await siva.until(() => [...siva.w.document.querySelectorAll('[data-show]')].find(b => b.textContent === `Enter ${n}'s cards`), 'enter btn ' + n);
    await siva.click([...siva.w.document.querySelectorAll('[data-show]')].find(b => b.textContent === `Enter ${n}'s cards`)); await sleep(80);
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
  ok(host.who()?.startsWith('Action on') && host.q('#actd') && !host.q('#actd').open, 'host sees a folded "Action on" line for players');
  host.q('#actd').open = true; host.q('#actd').dispatchEvent(new host.w.Event('toggle')); await sleep(50);
  ok(host.q('#actd').open && host.q('#a-fold'), 'tapping it opens the action buttons');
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
  // ---- older room format (before Jan 1 2027): undo kept as one text list; a game mid-way ----
  {
    const cur = db.dump().rooms.main; // copy the live test game into an old-format room
    const st = JSON.parse(cur.state); delete st._sv; st._rev = 1;
    const undoList = Object.keys(cur.undo || {}).sort().map(k => cur.undo[k]).map(x => { const o = JSON.parse(x); if (o) delete o._sv; return JSON.stringify(o); });
    ok(undoList.length >= 2, 'old-format room has undo history (' + undoList.length + ')');
    await fetch(URLDB + '/rooms/r4.json', { method: 'PUT', body: JSON.stringify({ rev: 1, state: JSON.stringify(st), undo: JSON.stringify(undoList) }) });
    const stacks = JSON.stringify(st.game.players.map(p => [p.name, p.stack]));
    const co4 = client('co4', { room: 'r4', store: { 'pokerRoom.coord.r4': '1', 'pokerRoom.me.r4': 'Siva' } });
    const pl4 = client('pl4', { room: 'r4', store: { 'pokerRoom.me.r4': 'Ana' } });
    try { await co4.until(() => co4.q('.pl'), 'old room opens on new page'); } catch (e) { console.log('CO4', co4.text().slice(0, 300)); throw e; }
    await pl4.until(() => pl4.q('.pl'), 'player opens old room');
    ok(JSON.stringify(co4.w.__poker.R.game.players.map(p => [p.name, p.stack])) === stacks, 'stacks read correctly from old room');
    await co4.until(() => !co4.q('#undo').disabled, 'undo history counted from old room');
    const before = db.stats();
    await co4.click('#deal');
    const writeSt = await (async () => { await co4.until(() => typeof db.dump().rooms.r4.undo === 'object', 'undo moved to separate entries'); return db.dump().rooms.r4; })();
    ok(db.stats().puts === before.puts + 1, 'first save converts the room once (one full write)');
    ok(JSON.parse(writeSt.state)._sv === 3 && Object.keys(writeSt.undo).length <= 20, 'room now in new format, undo kept to 20');
    { const ks = Object.keys(writeSt.undo).sort(); const prev = JSON.parse(writeSt.undo[ks.at(-1)]);
      ok(JSON.stringify(prev.game.players.map(p => [p.name, p.stack])) === stacks && JSON.parse(writeSt.state).game.hand, 'no stacks lost in the move; hand dealt on top'); }
    const b2 = db.stats();
    await co4.click('#undo');
    await co4.until(() => db.stats().writes > b2.writes, 'undo saved');
    ok(db.stats().puts === b2.puts && db.stats().patches > b2.patches, 'later saves are small updates');
    await pl4.until(() => JSON.stringify(pl4.w.__poker.R.game.players.map(p => [p.name, p.stack])) === stacks, 'player phone in step after undo');
    const room = db.dump().rooms.r4;
    ok(room.rev === JSON.parse(room.state)._rev, 'save number matches the state');
    [co4, pl4].forEach(c => c.close());
  }
  // ---- actions queued ahead of a turn, and co-hosts ----
  {
    const h5 = client('h5', { room: 'r5' });
    await h5.until(() => h5.q('#sr-name'), 'r5 setup');
    h5.q('#sr').dispatchEvent(new h5.w.Event('submit', { cancelable: true }));
    await h5.until(() => h5.q('#newname'), 'r5 lobby');
    for (const n of ['amy', 'bob', 'cat']) { h5.q('#newname').value = n; h5.q('#addf').dispatchEvent(new h5.w.Event('submit', { cancelable: true })); await h5.until(() => h5.q(`[data-n="${n}"]`), 'r5 add ' + n); }
    await h5.click('#start'); await h5.click('#deal');
    const ph = {};
    for (const n of ['amy', 'bob', 'cat']) { ph[n] = client('p5' + n, { room: 'r5', store: { 'pokerRoom.me.r5': n } }); }
    for (const n in ph) await ph[n].until(() => ph[n].q('.pl'), n + ' at r5 table');
    const H5 = () => h5.w.__poker.R.game.hand;
    const first = h5.w.__poker.R.game.players.find(p => p.id === H5().toAct).name;
    const others = ['amy', 'bob', 'cat'].filter(n => n !== first);
    const nameOf = id => h5.w.__poker.R.game.players.find(p => p.id === id).name;
    const sbN = nameOf(H5().sb), bbN = nameOf(H5().bb);
    ok(first !== sbN && first !== bbN, 'three-handed: dealer acts first pre-flop');
    // small blind queues Call $1, big blind queues Check, while the dealer is still to act
    await ph[sbN].until(() => ph[sbN].q('[data-pre="call"]'), 'SB sees queue chips');
    ok(ph[sbN].q('[data-pre="call"]').textContent === 'Call $1' && ph[sbN].q('[data-pre="cf"]') && ph[sbN].q('[data-pre="fold"]'), 'chips: Check/Fold, Call $1, Fold');
    await ph[sbN].click('[data-pre="call"]');
    await ph[sbN].until(() => ph[sbN].q('[data-pre="call"].on'), 'SB call queued');
    await ph[sbN].click('[data-pre="call"]');
    await ph[sbN].until(() => !ph[sbN].q('[data-pre="call"].on'), 'tap again cancels');
    await ph[sbN].click('[data-pre="call"]');
    await ph[bbN].until(() => ph[bbN].q('[data-pre="check"]'), 'BB sees Check chip');
    await ph[bbN].click('[data-pre="check"]');
    await ph[bbN].until(() => ph[bbN].q('[data-pre="check"].on'), 'BB check queued');
    ok(!ph[first].text().includes('Queued') && !h5.q('[data-pre]'), 'nobody else sees queued actions');
    await ph[first].until(() => ph[first].who() === 'Your turn', 'dealer turn');
    await ph[first].click('#a-call');
    await h5.until(() => h5.q('.street')?.textContent === 'Flop', 'queued call and check played at once: flop');
    const lg = h5.w.__poker.R.game.hand.log.join('|');
    ok(lg.includes(sbN + ' called $1') && lg.includes(bbN + ' checked'), 'queued actions logged as normal actions');
    // flop: queue during the dealt check; a bet cancels a queued check, Check/Fold folds
    await ph[bbN].until(() => ph[bbN].q('[data-pre="cf"]'), 'can queue while waiting for the flop');
    await ph[bbN].click('[data-pre="cf"]');
    await ph[first].click('[data-pre="check"]');
    await h5.click('#dealt');
    await ph[sbN].until(() => ph[sbN].who() === 'Your turn', 'SB first on flop');
    await ph[sbN].click('#a-raise'); ph[sbN].q('#r-v').value = '4'; ph[sbN].q('#r-v').dispatchEvent(new ph[sbN].w.Event('change')); await ph[sbN].click('#r-go');
    await ph[first].until(() => ph[first].who() === 'Your turn', 'dealer turn after the bet');
    ok(H5().folded[H5().order.find(id => nameOf(id) === bbN)], 'queued Check/Fold folded when facing a bet');
    ok(ph[first].text().includes('your queued check was cancelled'), 'queued check cancelled when the bet changed; told on their turn');
    await ph[first].click('#a-call');
    // co-host: host makes amy a co-host; amy's phone gets the host controls
    await h5.until(() => h5.q('#dealt'), 'turn dealt check'); await h5.click('#dealt');
    ok(!ph.amy.q('#undo'), 'amy has no host controls yet');
    await h5.click(h5.row('amy')); await h5.click('#s-host'); await h5.click('#ok');
    await ph.amy.until(() => ph.amy.q('#undo'), 'co-host gets undo');
    ok(ph.amy.text().includes('Action on') || ph.amy.who() === 'Your turn', 'co-host can act for others');
    await ph.amy.click('#menu'); ok(ph.amy.text().includes('co-host the game') && ph.amy.text().includes('Hosts: amy, the coordinator phone'), 'menu shows co-host and the host list'); ph.amy.w.document.querySelector('#layer').innerHTML = '';
    // remove: allowed while another host remains
    await h5.click(h5.row('amy')); ok(h5.q('#s-host').textContent === 'Remove as host', 'host can remove a co-host'); await h5.click('#s-host'); await h5.click('#ok');
    await ph.amy.until(() => !ph.amy.q('#undo'), 'removed co-host loses controls');
    // the last host can't be removed: make bob the only named host with no coordinator phone
    const room = db.dump().rooms.r5, st = JSON.parse(room.state); st.coordAs = 'bob'; st.hosts = ['bob']; st._rev = room.rev + 1;
    await fetch(URLDB + '/rooms/r5.json', { method: 'PATCH', body: JSON.stringify({ rev: room.rev + 1, state: JSON.stringify(st) }) });
    await ph.bob.until(() => ph.bob.q('#undo'), 'bob is host by name');
    await ph.bob.click(ph.bob.row('bob')); await ph.bob.click('#s-host'); await ph.bob.click('#ok'); await sleep(300);
    ok(JSON.parse(db.dump().rooms.r5.state).hosts.join() === 'bob' && ph.bob.q('#undo'), 'the last host cannot be removed');
    [h5, ...Object.values(ph)].forEach(c => c.close());
  }
  // ---- currency: host picks $ or ₹ before starting (display only) ----
  {
    const h6 = client('h6', { room: 'r6' });
    await h6.until(() => h6.q('#sr-name'), 'r6 setup');
    h6.q('#sr').dispatchEvent(new h6.w.Event('submit', { cancelable: true }));
    await h6.until(() => h6.q('#newname'), 'r6 lobby');
    for (const n of ['ravi', 'kiran']) { h6.q('#newname').value = n; h6.q('#addf').dispatchEvent(new h6.w.Event('submit', { cancelable: true })); await h6.until(() => h6.q(`[data-n="${n}"]`), 'r6 add ' + n); }
    ok(h6.q('[data-cur="$"]').classList.contains('on') && h6.q('[data-cur="₹"]') && h6.q('#start').textContent.endsWith('in $'), 'currency defaults to $ and the Start button names it');
    ok(h6.q('[data-cur="₹"]').textContent === '₹' && !h6.text().includes('INR') && !h6.text().includes('USD'), 'symbols only, no spelled names');
    await h6.click('[data-cur="₹"]');
    ok(h6.q('#start').textContent.endsWith('in ₹') && h6.q('[data-bl]').textContent.includes('₹'), 'host picks ₹; blinds presets show ₹');
    await h6.click('#start');
    const p6 = client('p6', { room: 'r6', store: { 'pokerRoom.me.r6': 'ravi' } });
    await p6.until(() => p6.q('.pl'), 'player at r6 table');
    await h6.until(() => h6.q('#deal'), 'r6 deal'); await h6.click('#deal');
    await p6.until(() => p6.text().includes('Pot ₹3'), 'pot in ₹ on the player phone');
    ok(!/\$\d/.test(p6.text()), 'no $ amounts anywhere on the player phone');
    ok(p6.q('#logd .log').textContent.includes('posted big blind ₹2'), 'hand log shows ₹');
    ok([...p6.w.document.querySelectorAll('.pl')].every(b => !b.getAttribute('aria-label').includes('$')), 'seat labels use ₹');
    // host switches back to $ from the menu mid-game
    await h6.click('#menu'); ok(h6.q('[data-mcur="₹"]').classList.contains('on'), 'menu shows current currency'); await h6.click('[data-mcur="$"]');
    await p6.until(() => p6.text().includes('Pot $3'), 'switch to $ mid-game reaches players');
    ok(JSON.parse(JSON.parse(db.dump().rooms.r6.state).game ? db.dump().rooms.r6.state : '{}').game.cfg.cur === '$', 'currency saved with the game');
    [h6, p6].forEach(c => c.close());
  }
  // end game: everyone sees summary
  await siva.click('#menu'); await siva.click('#m-end'); await siva.click('#ok');
  await ana.until(() => ana.text().includes('Game 1 summary'), 'players see final summary');
  await ana.until(() => ana.text().includes('Waiting for game 2'), 'lobby for game 2');
  ok(siva.text().includes('Game 2'), 'next game number is 2');
  ok(errors.length === 0, 'no script errors ' + errors.join(' | '));
  console.log('MULTI-DEVICE TEST PASSED', db.stats());
  [siva, ana, ben, cal, dev, dev2].forEach(c => c.close()); db.stop(); process.exit(0);
})().catch(e => { console.error(e.message, errors); process.exit(1); });
