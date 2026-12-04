// 騎士カタン（都市と騎士 / Cities & Knights）強化学習スクリプト（2段階学習）：
// Stage 1: 騎士カタン自己対戦の盤面スナップショットから
//          専用勝利期待値モデル V_ck(s, p) = Linear + 2層残差MLP (22->24->1) を学習
// Stage 2: 連続報酬（12*勝利 + 最終VP + 順位ボーナス − 運WPA補正）による進化学習で
//          騎士カタン最強ボット重み（都市開発優先度・蛮族防衛・騎士育成・城壁ライン等）を学習
const fs = require('fs');
const path = require('path');
const { CatanGame } = require('../server/game/engine');
const { stepBot, DEFAULT_WEIGHTS } = require('../server/game/bot');
const {
  CK_FEATURE_NAMES,
  DEFAULT_CK_VALUE_WEIGHTS,
  extractPlayerFeatures,
  featuresToVec,
  setGlobalCkModel,
} = require('../server/game/value_model');
const FEATS = CK_FEATURE_NAMES;

const TOTAL_GAMES = Number(process.argv[2]) || 2000;
const WEIGHTS_PATH = path.join(__dirname, '..', 'server', 'game', 'bot_weights.json');

// 騎士カタン戦略分析用カウンター
const stats = {
  games: 0,
  setupCityTerrain: { wood: { p: 0, w: 0 }, brick: { p: 0, w: 0 }, sheep: { p: 0, w: 0 }, wheat: { p: 0, w: 0 }, ore: { p: 0, w: 0 } },
  lv3Reached: { science: { p: 0, w: 0 }, trade: { p: 0, w: 0 }, politics: { p: 0, w: 0 } },
  metroWon: { science: { p: 0, w: 0 }, trade: { p: 0, w: 0 }, politics: { p: 0, w: 0 }, any: { p: 0, w: 0 }, none: { p: 0, w: 0 } },
  defender: { yes: { p: 0, w: 0 }, no: { p: 0, w: 0 } },
  cityWall: { yes: { p: 0, w: 0, burst: 0 }, no: { p: 0, w: 0, burst: 0 } },
  longestRoad: { yes: { p: 0, w: 0 }, no: { p: 0, w: 0 } },
  winnerBreakdown: { settlements: 0, cities: 0, longestRoad: 0, metropolisVP: 0, defenderVP: 0, progressVP: 0, totalVP: 0, turns: 0 },
};

function recordGameAnalytics(game, setupCityTerrainsByPid) {
  stats.games += 1;
  const winnerId = game.winnerId;
  for (const p of game.players) {
    const win = p.id === winnerId ? 1 : 0;
    const initT = setupCityTerrainsByPid[p.id] || new Set();
    for (const tr of initT) {
      if (stats.setupCityTerrain[tr]) {
        stats.setupCityTerrain[tr].p += 1;
        stats.setupCityTerrain[tr].w += win;
      }
    }
    for (const tk of ['science', 'trade', 'politics']) {
      if ((p.cityTracks[tk] || 0) >= 3) {
        stats.lv3Reached[tk].p += 1;
        stats.lv3Reached[tk].w += win;
      }
    }
    let hasAnyMetro = false;
    for (const tk of ['science', 'trade', 'politics']) {
      if (game.ck.metropolis[tk]?.ownerId === p.id) {
        hasAnyMetro = true;
        stats.metroWon[tk].p += 1;
        stats.metroWon[tk].w += win;
      }
    }
    stats.metroWon[hasAnyMetro ? 'any' : 'none'].p += 1;
    stats.metroWon[hasAnyMetro ? 'any' : 'none'].w += win;

    const defKey = p.defenderVP > 0 ? 'yes' : 'no';
    stats.defender[defKey].p += 1;
    stats.defender[defKey].w += win;

    const wallKey = p.cityWalls > 0 ? 'yes' : 'no';
    stats.cityWall[wallKey].p += 1;
    stats.cityWall[wallKey].w += win;
    stats.cityWall[wallKey].burst += (p.luck.burstLostCards || 0);

    const lrKey = game.longestRoadHolder === p.id ? 'yes' : 'no';
    stats.longestRoad[lrKey].p += 1;
    stats.longestRoad[lrKey].w += win;

    if (win) {
      const vb = game.getVPBreakdown(p.id, true);
      stats.winnerBreakdown.settlements += vb.settlements;
      stats.winnerBreakdown.cities += vb.cities * 2;
      stats.winnerBreakdown.longestRoad += vb.longestRoad;
      stats.winnerBreakdown.metropolisVP += vb.metropolisVP;
      stats.winnerBreakdown.defenderVP += vb.defenderVP;
      stats.winnerBreakdown.progressVP += vb.progressVP;
      stats.winnerBreakdown.totalVP += vb.total;
      stats.winnerBreakdown.turns += game.turnNumber;
    }
  }
}

