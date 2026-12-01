// 強化版カタン 1,000試合 進化的自己対戦ボット学習 ＆ プラス行動分析スクリプト
// 使い方: node scripts/train_bot.js [ゲーム数(デフォルト1000)]
const fs = require('fs');
const path = require('path');
const { CatanGame } = require('../server/game/engine');
const { stepBot, DEFAULT_WEIGHTS } = require('../server/game/bot');
const { DICE_PIPS } = require('../server/game/constants');

const TOTAL_GAMES = Number(process.argv[2]) || 1000;
const WEIGHTS_OUT = path.join(__dirname, '..', 'server', 'game', 'bot_weights.json');

function mutateWeights(base, scale = 0.22) {
  const w = { ...base };
  for (const k of Object.keys(w)) {
    if (k === 'bankTradeThreshold') {
      w[k] = Math.max(4, Math.min(8, Math.round(w[k] + (Math.random() - 0.5) * 3)));
    } else {
      w[k] = Math.max(0.25, Math.round((w[k] * (1 + (Math.random() - 0.5) * 2 * scale)) * 100) / 100);
    }
  }
  return w;
}

function calcPlayerInitPips(game, pid) {
  let pips = 0;
  for (const v of game.board.vertices) {
    if (v.owner !== pid) continue;
    for (const hid of v.hexIds) {
      const h = game.board.hexes[hid];
      if (h.terrain !== 'desert' && h.number) pips += DICE_PIPS[h.number] || 0;
    }
  }
  return pips;
}

// 5世代 × 200試合 = 1,000試合の進化的トーナメント
const GENERATIONS = 5;
const GAMES_PER_GEN = Math.floor(TOTAL_GAMES / GENERATIONS);

let population = [
  { name: '都市・鉄麦重視', w: { ...DEFAULT_WEIGHTS, wheatOreWeight: 1.85, cityBonus: 14, devCardBonus: 8, bankTradeThreshold: 5 } },
  { name: 'バランス型', w: { ...DEFAULT_WEIGHTS } },
  { name: '騎士・発展特化', w: { ...DEFAULT_WEIGHTS, wheatOreWeight: 1.7, devCardBonus: 11, cityBonus: 11, bankTradeThreshold: 5 } },
  { name: '拡張・港重視', w: { ...DEFAULT_WEIGHTS, woodBrickWeight: 1.5, harborWeight: 2.0, settlementBonus: 12, roadBonus: 6 } },
];

const stats = {
  gamesFinished: 0,
  totalTurns: 0,
  longestRoadWins: 0,
  largestArmyWins: 0,
  twoPlusCitiesPlays: 0, twoPlusCitiesWins: 0,
  zeroCityPlays: 0, zeroCityWins: 0,
  fivePlusDevPlays: 0, fivePlusDevWins: 0,
  lowBurstPlays: 0, lowBurstWins: 0,
  highBurstPlays: 0, highBurstWins: 0,
  luckBuckets: {
    high: { plays: 0, wins: 0 },
    mid:  { plays: 0, wins: 0 },
    low:  { plays: 0, wins: 0 },
  },
  seatWins: [0, 0, 0, 0],
  winnerCitiesSum: 0, loserCitiesSum: 0,
  winnerDevSum: 0, loserDevSum: 0,
  winnerBurstSum: 0, loserBurstSum: 0,
};

let champion = population[0];
console.log(`🤖 カタン強化学習シミュレーション開始（全 ${GENERATIONS * GAMES_PER_GEN} 試合 / ${GENERATIONS}世代）...`);

