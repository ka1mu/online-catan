// カタン強化学習スクリプト（2段階学習）：
// Stage 1: 600試合（ボット間交換あり）の盤面スナップショットから
//          勝利期待値モデル V(s, p) = P(win | s) を Softmax 勾配降下法で学習
// Stage 2: 連続報酬（10*勝利 + 最終VP + 順位ボーナス − 運WPA補正）で
//          進化的自己対戦により最強ボット重みを学習
const fs = require('fs');
const path = require('path');
const { CatanGame, setValueWeights } = require('../server/game/engine');
const { stepBot, DEFAULT_WEIGHTS } = require('../server/game/bot');
const { FEATURE_NAMES, DEFAULT_VALUE_WEIGHTS, extractPlayerFeatures, featuresToVec, setGlobalMlp } = require('../server/game/value_model');

const TOTAL_GAMES = Number(process.argv[2]) || 600;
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

// =============================================================================
// Stage 1: 盤面サンプル収集 ＆ Softmax 勝利期待値モデル V_theta(s, p) 学習
// =============================================================================
const VALUE_GAMES = Math.floor(TOTAL_GAMES * 0.45);
console.log(`📊 Stage 1: ${VALUE_GAMES}試合の盤面データから勝利期待値モデル V(s) を学習中...`);

const samples = []; // [{ playerFeatures: [f0,f1,f2,f3], winnerIdx }]
let botTradesTotal = 0;

for (let g = 0; g < VALUE_GAMES; g++) {
  const game = new CatanGame([
    { id: 'b0', name: 'B0', isBot: true },
    { id: 'b1', name: 'B1', isBot: true },
    { id: 'b2', name: 'B2', isBot: true },
    { id: 'b3', name: 'B3', isBot: true },
  ]);
  const gameSnaps = [];
  let lastTurnSnap = -1;
  let steps = 0;
  while (game.phase !== 'finished' && steps < 4000) {
    if (game.phase === 'pre_roll' && game.turnNumber !== lastTurnSnap) {
      lastTurnSnap = game.turnNumber;
      gameSnaps.push(game.players.map((p) => extractPlayerFeatures(game, p)));
    }
    const prevLogs = game.logs.length;
    if (!stepBot(game)) break;
    if (game.logs.length > prevLogs && game.logs[game.logs.length - 1].text.includes('交換成立')) {
      botTradesTotal += 1;
    }
    steps++;
  }
  if (game.phase !== 'finished') continue;
  const winnerIdx = game.players.findIndex((p) => p.id === game.winnerId);
  for (const snap of gameSnaps) {
    samples.push({ playerFeatures: snap, winnerIdx });
  }
}

// Softmax Cross-Entropy + L2正則化 で V_theta(s) の重みを最適化
const theta = { ...DEFAULT_VALUE_WEIGHTS };
const lr = 0.012;
const l2 = 0.002;
const epochs = 28;