function captureInitialCityTerrains(game) {
  const map = {};
  for (const p of game.players) map[p.id] = new Set();
  for (const v of game.board.vertices) {
    if (v.owner && v.building === 'city') {
      for (const hid of v.hexIds) {
        const t = game.board.hexes[hid].terrain;
        if (t !== 'desert') map[v.owner].add(t);
      }
    }
  }
  return map;
}

function mutateCkWeights(base, scale = 0.24) {
  const w = { ...base };
  const intKeys = {
    bankTradeThreshold: [4, 8],
    ckBarbarianAlertPos: [1, 6],
    ckKnightDefenseTarget: [1, 4],
    ckWallHandThreshold: [4, 8],
    ckPromoteTarget: [1, 5],
  };
  for (const k of Object.keys(w)) {
    if (intKeys[k]) {
      const [lo, hi] = intKeys[k];
      w[k] = Math.max(lo, Math.min(hi, Math.round(w[k] + (Math.random() - 0.5) * 3)));
    } else {
      w[k] = Math.max(0.25, Math.round((w[k] * (1 + (Math.random() - 0.5) * 2 * scale)) * 100) / 100);
    }
  }
  return w;
}

// =============================================================================
// Stage 1: 騎士カタン盤面サンプル収集 ＆ 勝利期待値モデル V_ck(s) 学習
// =============================================================================
const VALUE_GAMES = Math.floor(TOTAL_GAMES * 0.45);
console.log(`⚔️ Stage 1 (騎士カタン): ${VALUE_GAMES}試合の盤面データから勝利期待値モデル V_ck(s) を学習中...`);

const samples = [];
let finishedValueGames = 0;

for (let g = 0; g < VALUE_GAMES; g++) {
  const game = new CatanGame([
    { id: 'c0', name: 'CK0', isBot: true },
    { id: 'c1', name: 'CK1', isBot: true },
    { id: 'c2', name: 'CK2', isBot: true },
    { id: 'c3', name: 'CK3', isBot: true },
  ], null, { mode: 'ck' });

  const gameSnaps = [];
  let lastTurnSnap = -1;
  let steps = 0;
  let initCities = null;
  while (game.phase !== 'finished' && steps < 6000) {
    if (!initCities && game.phase === 'pre_roll' && game.turnNumber === 1) {
      initCities = captureInitialCityTerrains(game);
    }
    if (game.phase === 'pre_roll' && game.turnNumber !== lastTurnSnap) {
      lastTurnSnap = game.turnNumber;
      gameSnaps.push(game.players.map((p) => extractPlayerFeatures(game, p)));
    }
    if (!stepBot(game)) break;
    steps++;
  }
  if (game.phase !== 'finished') continue;
  finishedValueGames++;
  recordGameAnalytics(game, initCities || {});
  const winnerIdx = game.players.findIndex((p) => p.id === game.winnerId);
  for (const snap of gameSnaps) {
    samples.push({ playerFeatures: snap, winnerIdx });
  }
}

// Linear Softmax 学習（騎士カタン専用31特徴量）
const theta = { ...DEFAULT_CK_VALUE_WEIGHTS };
const lr = 0.012;
const l2 = 0.002;
const epochs = 32;

