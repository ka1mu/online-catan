// カタン自己対戦ボット学習 ＆ 勝因・運分析スクリプト
// 使い方: node scripts/train_bot.js [ゲーム数(デフォルト240)]
const fs = require('fs');
const path = require('path');
const { CatanGame } = require('../server/game/engine');
const { stepBot, DEFAULT_WEIGHTS } = require('../server/game/bot');
const { DICE_PIPS } = require('../server/game/constants');

const TOTAL_GAMES = Number(process.argv[2]) || 240;
const WEIGHTS_OUT = path.join(__dirname, '..', 'server', 'game', 'bot_weights.json');

function mutateWeights(base, scale = 0.25) {
  const w = { ...base };
  for (const k of Object.keys(w)) {
    if (k === 'bankTradeThreshold') {
      w[k] = Math.max(4, Math.min(8, Math.round(w[k] + (Math.random() - 0.5) * 3)));
    } else {
      w[k] = Math.max(0.2, Math.round((w[k] * (1 + (Math.random() - 0.5) * 2 * scale)) * 100) / 100);
    }
  }
  return w;
}

// 4つのアーキタイプ（初期集団）＋進化
const archetypes = [
  { name: 'バランス型', w: { ...DEFAULT_WEIGHTS } },
  { name: '都市・鉄麦重視型', w: { ...DEFAULT_WEIGHTS, wheatOreWeight: 1.9, woodBrickWeight: 0.8, cityBonus: 13, devCardBonus: 7.5, bankTradeThreshold: 5 } },
  { name: '街道・拡張重視型', w: { ...DEFAULT_WEIGHTS, woodBrickWeight: 1.7, wheatOreWeight: 0.9, settlementBonus: 12, roadBonus: 6.5, bankTradeThreshold: 6 } },
  { name: '発展カード・騎士型', w: { ...DEFAULT_WEIGHTS, wheatOreWeight: 1.6, devCardBonus: 10.5, cityBonus: 9, bankTradeThreshold: 5 } },
];

// 統計集計
const stats = {
  gamesFinished: 0,
  totalTurns: 0,
  archetypeWins: {},
  archetypePlays: {},
  longestRoadWins: 0,
  largestArmyWins: 0,
  winnerCitiesSum: 0,
  loserCitiesSum: 0,
  winnerDevCardsSum: 0,
  loserDevCardsSum: 0,
  winnerInitPipsSum: 0,
  loserInitPipsSum: 0,
  winnerBurstSum: 0,
  loserBurstSum: 0,
  winnerStolenFromSum: 0,
  loserStolenFromSum: 0,
  luckBuckets: {
    high: { plays: 0, wins: 0 }, // 運スコア >= +5
    mid:  { plays: 0, wins: 0 }, // -5 < 運スコア < +5
    low:  { plays: 0, wins: 0 }, // 運スコア <= -5
  },
  seatWins: [0, 0, 0, 0],
};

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

// 進化的学習フェーズ（世代ごとに上位重みを残して変異）
let bestWeights = { ...archetypes[1].w };
let bestScore = -1;

console.log(`🤖 カタン自己対戦シミュレーション開始（全 ${TOTAL_GAMES} 試合）...`);

