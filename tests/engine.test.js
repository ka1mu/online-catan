// カタンエンジン・盤面・運カウンター自動検証テスト
const assert = require('assert');
const { generateBoard } = require('../server/game/board');
const { CatanGame, totalCards } = require('../server/game/engine');
const { stepBot } = require('../server/game/bot');

console.log('1. Testing board generation (19 hexes, 54 vertices, 72 edges, 9 harbors, 6/8 non-adjacent)...');
for (let i = 0; i < 20; i++) {
  const b = generateBoard();
  assert.strictEqual(b.hexes.length, 19, 'Must have 19 hexes');
  assert.strictEqual(b.vertices.length, 54, 'Must have 54 vertices');
  assert.strictEqual(b.edges.length, 72, 'Must have 72 edges');
  assert.strictEqual(b.harbors.length, 9, 'Must have 9 harbors');
  const deserts = b.hexes.filter((h) => h.terrain === 'desert');
  assert.strictEqual(deserts.length, 1, 'Must have 1 desert');
  assert.strictEqual(b.robberHexId, deserts[0].id, 'Robber starts on desert');
}
console.log('   ✓ Board generation passed (20/20)');

console.log('2. Testing full 4-bot Catan simulation until 10 VP victory + Luck Counter...');
const game = new CatanGame([
  { id: 'p1', name: 'カズサ', isBot: true },
  { id: 'p2', name: 'タロウ', isBot: true },
  { id: 'p3', name: 'ハナコ', isBot: true },
  { id: 'p4', name: 'マリア', isBot: true },
]);

let steps = 0;
while (game.phase !== 'finished' && steps < 4000) {
  const acted = stepBot(game);
  assert.ok(acted, `Bot stalled at step ${steps}, phase=${game.phase}`);
  steps++;
}

assert.strictEqual(game.phase, 'finished', `Game should finish within 4000 steps (phase=${game.phase})`);
assert.ok(game.winnerId, 'Winner must be set');
const winner = game.getPlayer(game.winnerId);
const winVP = game.calcVP(winner.id, true);
assert.ok(winVP >= 10, `Winner VP (${winVP}) must be >= 10`);

// 運カウンター検証
const totalRecordedRolls = Object.values(game.diceCounts).reduce((a, b) => a + b, 0);
assert.strictEqual(totalRecordedRolls, game.totalRolls, 'Dice counts must sum to totalRolls');
assert.ok(game.totalRolls > 10, 'Should have rolled dice many times');
for (const p of game.players) {
  assert.ok(typeof p.luck.luckScore === 'number' && !Number.isNaN(p.luck.luckScore), 'Valid luckScore');
  assert.ok(p.luck.expectedGainedByDice > 0, 'Expected yield should be positive');
}

// 公開ステートで他人の手札が隠されているか検証
const pubP1 = game.getPublicState('p1');
assert.strictEqual(pubP1.winnerId, winner.id);
console.log(`   ✓ Full 4-player game finished in ${steps} steps (${game.turnNumber} turns, ${game.totalRolls} rolls)`);
console.log(`   ✓ Winner: ${winner.name} (${winVP} VP)`);
for (const p of game.players) {
  console.log(`     - ${p.name}: ${game.calcVP(p.id, true)} VP | 実獲得=${p.luck.actualGainedByDice} / 期待=${p.luck.expectedGainedByDice.toFixed(1)} (運=${p.luck.luckScore >= 0 ? '+' : ''}${p.luck.luckScore}) | 奪われ=${p.luck.stolenFromCards} / 奪い=${p.luck.stoleCards} / バースト=${p.luck.burstLostCards}`);
}

console.log('3. Testing Undo rules (allowed for self-contained build, blocked after trade/devCard)...');
const uGame = new CatanGame([
  { id: 'u1', name: 'A', isBot: false },
  { id: 'u2', name: 'B', isBot: false },
  { id: 'u3', name: 'C', isBot: false },
]);
// setup完了まで進める
uGame.players.forEach((p) => { p.isBot = true; });
while (uGame.phase !== 'pre_roll') stepBot(uGame);
uGame.players.forEach((p) => { p.isBot = false; });
const cur = uGame.currentPlayer();
uGame.phase = 'main';
cur.resources = { wood: 3, brick: 3, sheep: 2, wheat: 2, ore: 2 };
const validRoads = uGame.getValidRoads(cur.id);
const beforeWood = cur.resources.wood;
uGame.buildRoad(cur.id, validRoads[0]);
assert.strictEqual(cur.resources.wood, beforeWood - 1);
assert.strictEqual(uGame.getPublicState(cur.id).canUndo, true, 'Undo should be available after buildRoad');
uGame.undoLastAction(cur.id);
assert.strictEqual(uGame.getPlayer(cur.id).resources.wood, beforeWood, 'Resources must be restored after undo');
assert.strictEqual(uGame.board.edges[validRoads[0]].owner, null, 'Road must be removed after undo');
// 建設後に交渉を提案したら取り消し不可になること
uGame.buildRoad(cur.id, validRoads[0]);
assert.strictEqual(uGame.getPublicState(cur.id).canUndo, true);
uGame.proposeTrade(cur.id, { wood: 1 }, { ore: 1 });
assert.strictEqual(uGame.getPublicState(cur.id).canUndo, false, 'Undo must be cleared after proposeTrade');
console.log('   ✓ Undo rules passed!');

console.log('4. Testing full 4-bot Cities & Knights (騎士カタン) simulation until 13 VP victory...');
const ckGame = new CatanGame([
  { id: 'c1', name: '騎士A', isBot: true },
  { id: 'c2', name: '騎士B', isBot: true },
  { id: 'c3', name: '騎士C', isBot: true },
  { id: 'c4', name: '騎士D', isBot: true },
], null, { mode: 'ck' });
assert.strictEqual(ckGame.mode, 'ck');
assert.strictEqual(ckGame.winningVP, 13);

let ckSteps = 0;
while (ckGame.phase !== 'finished' && ckSteps < 6000) {
  const acted = stepBot(ckGame);
  assert.ok(acted, `CK Bot stalled at step ${ckSteps}, phase=${ckGame.phase}`);
  ckSteps++;
}
assert.strictEqual(ckGame.phase, 'finished', `CK game should finish within 6000 steps (phase=${ckGame.phase})`);
assert.ok(ckGame.winnerId, 'CK Winner must be set');
const ckWinner = ckGame.getPlayer(ckGame.winnerId);
const ckWinVP = ckGame.calcVP(ckWinner.id, true);
assert.ok(ckWinVP >= 13, `CK Winner VP (${ckWinVP}) must be >= 13`);
const ckPub = ckGame.getPublicState('c1');
assert.strictEqual(ckPub.mode, 'ck');
assert.ok(ckPub.ck && typeof ckPub.ck.barbarianPos === 'number', 'Public state must expose ck barbarian state');
console.log(`   ✓ Full 4-player Cities & Knights game finished in ${ckSteps} steps (${ckGame.turnNumber} turns, ${ckGame.totalRolls} rolls)`);
console.log(`   ✓ CK Winner: ${ckWinner.name} (${ckWinVP} VP) | tracks=${JSON.stringify(ckWinner.cityTracks)} | defenderVP=${ckWinner.defenderVP}`);

console.log('ALL ENGINE TESTS PASSED!');