for (let ep = 0; ep < epochs; ep++) {
  const grad = {};
  FEATS.forEach((k) => { grad[k] = 0; });
  let nll = 0;

  for (const s of samples) {
    const logits = s.playerFeatures.map((f) => {
      let z = 0;
      for (const k of FEATS) z += (f[k] || 0) * theta[k];
      return z;
    });
    const maxZ = Math.max(...logits);
    const exps = logits.map((z) => Math.exp(Math.max(-30, Math.min(30, z - maxZ))));
    const sumE = exps.reduce((a, b) => a + b, 0) || 1;
    const probs = exps.map((e) => e / sumE);
    nll -= Math.log(Math.max(1e-9, probs[s.winnerIdx]));

    for (let i = 0; i < 4; i++) {
      const diff = probs[i] - (i === s.winnerIdx ? 1 : 0);
      const f = s.playerFeatures[i];
      for (const k of FEATS) {
        grad[k] += diff * (f[k] || 0);
      }
    }
  }

  for (const k of FEATS) {
    theta[k] -= lr * (grad[k] / Math.max(1, samples.length) + l2 * theta[k]);
  }
  if (ep === epochs - 1) {
    console.log(`  ✓ V_ck(s) Linear学習完了（${FEATS.length}特徴量 / ${finishedValueGames}試合 / ${samples.length}盤面 / NLL=${(nll / Math.max(1, samples.length)).toFixed(3)}）`);
  }
}

const learnedCkValueWeights = {};
for (const k of FEATS) {
  learnedCkValueWeights[k] = Math.round(theta[k] * 1000) / 1000;
}

// Stage 1b: 2層残差ニューラルネット (36 -> 48 tanh -> 1)
//           AdamW + Cosine Annealing + Train/Val分割（検証ロス最小のベスト重みを自動採用）
const D = FEATS.length;
const H = 48;
const randInit = (s) => (Math.random() - 0.5) * 2 * s;
const mlp = {
  W1: Array.from({ length: H }, () => Array.from({ length: D }, () => randInit(0.14))),
  b1: new Array(H).fill(0),
  W2: Array.from({ length: H }, () => randInit(0.08)),
  b2: 0,
};

// Adam モーメントバッファ
const mW1 = Array.from({ length: H }, () => new Array(D).fill(0));
const vW1 = Array.from({ length: H }, () => new Array(D).fill(0));
const mb1 = new Array(H).fill(0), vb1 = new Array(H).fill(0);
const mW2 = new Array(H).fill(0), vW2 = new Array(H).fill(0);
let mb2 = 0, vb2 = 0;

const allNnSamples = samples.map((s) => ({
  winnerIdx: s.winnerIdx,
  linLogits: s.playerFeatures.map((f) => {
    let z = 0;
    for (const k of FEATS) z += (f[k] || 0) * learnedCkValueWeights[k];
    return z;
  }),
  vecs: s.playerFeatures.map((f) => featuresToVec(f, FEATS)),
}));

// シャッフルして 85% Train / 15% Val に分割（過学習防止）
for (let i = allNnSamples.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  [allNnSamples[i], allNnSamples[j]] = [allNnSamples[j], allNnSamples[i]];
}
const valSplit = Math.floor(allNnSamples.length * 0.85);
const trainSamples = allNnSamples.slice(0, valSplit);
const valSamples = allNnSamples.slice(valSplit);

function evalNll(dataset, model) {
  let loss = 0;
  for (const s of dataset) {
    const logits = [];
    for (let i = 0; i < 4; i++) {
      const v = s.vecs[i];
      let zNn = model.b2;
      for (let h = 0; h < H; h++) {
        let pre = model.b1[h];
        const row = model.W1[h];
        for (let j = 0; j < D; j++) pre += row[j] * v[j];
        zNn += model.W2[h] * Math.tanh(pre);
      }
      logits.push(s.linLogits[i] + zNn);
    }
    const maxZ = Math.max(...logits);
    const exps = logits.map((z) => Math.exp(Math.max(-30, Math.min(30, z - maxZ))));
    const sumE = exps.reduce((a, b) => a + b, 0) || 1;
    loss -= Math.log(Math.max(1e-9, exps[s.winnerIdx] / sumE));
  }
  return loss / Math.max(1, dataset.length);
}

console.log(`🧠 Stage 1b (騎士カタン): 2層残差MLP (${D}→${H}→1) を AdamW + Cosine LR で学習中 (Train=${trainSamples.length} / Val=${valSamples.length})...`);
const nnEpochs = 65;
const baseLr = 0.008;
const weightDecay = 0.004;
const batchSize = 128;
const beta1 = 0.9, beta2 = 0.999, eps = 1e-8;
let adamStep = 0;
let bestValNll = Infinity;
let bestMlpSnap = null;

