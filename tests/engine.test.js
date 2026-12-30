const E = require('./load-engine.js');
const assert = require('assert');
const total = G => G.players.reduce((s,p)=>s+p.stack,0) + E.potTotal(G);
const buys = G => G.players.reduce((s,p)=>s+p.buys*G.cfg.buyIn,0);
const id = (G,n)=>G.players.find(p=>p.name===n).id;
const toAct = G => E.P(G, G.hand.toAct).name;

// 5 players, buy-in 100, blinds 1/2
let G = E.newGame(['Ana','Ben','Cal','Dev','Eli'], {buyIn:100, sb:1, bb:2});
E.setAway(G, id(G,'Cal'), true);       // Cal steps away
E.startHand(G);                        // dealer Ana, SB Ben, BB Cal (away)
assert.equal(E.P(G,G.hand.dealer).name,'Ana');
assert.equal(E.P(G,G.hand.sb).name,'Ben');
assert.equal(E.P(G,G.hand.bb).name,'Cal');
assert.equal(E.P(G,id(G,'Cal')).stack, 98, 'away player posts BB');
assert.equal(toAct(G),'Dev');
E.act(G,'raise',6);                    // Dev raises to 6
assert.throws(()=>E.act(G,'raise',8), /Minimum is \$10/); // Eli min reraise is 10
E.act(G,'call');                       // Eli calls 6
E.act(G,'fold');                       // Ana folds
assert.equal(toAct(G),'Ben');
E.act(G,'call');                       // Ben calls 6 (adds 5)
// Cal away -> auto folded, round ends
assert.equal(G.hand.street,1,'flop');
assert.ok(G.hand.folded[id(G,'Cal')]);
assert.equal(E.potTotal(G), 6*3+2);
assert.equal(toAct(G),'Ben');          // first after dealer
assert.throws(()=>E.act(G,'call'), /Nothing to call/);
E.act(G,'check');
E.act(G,'raise',10);                   // Dev bets 10
assert.equal(G.hand.log.at(-1),'Dev bet $10');
E.act(G,'allin');                      // Eli all in 94
E.act(G,'fold');                       // Ben folds
assert.equal(toAct(G),'Dev');
assert.equal(E.legal(G).canRaise, false); assert.ok(E.legal(G).callIsAllIn);
E.act(G,'call');                       // Dev calls 94 total -> Dev all-in-ish? Dev had 94 -> calls 84 more -> 0
assert.equal(G.hand.stage,'showdown');
assert.ok(G.hand.runout);
assert.equal(total(G), buys(G));
const ps = E.pots(G);
assert.equal(ps.length,1);
assert.equal(ps[0].amt, 208);
E.award(G, [[id(G,'Eli')]]);
assert.equal(G.hand, null);
assert.equal(E.P(G,id(G,'Eli')).stack, 208);
assert.equal(E.P(G,id(G,'Dev')).stack, 0);
assert.equal(total(G), buys(G));
// rebuys: Dev busted
E.rebuy(G,id(G,'Dev')); assert.equal(E.P(G,id(G,'Dev')).stack,100);
assert.throws(()=>E.rebuy(G,id(G,'Dev')), /out of chips/);
// hand 2: dealer moves to Ben, SB Cal (away, posts), BB Dev
E.startHand(G);
assert.equal(E.P(G,G.hand.dealer).name,'Ben');
assert.equal(E.P(G,G.hand.sb).name,'Cal');
assert.equal(E.P(G,G.hand.bb).name,'Dev');
assert.equal(E.P(G,id(G,'Cal')).stack, 97);
assert.equal(toAct(G),'Eli');
E.act(G,'fold'); E.act(G,'fold'); E.act(G,'fold'); // Eli, Ana, Ben fold; Cal away auto folds -> Dev wins
assert.equal(G.hand, null);
assert.match(G.last.text, /Dev won \$3/);
assert.equal(total(G), buys(G));

// side pots: 3 players different stacks
let H = E.newGame(['A','B','C'], {buyIn:100, sb:1, bb:2});
H.players[0].stack=30; H.players[1].stack=60; H.players[2].stack=100;
E.startHand(H); // dealer A, SB B, BB C ; first to act A
assert.equal(toAct(H),'A');
E.act(H,'allin');        // A 30
E.act(H,'allin');        // B 60
E.act(H,'call');         // C calls 60
assert.equal(H.hand.stage,'showdown');
let pp = E.pots(H);
assert.deepEqual(pp.map(p=>p.amt),[90,60]);
assert.equal(pp[1].elig.length,2);
E.award(H,[[id(H,'A')],[id(H,'B'),id(H,'C')]]); // A wins main, B/C split side
assert.equal(E.P(H,id(H,'A')).stack,90);
assert.equal(E.P(H,id(H,'B')).stack,30);
assert.equal(E.P(H,id(H,'C')).stack,40+30);

// heads up: dealer is small blind and acts first preflop, BB acts first after
let Q = E.newGame(['X','Y'], {buyIn:50, sb:1, bb:2});
E.startHand(Q);
assert.equal(Q.hand.sb, Q.hand.dealer);
assert.equal(toAct(Q),'X');
E.act(Q,'call'); // X completes
assert.equal(toAct(Q),'Y'); // BB option
assert.equal(E.legal(Q).canCheck,true);
E.act(Q,'check');
assert.equal(Q.hand.street,1);
assert.equal(toAct(Q),'Y'); // BB first postflop
E.act(Q,'check'); E.act(Q,'check');
E.act(Q,'raise',2); E.act(Q,'raise',8); E.act(Q,'call');
E.act(Q,'check'); E.act(Q,'check');
assert.equal(Q.hand.stage,'showdown');
E.award(Q,[[Q.players[0].id, Q.players[1].id]]); // split
assert.equal(Q.players[0].stack+Q.players[1].stack,100);

// short all-in does not reopen raising
let S = E.newGame(['A','B','C','D'], {buyIn:100, sb:5, bb:10});
S.players[3].stack = 25; // D
E.startHand(S); // dealer A, SB B, BB C, first D
assert.equal(toAct(S),'D');
E.act(S,'call');                 // D calls 10
E.act(S,'raise',20);            // A raises to 20 (full raise, inc 10)
E.act(S,'fold');                 // B folds
E.act(S,'call');                 // C calls 20
assert.equal(toAct(S),'D');
E.act(S,'allin');                // D all in to 25 (short raise of 5)
assert.equal(toAct(S),'A');
assert.equal(E.legal(S).canRaise,false,'A cannot re-raise after short all-in');
E.act(S,'call'); E.act(S,'call');
assert.equal(S.hand.street,1);

// rebuy limit: 1 buy + 2 rebuys
let R = E.newGame(['A','B'], {buyIn:10, sb:1, bb:2});
const a = R.players[0];
a.stack=0; E.rebuy(R,a.id); a.stack=0; E.rebuy(R,a.id); a.stack=0;
assert.throws(()=>E.rebuy(R,a.id), /No buy-ins left/); E.grantExtra(R,a.id); E.rebuy(R,a.id); assert.equal(a.buys,4); assert.throws(()=>E.grantExtra(R,a.id), /already/); a.stack=0; assert.throws(()=>E.rebuy(R,a.id), /No buy-ins left/); let R2 = E.newGame(['A','B'], {buyIn:10, sb:1, bb:2, maxBuys:1}); R2.players[0].stack=0; assert.throws(()=>E.rebuy(R2,R2.players[0].id), /No buy-ins left/);
assert.equal(a.buys,4);
console.log('all tests passed');