for (let gIdx = 0; gIdx < TOTAL_GAMES; gIdx++) {
  // 前半はアーキタイプ対決、後半は上位重みの変異対決
  const lineups = gIdx < TOTAL_GAMES * 0.6
    ? archetypes.map((a, i) => ({ id: `b${i}`, name: a.name, w: a.w }))
    : [
        { id: 'b0', name: '現チャンピオン', w: bestWeights },
        { id: 'b1', name: '変異A', w: mutateWeights(bestWeights, 0.2) },
        { id: 'b2', name: '変異B', w: mutateWeights(bestWeights, 0.35) },
        { id: 'b3', name: 'バランス基準', w: DEFAULT_WEIGHTS },
      ];

  const game = new CatanGame(lineups.map((l) => ({ id: l.id, name: l.name, isBot: true })));
  const wMap = Object.fromEntries(lineups.map((l) => [l.id, l.w]));

  let initPipsRecorded = false;
  const initPips = {};
  let steps = 0;
  while (game.phase !== 'finished' && steps < 4000) {
    if (!initPipsRecorded && game.phase === 'pre_roll') {
      initPipsRecorded = true;
      for (const p of game.players) initPips[p.id] = calcPlayerInitPips(game, p.id);
    }
    if (!stepBot(game, wMap)) break;
    steps++;
  }

  if (game.phase !== 'finished') continue;
  stats.gamesFinished += 1;
  stats.totalTurns += game.turnNumber;

  const winner = game.getPlayer(game.winnerId);
  stats.seatWins[winner.seatIndex] += 1;
  if (game.longestRoadHolder === winner.id) stats.longestRoadWins += 1;
  if (game.largestArmyHolder === winner.id) stats.largestArmyWins += 1;

  // 後半の進化チェック
  if (gIdx >= TOTAL_GAMES * 0.6) {
    const winW = wMap[winner.id];
    const winScore = game.calcVP(winner.id, true) - winner.luck.luckScore * 0.1;
    if (winScore > bestScore && winner.id !== 'b3') {
      bestScore = winScore;
      bestWeights = { ...winW };
    }
  }

  for (const p of game.players) {
    const isWin = p.id === winner.id;
    const vb = game.getVPBreakdown(p.id, true);
    stats.archetypePlays[p.name] = (stats.archetypePlays[p.name] || 0) + 1;
    if (isWin) stats.archetypeWins[p.name] = (stats.archetypeWins[p.name] || 0) + 1;

    if (isWin) {
      stats.winnerCitiesSum += vb.cities;
      stats.winnerDevCardsSum += p.devCards.length;
      stats.winnerInitPipsSum += initPips[p.id] || 0;
      stats.winnerBurstSum += p.luck.burstLostCards;
      stats.winnerStolenFromSum += p.luck.stolenFromCards;
    } else {
      stats.loserCitiesSum += vb.cities;
      stats.loserDevCardsSum += p.devCards.length;
      stats.loserInitPipsSum += initPips[p.id] || 0;
      stats.loserBurstSum += p.luck.burstLostCards;
      stats.loserStolenFromSum += p.luck.stolenFromCards;
    }

    const lk = p.luck.luckScore;
    const bucket = lk >= 5 ? stats.luckBuckets.high : (lk <= -5 ? stats.luckBuckets.low : stats.luckBuckets.mid);
    bucket.plays += 1;
    if (isWin) bucket.wins += 1;
  }
}

const n = stats.gamesFinished;
const lN = n * 3;
const pct = (a, b) => (b ? ((a / b) * 100).toFixed(1) : '0.0');

const report = {
  trainedAt: new Date().toISOString(),
  gamesSimulated: n,
  avgTurns: +(stats.totalTurns / n).toFixed(1),
  bestWeights,
  insights: {
    archetypeWinRates: Object.fromEntries(
      archetypes.map((a) => [a.name, `${pct(stats.archetypeWins[a.name] || 0, stats.archetypePlays[a.name] || 0)}%`])
    ),
    longestRoadWinShare: `${pct(stats.longestRoadWins, n)}%`,
    largestArmyWinShare: `${pct(stats.largestArmyWins, n)}%`,
    seatWinRates: stats.seatWins.map((w, i) => ({ seat: `${i + 1}番手`, winRate: `${pct(w, n)}%` })),
    avgCities: { winner: +(stats.winnerCitiesSum / n).toFixed(2), loser: +(stats.loserCitiesSum / lN).toFixed(2) },
    avgDevCards: { winner: +(stats.winnerDevCardsSum / n).toFixed(2), loser: +(stats.loserDevCardsSum / lN).toFixed(2) },
    avgInitPips: { winner: +(stats.winnerInitPipsSum / n).toFixed(1), loser: +(stats.loserInitPipsSum / lN).toFixed(1) },
    avgBurstLost: { winner: +(stats.winnerBurstSum / n).toFixed(1), loser: +(stats.loserBurstSum / lN).toFixed(1) },
    avgStolenFrom: { winner: +(stats.winnerStolenFromSum / n).toFixed(1), loser: +(stats.loserStolenFromSum / lN).toFixed(1) },
    luckWinRates: {
      '豪運(+5以上)': `${pct(stats.luckBuckets.high.wins, stats.luckBuckets.high.plays)}% (${stats.luckBuckets.high.wins}/${stats.luckBuckets.high.plays})`,
      '普通(-5〜+5)': `${pct(stats.luckBuckets.mid.wins, stats.luckBuckets.mid.plays)}% (${stats.luckBuckets.mid.wins}/${stats.luckBuckets.mid.plays})`,
      '不運(-5以下)': `${pct(stats.luckBuckets.low.wins, stats.luckBuckets.low.plays)}% (${stats.luckBuckets.low.wins}/${stats.luckBuckets.low.plays})`,
    },
  },
};

fs.writeFileSync(WEIGHTS_OUT, JSON.stringify(report, null, 2), 'utf8');
console.log(`✅ 学習完了！重みを保存: ${WEIGHTS_OUT}`);
console.log(JSON.stringify(report.insights, null, 2));