for (let ep = 0; ep < nnEpochs; ep++) {
  // エポックごとに訓練データをシャッフル
  for (let i = trainSamples.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [trainSamples[i], trainSamples[j]] = [trainSamples[j], trainSamples[i]];
  }
  // Cosine Annealing 学習率
  const curLr = baseLr * (0.1 + 0.9 * 0.5 * (1 + Math.cos(Math.PI * ep / nnEpochs)));

  for (let start = 0; start < trainSamples.length; start += batchSize) {
    const end = Math.min(trainSamples.length, start + batchSize);
    const bs = end - start;
    const gW1 = Array.from({ length: H }, () => new Array(D).fill(0));
    const gb1 = new Array(H).fill(0);
    const gW2 = new Array(H).fill(0);
    let gb2 = 0;

    for (let idx = start; idx < end; idx++) {
      const s = trainSamples[idx];
      const hActs = [];
      const logits = [];
      for (let i = 0; i < 4; i++) {
        const v = s.vecs[i];
        const act = new Array(H);
        let zNn = mlp.b2;
        for (let h = 0; h < H; h++) {
          let pre = mlp.b1[h];
          const row = mlp.W1[h];
          for (let j = 0; j < D; j++) pre += row[j] * v[j];
          const a = Math.tanh(pre);
          act[h] = a;
          zNn += mlp.W2[h] * a;
        }
        hActs.push(act);
        logits.push(s.linLogits[i] + zNn);
      }

      const maxZ = Math.max(...logits);
      const exps = logits.map((z) => Math.exp(Math.max(-30, Math.min(30, z - maxZ))));
      const sumE = exps.reduce((a, b) => a + b, 0) || 1;
      const probs = exps.map((e) => e / sumE);

      for (let i = 0; i < 4; i++) {
        const diff = probs[i] - (i === s.winnerIdx ? 1 : 0);
        const v = s.vecs[i];
        const act = hActs[i];
        gb2 += diff;
        for (let h = 0; h < H; h++) {
          gW2[h] += diff * act[h];
          const dh = diff * mlp.W2[h] * (1 - act[h] * act[h]);
          gb1[h] += dh;
          const gRow = gW1[h];
          for (let j = 0; j < D; j++) gRow[j] += dh * v[j];
        }
      }
    }

    adamStep += 1;
    const bc1 = 1 - Math.pow(beta1, adamStep);
    const bc2 = 1 - Math.pow(beta2, adamStep);
    const invBs = 1 / bs;

    const gb2Avg = gb2 * invBs;
    mb2 = beta1 * mb2 + (1 - beta1) * gb2Avg;
    vb2 = beta2 * vb2 + (1 - beta2) * gb2Avg * gb2Avg;
    mlp.b2 -= curLr * (mb2 / bc1) / (Math.sqrt(vb2 / bc2) + eps);

    for (let h = 0; h < H; h++) {
      const g2 = gW2[h] * invBs + weightDecay * mlp.W2[h];
      mW2[h] = beta1 * mW2[h] + (1 - beta1) * g2;
      vW2[h] = beta2 * vW2[h] + (1 - beta2) * g2 * g2;
      mlp.W2[h] -= curLr * (mW2[h] / bc1) / (Math.sqrt(vW2[h] / bc2) + eps);

      const gb = gb1[h] * invBs;
      mb1[h] = beta1 * mb1[h] + (1 - beta1) * gb;
      vb1[h] = beta2 * vb1[h] + (1 - beta2) * gb * gb;
      mlp.b1[h] -= curLr * (mb1[h] / bc1) / (Math.sqrt(vb1[h] / bc2) + eps);

      const row = mlp.W1[h], gRow = gW1[h], mRow = mW1[h], vRow = vW1[h];
      for (let j = 0; j < D; j++) {
        const g1 = gRow[j] * invBs + weightDecay * row[j];
        mRow[j] = beta1 * mRow[j] + (1 - beta1) * g1;
        vRow[j] = beta2 * vRow[j] + (1 - beta2) * g1 * g1;
        row[j] -= curLr * (mRow[j] / bc1) / (Math.sqrt(vRow[j] / bc2) + eps);
      }
    }
  }

  const valNll = evalNll(valSamples, mlp);
  if (valNll < bestValNll) {
    bestValNll = valNll;
    bestMlpSnap = {
      W1: mlp.W1.map((r) => [...r]),
      b1: [...mlp.b1],
      W2: [...mlp.W2],
      b2: mlp.b2,
    };
  }
}