for (let ep = 0; ep < epochs; ep++) {
  const grad = {};
  FEATURE_NAMES.forEach((k) => { grad[k] = 0; });
  let nll = 0;

  for (const s of samples) {
    const logits = s.playerFeatures.map((f) => {
      let z = 0;
      for (const k of FEATURE_NAMES) z += (f[k] || 0) * theta[k];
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
      for (const k of FEATURE_NAMES) {
        grad[k] += diff * (f[k] || 0);
      }
    }
  }

  for (const k of FEATURE_NAMES) {
    theta[k] -= lr * (grad[k] / samples.length + l2 * theta[k]);
  }
  if (ep === epochs - 1) {
    console.log(`  ✓ V(s) 学習完了（${samples.length}盤面サンプル / 最終クロスエントロピー損失=${(nll / samples.length).toFixed(3)} / ボット間交換成立=${botTradesTotal}回）`);
  }
}

const learnedValueWeights = {};
for (const k of FEATURE_NAMES) {
  learnedValueWeights[k] = Math.round(theta[k] * 1000) / 1000;
}
setValueWeights(learnedValueWeights);

// =============================================================================
// Stage 1b: 2層残差ニューラルネットワーク (22 -> 24 tanh -> 1) の誤差逆伝播学習
//           特徴量間の非線形相互作用（序盤×鉄麦×手札、終盤リーチ×バースト等）を自動学習
// =============================================================================
const D = FEATURE_NAMES.length;
const H = 24;
const randInit = (s) => (Math.random() - 0.5) * 2 * s;
const mlp = {
  W1: Array.from({ length: H }, () => Array.from({ length: D }, () => randInit(0.18))),
  b1: new Array(H).fill(0),
  W2: Array.from({ length: H }, () => randInit(0.08)),
  b2: 0,
};

// 各サンプルの線形ロジットと標準化ベクトルを事前計算
const nnSamples = samples.map((s) => ({
  winnerIdx: s.winnerIdx,
  linLogits: s.playerFeatures.map((f) => {
    let z = 0;
    for (const k of FEATURE_NAMES) z += (f[k] || 0) * learnedValueWeights[k];
    return z;
  }),
  vecs: s.playerFeatures.map((f) => featuresToVec(f)),
}));

console.log(`🧠 Stage 1b: 2層残差ニューラルネット (${D}→${H}→1) を誤差逆伝播法で学習中...`);
const nnEpochs = 60;
const nnLr = 0.06;
const nnL2 = 0.002;
const batchSize = 128;

for (let ep = 0; ep < nnEpochs; ep++) {
  let totalNll = 0;
  for (let start = 0; start < nnSamples.length; start += batchSize) {
    const end = Math.min(nnSamples.length, start + batchSize);
    const bs = end - start;
    const gW1 = Array.from({ length: H }, () => new Array(D).fill(0));
    const gb1 = new Array(H).fill(0);
    const gW2 = new Array(H).fill(0);
    let gb2 = 0;

    for (let idx = start; idx < end; idx++) {
      const s = nnSamples[idx];
      const hActs = [];
      const logits = [];
      for (let i = 0; i < 4; i++) {
        const v = s.vecs[i];
        const act = new Array(H);
        let zNn = mlp.b2;
        for (let h = 0; h < H; h++) {
          let z = mlp.b1[h];
          const row = mlp.W1[h];
          for (let j = 0; j < D; j++) z += row[j] * v[j];
          const a = Math.tanh(z);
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
      totalNll -= Math.log(Math.max(1e-9, probs[s.winnerIdx]));

      for (let i = 0; i < 4; i++) {
        const dL = probs[i] - (i === s.winnerIdx ? 1 : 0);
        const v = s.vecs[i];
        const act = hActs[i];
        gb2 += dL;
        for (let h = 0; h < H; h++) {
          gW2[h] += dL * act[h];
          const dH = dL * mlp.W2[h] * (1 - act[h] * act[h]);
          gb1[h] += dH;
          const gRow = gW1[h];
          for (let j = 0; j < D; j++) gRow[j] += dH * v[j];
        }
      }
    }

    const scale = nnLr / bs;
    mlp.b2 -= scale * gb2;
    for (let h = 0; h < H; h++) {
      mlp.W2[h] -= scale * gW2[h] + nnLr * nnL2 * mlp.W2[h];
      mlp.b1[h] -= scale * gb1[h];
      for (let j = 0; j < D; j++) {
        mlp.W1[h][j] -= scale * gW1[h][j] + nnLr * nnL2 * mlp.W1[h][j];
      }
    }
  }
  if (ep === nnEpochs - 1) {
    console.log(`  ✓ 2層残差MLP 学習完了（最終クロスエントロピー損失=${(totalNll / nnSamples.length).toFixed(3)}）`);
  }
}

const round3 = (v) => Math.round(v * 1000) / 1000;
const learnedMlp = {
  W1: mlp.W1.map((row) => row.map(round3)),
  b1: mlp.b1.map(round3),
  W2: mlp.W2.map(round3),
  b2: round3(mlp.b2),
};
setGlobalMlp(learnedMlp);

// =============================================================================
// Stage 2: 連続報酬（VP重み付き＋運WPA補正）による進化的ボット学習
// =============================================================================
const GENERATIONS = 5;
const GAMES_PER_GEN = Math.floor((TOTAL_GAMES - VALUE_GAMES) / GENERATIONS);
console.log(`🤖 Stage 2: 連続報酬（勝敗＋最終VP＋運WPA補正）で ${GENERATIONS}世代 × ${GAMES_PER_GEN}試合 を進化学習中...`);

let population = [
  { name: '都市・鉄麦重視', w: { ...DEFAULT_WEIGHTS, wheatOreWeight: 1.85, cityBonus: 14, devCardBonus: 8, bankTradeThreshold: 5 } },
  { name: 'バランス型', w: { ...DEFAULT_WEIGHTS } },
  { name: '騎士・発展特化', w: { ...DEFAULT_WEIGHTS, wheatOreWeight: 1.7, devCardBonus: 11, cityBonus: 11, bankTradeThreshold: 5 } },
  { name: '拡張・港重視', w: { ...DEFAULT_WEIGHTS, woodBrickWeight: 1.5, harborWeight: 2.0, settlementBonus: 12, roadBonus: 6 } },
];

let champion = population[0];
let totalStage2Games = 0;
let wpaHighPlays = 0, wpaHighWins = 0;
let wpaLowPlays = 0, wpaLowWins = 0;

for (let gen = 1; gen <= GENERATIONS; gen++) {
  const fitnessSum = [0, 0, 0, 0];
  const vpSum = [0, 0, 0, 0];
  const winCnt = [0, 0, 0, 0];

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
    totalStage2Games++;

    // 連続報酬：10*勝利 + 最終VP（9点負け >> 2点負け） - 0.08 * 運WPA（運に頼らない実力評価！）
    const sorted = [...game.players].sort((a, b) => game.calcVP(b.id, true) - game.calcVP(a.id, true));
    for (const p of game.players) {
      const idx = Number(p.id.slice(1));
      const isWin = p.id === game.winnerId;
      const vp = game.calcVP(p.id, true);
      const rank = sorted.findIndex((x) => x.id === p.id);
      const rankBonus = [3, 1.5, 0.5, 0][rank] || 0;
      const luckAdjust = -0.08 * (p.luck.wpaTotal || 0);
      fitnessSum[idx] += (isWin ? 10 : 0) + vp + rankBonus + luckAdjust;
      vpSum[idx] += vp;
      if (isWin) winCnt[idx] += 1;

      if (p.luck.wpaTotal >= 10) { wpaHighPlays++; if (isWin) wpaHighWins++; }
      if (p.luck.wpaTotal <= -10) { wpaLowPlays++; if (isWin) wpaLowWins++; }
    }
  }

  const ranked = [0, 1, 2, 3].sort((a, b) => fitnessSum[b] - fitnessSum[a]);
  const top1 = population[ranked[0]];
  const top2 = population[ranked[1]];
  champion = top1;
  console.log(`  第${gen}世代: 1位=${top1.name} (平均VP=${(vpSum[ranked[0]] / GAMES_PER_GEN).toFixed(2)}, 勝=${winCnt[ranked[0]]}) / 2位=${top2.name} (平均VP=${(vpSum[ranked[1]] / GAMES_PER_GEN).toFixed(2)})`);

  population = [
    { name: `Gen${gen}-Champ`, w: { ...top1.w } },
    { name: `Gen${gen}-Runner`, w: { ...top2.w } },
    { name: `Gen${gen}-MutA`, w: mutateWeights(top1.w, 0.18) },
    { name: `Gen${gen}-MutB`, w: mutateWeights(top1.w, 0.30) },
  ];
}

const pct = (a, b) => (b ? +((a / b) * 100).toFixed(1) : 0);

const out = {
  trainedAt: new Date().toISOString(),
  gamesSimulated: VALUE_GAMES + totalStage2Games,
  valueSamples: samples.length,
  botTradesExecuted: botTradesTotal,
  bestWeights: champion.w,
  valueWeights: learnedValueWeights,
  mlpWeights: learnedMlp,
  insights: {
    wpaHighWinRate: pct(wpaHighWins, wpaHighPlays),
    wpaLowWinRate: pct(wpaLowWins, wpaLowPlays),
  },
};

fs.writeFileSync(WEIGHTS_OUT, JSON.stringify(out, null, 2), 'utf8');
console.log(`✅ 学習完了！保存先: ${WEIGHTS_OUT}`);
console.log('学習済み 勝利期待値モデル重み V(s):', learnedValueWeights);
console.log('運WPA +10%以上の勝率:', out.insights.wpaHighWinRate + '%', '/ 運WPA -10%以下の勝率:', out.insights.wpaLowWinRate + '%');