for (let gen = 1; gen <= GENERATIONS; gen++) {
  const genWins = new Map(population.map((_, i) => [i, 0]));
  for (let g = 0; g < GAMES_PER_GEN; g++) {
    const defs = population.map((cand, i) => ({ id: `b${i}`, name: cand.name, isBot: true }));
    const wMap = Object.fromEntries(population.map((cand, i) => [`b${i}`, cand.w]));
    const game = new CatanGame(defs);

    let steps = 0;
    while (game.phase !== 'finished' && steps < 4000) {
      if (!stepBot(game, wMap)) break;
      steps++;
    }
    if (game.phase !== 'finished') continue;

    stats.gamesFinished += 1;
    stats.totalTurns += game.turnNumber;
    const winner = game.getPlayer(game.winnerId);
    const winIdx = Number(winner.id.slice(1));
    genWins.set(winIdx, (genWins.get(winIdx) || 0) + 1);

    stats.seatWins[winner.seatIndex] += 1;
    if (game.longestRoadHolder === winner.id) stats.longestRoadWins += 1;
    if (game.largestArmyHolder === winner.id) stats.largestArmyWins += 1;

    for (const p of game.players) {
      const isWin = p.id === winner.id;
      const vb = game.getVPBreakdown(p.id, true);
      if (isWin) {
        stats.winnerCitiesSum += vb.cities;
        stats.winnerDevSum += p.devCards.length;
        stats.winnerBurstSum += p.luck.burstLostCards;
      } else {
        stats.loserCitiesSum += vb.cities;
        stats.loserDevSum += p.devCards.length;
        stats.loserBurstSum += p.luck.burstLostCards;
      }

      if (vb.cities >= 2) { stats.twoPlusCitiesPlays++; if (isWin) stats.twoPlusCitiesWins++; }
      if (vb.cities === 0) { stats.zeroCityPlays++; if (isWin) stats.zeroCityWins++; }
      if (p.devCards.length >= 5) { stats.fivePlusDevPlays++; if (isWin) stats.fivePlusDevWins++; }
      if (p.luck.burstLostCards <= 6) { stats.lowBurstPlays++; if (isWin) stats.lowBurstWins++; }
      if (p.luck.burstLostCards >= 18) { stats.highBurstPlays++; if (isWin) stats.highBurstWins++; }

      const lk = p.luck.luckScore;
      const bucket = lk >= 5 ? stats.luckBuckets.high : (lk <= -5 ? stats.luckBuckets.low : stats.luckBuckets.mid);
      bucket.plays++;
      if (isWin) bucket.wins++;
    }
  }

  // 次世代へ進化：1位と2位を残し、1位の変異体2体を生成
  const ranked = [...genWins.entries()].sort((a, b) => b[1] - a[1]);
  const top1 = population[ranked[0][0]];
  const top2 = population[ranked[1][0]];
  champion = top1;
  console.log(`  第${gen}世代 完了: 1位=${top1.name}(${ranked[0][1]}勝/${GAMES_PER_GEN}) / 2位=${top2.name}(${ranked[1][1]}勝)`);

  population = [
    { name: `Gen${gen}-Champ`, w: { ...top1.w } },
    { name: `Gen${gen}-Runner`, w: { ...top2.w } },
    { name: `Gen${gen}-MutA`, w: mutateWeights(top1.w, 0.20) },
    { name: `Gen${gen}-MutB`, w: mutateWeights(top1.w, 0.35) },
  ];
}

const n = stats.gamesFinished;
const pct = (a, b) => (b ? +((a / b) * 100).toFixed(1) : 0);

const report = {
  trainedAt: new Date().toISOString(),
  gamesSimulated: n,
  avgTurns: +(stats.totalTurns / n).toFixed(1),
  bestWeights: champion.w,
  insights: {
    twoPlusCitiesWinRate: pct(stats.twoPlusCitiesWins, stats.twoPlusCitiesPlays),
    zeroCityWinRate: pct(stats.zeroCityWins, stats.zeroCityPlays),
    fivePlusDevWinRate: pct(stats.fivePlusDevWins, stats.fivePlusDevPlays),
    largestArmyWinShare: pct(stats.largestArmyWins, n),
    longestRoadWinShare: pct(stats.longestRoadWins, n),
    lowBurstWinRate: pct(stats.lowBurstWins, stats.lowBurstPlays),
    highBurstWinRate: pct(stats.highBurstWins, stats.highBurstPlays),
    avgCities: { winner: +(stats.winnerCitiesSum / n).toFixed(2), loser: +(stats.loserCitiesSum / (n * 3)).toFixed(2) },
    avgDevCards: { winner: +(stats.winnerDevSum / n).toFixed(2), loser: +(stats.loserDevSum / (n * 3)).toFixed(2) },
    luckWinRates: {
      high: pct(stats.luckBuckets.high.wins, stats.luckBuckets.high.plays),
      mid:  pct(stats.luckBuckets.mid.wins, stats.luckBuckets.mid.plays),
      low:  pct(stats.luckBuckets.low.wins, stats.luckBuckets.low.plays),
    },
  },
};

fs.writeFileSync(WEIGHTS_OUT, JSON.stringify(report, null, 2), 'utf8');
console.log(`✅ 1,000試合学習完了！保存先: ${WEIGHTS_OUT}`);
console.log(JSON.stringify(report.insights, null, 2));