const finalMlp = bestMlpSnap || mlp;
const trainNllFinal = evalNll(trainSamples, finalMlp);
console.log(`  ✓ V_ck(s) AdamW 2層残差MLP (${D}→${H}→1) 学習完了（Train NLL=${trainNllFinal.toFixed(3)} / Best Val NLL=${bestValNll.toFixed(3)}）`);

const round3 = (x) => Math.round(x * 1000) / 1000;
const learnedCkMlp = {
  W1: finalMlp.W1.map((row) => row.map(round3)),
  b1: finalMlp.b1.map(round3),
  W2: finalMlp.W2.map(round3),
  b2: round3(finalMlp.b2),
};
setGlobalCkModel(learnedCkValueWeights, learnedCkMlp);

// =============================================================================
// Stage 2: 騎士カタン 進化的強化学習（5世代）
// =============================================================================
const GENERATIONS = 10;
const GAMES_PER_GEN = Math.floor((TOTAL_GAMES - VALUE_GAMES) / GENERATIONS);
console.log(`🤖 Stage 2 (騎士カタン): ${GENERATIONS}世代 × ${GAMES_PER_GEN}試合 を進化学習中...`);

let population = [
  { name: '科学・水道橋特化', w: { ...DEFAULT_WEIGHTS, ckSciencePriority: 2.0, ckTradePriority: 1.0, ckPoliticsPriority: 0.9, ckBarbarianAlertPos: 3, ckKnightDefenseTarget: 2, ckWallHandThreshold: 6, ckPromoteTarget: 3 } },
  { name: '商業・交易特化',   w: { ...DEFAULT_WEIGHTS, ckSciencePriority: 1.1, ckTradePriority: 2.0, ckPoliticsPriority: 0.9, ckBarbarianAlertPos: 4, ckKnightDefenseTarget: 2, ckWallHandThreshold: 5, ckPromoteTarget: 2 } },
  { name: '政治・強騎士特化', w: { ...DEFAULT_WEIGHTS, ckSciencePriority: 1.0, ckTradePriority: 1.0, ckPoliticsPriority: 2.0, ckBarbarianAlertPos: 2, ckKnightDefenseTarget: 3, ckWallHandThreshold: 7, ckPromoteTarget: 4 } },
  { name: 'バランス型',       w: { ...DEFAULT_WEIGHTS } },
];

let champion = population[0];
let totalStage2Games = 0;

for (let gen = 1; gen <= GENERATIONS; gen++) {
  const fitnessSum = [0, 0, 0, 0];
  const vpSum = [0, 0, 0, 0];
  const winCnt = [0, 0, 0, 0];

  for (let g = 0; g < GAMES_PER_GEN; g++) {
    const defs = population.map((cand, i) => ({ id: `c${i}`, name: cand.name, isBot: true }));
    const wMap = Object.fromEntries(population.map((cand, i) => [`c${i}`, cand.w]));
    const game = new CatanGame(defs, null, { mode: 'ck' });

    let steps = 0;
    let initCities = null;
    while (game.phase !== 'finished' && steps < 6000) {
      if (!initCities && game.phase === 'pre_roll' && game.turnNumber === 1) {
        initCities = captureInitialCityTerrains(game);
      }
      if (!stepBot(game, wMap)) break;
      steps++;
    }
    if (game.phase !== 'finished') continue;
    totalStage2Games++;
    recordGameAnalytics(game, initCities || {});

    const sorted = [...game.players].sort((a, b) => game.calcVP(b.id, true) - game.calcVP(a.id, true));
    for (const p of game.players) {
      const idx = Number(p.id.slice(1));
      const isWin = p.id === game.winnerId;
      const vp = game.calcVP(p.id, true);
      const rank = sorted.findIndex((x) => x.id === p.id);
      const rankBonus = [3, 1.5, 0.5, 0][rank] || 0;
      const luckAdjust = -0.08 * (p.luck.wpaTotal || 0);
      fitnessSum[idx] += (isWin ? 12 : 0) + vp + rankBonus + luckAdjust;
      vpSum[idx] += vp;
      if (isWin) winCnt[idx] += 1;
    }
  }

  const ranked = [0, 1, 2, 3].sort((a, b) => fitnessSum[b] - fitnessSum[a]);
  const top1 = population[ranked[0]];
  const top2 = population[ranked[1]];
  champion = top1;
  console.log(`  第${gen}世代: 1位=${top1.name} (平均VP=${(vpSum[ranked[0]] / GAMES_PER_GEN).toFixed(2)}, 勝=${winCnt[ranked[0]]}) / 2位=${top2.name} (平均VP=${(vpSum[ranked[1]] / GAMES_PER_GEN).toFixed(2)})`);

  population = [
    { name: `CK-Gen${gen}-Champ`, w: { ...top1.w } },
    { name: `CK-Gen${gen}-Runner`, w: { ...top2.w } },
    { name: `CK-Gen${gen}-MutA`, w: mutateCkWeights(top1.w, 0.18) },
    { name: `CK-Gen${gen}-MutB`, w: mutateCkWeights(top1.w, 0.30) },
  ];
}

