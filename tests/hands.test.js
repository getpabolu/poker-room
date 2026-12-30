const E = require('./load-engine.js'); const a = require('assert');
const n = c => E.handName(E.bestHand(c));
a.equal(n(['As','Ks','Qs','Js','Ts','2d','3c']), 'Royal flush');
a.equal(n(['Ah','2d','3c','4s','5h','Kd','Kc']), 'Straight, five high');
a.equal(n(['9h','9d','9c','4s','4h','Kd','2c']), 'Full house, nines full of fours');
a.equal(n(['9h','9d','4c','4s','Kh','Kd','2c']), 'Two pair, kings and nines');
a.equal(n(['2h','7h','9h','Jh','3h','Kd','Ac']), 'Flush, jack high');
a.equal(n(['2h','7d','9h','Jc','3s','Kd','Ac']), 'Ace high');
a.ok(E.cmpScore(E.bestHand(['Ah','Kd','2c','2s','7h','8d','9c']), E.bestHand(['Qh','Jd','2c','2s','7h','8d','9c'])) > 0, 'kicker');
// full flow: 3 players, showdown, board + shown cards -> suggested winners incl side pot
let G = E.newGame(['A','B','C'], {buyIn:100, sb:1, bb:2});
G.players[0].stack = 30;
E.startHand(G);
E.act(G,'allin'); E.act(G,'call'); E.act(G,'call'); // A all in 30, B, C call
a.equal(G.hand.street,1);
a.throws(()=>E.setBoard(G,['As','Kd','Qh','Jc']), /Only 3/);
E.setBoard(G,['2s','7d','9h']);
E.act(G,'check'); E.act(G,'raise',10); E.act(G,'call');
E.setBoard(G,['2s','7d','9h','Kc']);
E.act(G,'check'); E.act(G,'check');
E.setBoard(G,['2s','7d','9h','Kc','3d']);
E.act(G,'check'); E.act(G,'check');
a.equal(G.hand.stage,'showdown');
const [A,B,C] = G.players.map(p=>p.id);
E.setShown(G,A,['Ks','Kd']);   // three kings
a.throws(()=>E.setShown(G,B,['Ks','2h']), /already used/);
E.setShown(G,B,['9s','9d']);   // three nines
let s = E.suggest(G);
a.equal(s.pots[0].ready,false,'C not shown yet');
E.setShown(G,C,['Ah','Qc']);   // ace high
s = E.suggest(G);
a.deepEqual(s.pots[0].winners,[A]); a.deepEqual(s.pots[1].winners,[B]);
a.equal(s.hands[A].name,'Three kings');
E.award(G, s.pots.map(p=>p.winners));
a.equal(G.players[0].stack, 90);
console.log('evaluator tests passed');