// 既存の bot_weights.json に騎士カタン学習結果をマージ保存（通常カタン重みは温存）
let existing = {};
try {
  existing = JSON.parse(fs.readFileSync(WEIGHTS_PATH, 'utf8'));
} catch {
  existing = {};
}

const pct = (w, p) => (p ? +((w / p) * 100).toFixed(1) : 0);
const avg = (s, n) => (n ? +(s / n).toFixed(2) : 0);

const ckAnalytics = {
  totalGamesAnalyzed: stats.games,
  avgTurnsToWin: avg(stats.winnerBreakdown.turns, stats.games),
  setupCityTerrainWinRate: Object.fromEntries(
    Object.entries(stats.setupCityTerrain).map(([k, v]) => [k, { winRate: pct(v.w, v.p), samples: v.p }])
  ),
  lv3TrackWinRate: Object.fromEntries(
    Object.entries(stats.lv3Reached).map(([k, v]) => [k, { winRate: pct(v.w, v.p), samples: v.p }])
  ),
  metropolisWinRate: Object.fromEntries(
    Object.entries(stats.metroWon).map(([k, v]) => [k, { winRate: pct(v.w, v.p), samples: v.p }])
  ),
  defenderWinRate: {
    withDefenderVP: pct(stats.defender.yes.w, stats.defender.yes.p),
    withoutDefenderVP: pct(stats.defender.no.w, stats.defender.no.p),
  },
  cityWallStats: {
    withWallWinRate: pct(stats.cityWall.yes.w, stats.cityWall.yes.p),
    withoutWallWinRate: pct(stats.cityWall.no.w, stats.cityWall.no.p),
    withWallAvgBurst: avg(stats.cityWall.yes.burst, stats.cityWall.yes.p),
    withoutWallAvgBurst: avg(stats.cityWall.no.burst, stats.cityWall.no.p),
  },
  longestRoadWinRate: {
    holder: pct(stats.longestRoad.yes.w, stats.longestRoad.yes.p),
    nonHolder: pct(stats.longestRoad.no.w, stats.longestRoad.no.p),
  },
  winnerAvgVPBreakdown: {
    settlements: avg(stats.winnerBreakdown.settlements, stats.games),
    cities: avg(stats.winnerBreakdown.cities, stats.games),
    metropolisVP: avg(stats.winnerBreakdown.metropolisVP, stats.games),
    longestRoad: avg(stats.winnerBreakdown.longestRoad, stats.games),
    defenderVP: avg(stats.winnerBreakdown.defenderVP, stats.games),
    progressVP: avg(stats.winnerBreakdown.progressVP, stats.games),
    totalVP: avg(stats.winnerBreakdown.totalVP, stats.games),
  },
};

const merged = {
  ...existing,
  ckTrainedAt: new Date().toISOString(),
  ckGamesSimulated: finishedValueGames + totalStage2Games,
  ckValueSamples: samples.length,
  ckWeights: champion.w,
  ckValueWeights: learnedCkValueWeights,
  ckMlpWeights: learnedCkMlp,
  ckAnalytics,
};

fs.writeFileSync(WEIGHTS_PATH, JSON.stringify(merged, null, 2), 'utf8');
console.log(`✅ 騎士カタンAI学習完了！(${merged.ckGamesSimulated}試合 / ${merged.ckValueSamples}盤面) → ${WEIGHTS_PATH}`);
console.log('学習済み 騎士カタン最強戦略重み:', champion.w);
console.log('📊 騎士カタン戦略分析データ:', JSON.stringify(ckAnalytics, null, 2));
