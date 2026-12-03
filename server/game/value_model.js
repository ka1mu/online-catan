// 盤面状態から各プレイヤーの勝利期待値 V(s, p) = P(pが勝つ | s) を計算するモデル
// scripts/train_bot.js で数百試合の盤面データからロジスティック/ソフトマックス学習した重みを使用
const { RESOURCES, DICE_PIPS } = require('./constants');

const FEATURE_NAMES = [
  'vp',                 // 自分の現在VP (0〜10)
  'vpDiff',             // 自分VP − 他プレイヤー最大VP
  'cities',             // 都市数
  'settlements',        // 開拓地数
  'longestRoad',        // 最長交易路保持 (0/1)
  'largestArmy',        // 最大騎士力保持 (0/1)
  'knights',            // 使用済み騎士数
  'prodTotal',          // 非ブロック総ピップ生産力
  'prodWheatOre',       // 小麦＋鉄鉱石のピップ生産力
  'prodWoodBrick',      // 木材＋レンガのピップ生産力
  'handTotal',          // 手札合計枚数
  'handWheatOre',       // 手札の小麦＋鉄鉱石枚数
  'burstRisk',          // 8枚以上の超過枚数（7バースト危険度）
  'unplayedDevs',       // 未使用発展カード枚数
  'harborCount',        // 所有港数
  'blockedPips',        // 盗賊に塞がれている自分のピップ数
  // 局面進行・相手の脅威・多様性に関する拡張特徴量
  'earlyHandTotal',     // 序盤(T1〜T8)の手札枚数（序盤1枚のテンポ価値・序盤強奪の痛さ）
  'earlyProdTotal',     // 序盤(T1〜T8)の生産ピップ（序盤の立ち上がり速度）
  'lateVpUrgency',      // 終盤リーチ圧力（7〜9VP圏の勝利近接度）
  'maxOppUnplayedDevs', // 他プレイヤーの未使用発展カード最大枚数（秘密VP・騎士・独占の脅威）
  'resDiversity',       // 所持資源の種類数 (0〜5)
  'roadLength',         // 自分の最長街道長（最長交易路ポテンシャル）
];

// 学習前の初期重み（学習後は bot_weights.json の valueWeights で上書きされる）
const DEFAULT_VALUE_WEIGHTS = {
  vp: 0.95,
  vpDiff: 0.45,
  cities: 0.55,
  settlements: 0.15,
  longestRoad: 0.35,
  largestArmy: 0.40,
  knights: 0.12,
  prodTotal: 0.08,
  prodWheatOre: 0.09,
  prodWoodBrick: 0.04,
  handTotal: 0.08,
  handWheatOre: 0.12,
  burstRisk: -0.22,
  unplayedDevs: 0.22,
  harborCount: 0.15,
  blockedPips: -0.09,
  earlyHandTotal: 0.18,
  earlyProdTotal: 0.05,
  lateVpUrgency: 0.55,
  maxOppUnplayedDevs: -0.14,
  resDiversity: 0.10,
  roadLength: 0.05,
};

function extractPlayerFeatures(game, player, observerId = null) {
  // observerId が指定されている場合は不完全情報モード：他プレイヤーの秘密VP・発展カード中身は見ない
  const canSeeSecret = (pid) => !observerId || pid === observerId || game.phase === 'finished';

  const isCk = game.mode === 'ck';
  const winTarget = game.winningVP || (isCk ? 13 : 10);
  const vb = game.getVPBreakdown(player.id, canSeeSecret(player.id));
  let maxOtherVP = 0;
  let maxOppUnplayedDevs = 0;
  for (const op of game.players) {
    if (op.id !== player.id) {
      const ovp = game.calcVP(op.id, canSeeSecret(op.id));
      if (ovp > maxOtherVP) maxOtherVP = ovp;
      const opDevs = isCk
        ? (op.progressCards ? op.progressCards.length : 0)
        : op.devCards.filter((c) => !c.played).length;
      if (opDevs > maxOppUnplayedDevs) maxOppUnplayedDevs = opDevs;
    }
  }
  const maxAllVP = Math.max(vb.total, maxOtherVP);

  let prodTotal = 0;
  let prodWheatOre = 0;
  let prodWoodBrick = 0;
  let blockedPips = 0;
  const harborSet = new Set();

  for (const v of game.board.vertices) {
    if (v.owner !== player.id) continue;
    const mult = v.building === 'city' ? 2 : 1;
    if (v.harbor) harborSet.add(`${v.harbor.type}:${v.harbor.ratio}`);
    for (const hid of v.hexIds) {
      const h = game.board.hexes[hid];
      if (h.terrain === 'desert' || !h.number) continue;
      const p = (DICE_PIPS[h.number] || 0) * mult;
      if (hid === game.board.robberHexId) {
        blockedPips += p;
      } else {
        prodTotal += p;
        if (h.terrain === 'wheat' || h.terrain === 'ore') prodWheatOre += p;
        if (h.terrain === 'wood' || h.terrain === 'brick') prodWoodBrick += p;
      }
    }
  }

  const resTotal = RESOURCES.reduce((s, r) => s + (player.resources[r] || 0), 0);
  const commTotal = isCk && player.commodities
    ? Object.values(player.commodities).reduce((s, v) => s + (v || 0), 0)
    : 0;
  const handTotal = resTotal + commTotal;
  const handWheatOre = (player.resources.wheat || 0) + (player.resources.ore || 0) + commTotal;
  const resDiversity = RESOURCES.filter((r) => (player.resources[r] || 0) > 0).length;
  const handLimit = isCk ? 7 + (player.cityWalls || 0) * 2 : 7;
  const burstRisk = handTotal > handLimit ? (handTotal - handLimit) : 0;
  // 相手の発展カード中身を見ない場合、未使用の総枚数だけを使う
  const unplayedDevs = isCk
    ? (player.progressCards ? player.progressCards.length : 0)
    : (canSeeSecret(player.id)
        ? player.devCards.filter((c) => !c.played && c.type !== 'vp').length
        : player.devCards.filter((c) => !c.played).length);

  const trackSum = isCk && player.cityTracks
    ? (player.cityTracks.trade || 0) + (player.cityTracks.science || 0) + (player.cityTracks.politics || 0)
    : 0;
  const activeKnightStr = isCk && typeof game._getActiveKnightStrength === 'function'
    ? game._getActiveKnightStrength(player.id)
    : 0;
  const knightsMetric = isCk ? (activeKnightStr + trackSum * 0.5) : player.knightsPlayed;

  // 序盤係数（T1=1.0 -> T9以降=0.0）＆終盤リーチ係数
  const turn = Math.max(1, game.turnNumber || 1);
  const earlyFactor = Math.max(0, 1 - (turn - 1) / 8);
  const lateFactor = Math.min(1, Math.max(0, (maxAllVP - (winTarget - 5)) / 4));
  const earlyHandTotal = Math.round(handTotal * earlyFactor * 100) / 100;
  const earlyProdTotal = Math.round(prodTotal * earlyFactor * 100) / 100;
  const lateVpUrgency = Math.round(Math.max(0, vb.total - (winTarget - 4)) * lateFactor * 100) / 100;

  return {
    vp: vb.total,
    vpDiff: vb.total - maxOtherVP,
    cities: vb.cities,
    settlements: vb.settlements,
    longestRoad: vb.longestRoad > 0 ? 1 : 0,
    largestArmy: isCk ? ((vb.metropolisVP || 0) / 2) : (vb.largestArmy > 0 ? 1 : 0),
    knights: knightsMetric,
    prodTotal,
    prodWheatOre,
    prodWoodBrick,
    handTotal,
    handWheatOre,
    burstRisk,
    unplayedDevs,
    harborCount: harborSet.size,
    blockedPips,
    earlyHandTotal,
    earlyProdTotal,
    lateVpUrgency,
    maxOppUnplayedDevs,
    resDiversity,
    roadLength: player.longestRoadLength || 0,
  };
}

function dot(features, weights) {
  let s = 0;
  for (const k of FEATURE_NAMES) {
    s += (features[k] || 0) * (weights[k] || 0);
  }
  return s;
}

// 特徴量スケーリング係数（MLP入力を概ね [-2, +2] に収める）
const FEATURE_SCALES = {
  vp: 10, vpDiff: 5, cities: 4, settlements: 5,
  longestRoad: 1, largestArmy: 1, knights: 4,
  prodTotal: 25, prodWheatOre: 12, prodWoodBrick: 12,
  handTotal: 10, handWheatOre: 5, burstRisk: 5,
  unplayedDevs: 4, harborCount: 3, blockedPips: 10,
  earlyHandTotal: 6, earlyProdTotal: 15, lateVpUrgency: 3,
  maxOppUnplayedDevs: 4, resDiversity: 5, roadLength: 8,
};

function featuresToVec(features) {
  return FEATURE_NAMES.map((k) => (features[k] || 0) / (FEATURE_SCALES[k] || 1));
}

// 2層残差ニューラルネットワーク（22 -> H(tanh) -> 1）の順伝播
function mlpForward(vec, mlp) {
  if (!mlp || !mlp.W1 || !mlp.W2) return 0;
  const H = mlp.W1.length;
  let out = mlp.b2 || 0;
  for (let h = 0; h < H; h++) {
    const row = mlp.W1[h];
    let z = mlp.b1[h] || 0;
    for (let j = 0; j < vec.length; j++) {
      z += row[j] * vec[j];
    }
    out += mlp.W2[h] * Math.tanh(z);
  }
  return out;
}

let GLOBAL_MLP = null;
let GLOBAL_CK_WEIGHTS = null;
let GLOBAL_CK_MLP = null;

function setGlobalMlp(mlp) {
  GLOBAL_MLP = mlp || null;
}

function setGlobalCkModel(weights, mlp) {
  GLOBAL_CK_WEIGHTS = weights || null;
  GLOBAL_CK_MLP = mlp || null;
}

// 全プレイヤーの勝利確率分布 { [playerId]: 0.0 〜 1.0 } を Softmax で算出（合計 = 1.0）
// Linear + 2層MLP の残差ニューラルネットワークで特徴量間の非線形相互作用まで評価する
function predictWinProbs(game, weights = DEFAULT_VALUE_WEIGHTS, observerId = null, mlpOverride = undefined) {
  if (game.phase === 'finished' && game.winnerId) {
    const out = {};
    for (const p of game.players) out[p.id] = p.id === game.winnerId ? 1.0 : 0.0;
    return out;
  }

  const isCk = game.mode === 'ck';
  const winTarget = game.winningVP || (isCk ? 13 : 10);
  const useWeights = (isCk && GLOBAL_CK_WEIGHTS && weights === DEFAULT_VALUE_WEIGHTS) ? GLOBAL_CK_WEIGHTS : (isCk && GLOBAL_CK_WEIGHTS && mlpOverride === undefined ? GLOBAL_CK_WEIGHTS : weights);
  const mlp = mlpOverride !== undefined ? mlpOverride : (isCk && GLOBAL_CK_MLP ? GLOBAL_CK_MLP : GLOBAL_MLP);

  const logits = game.players.map((p) => {
    const f = extractPlayerFeatures(game, p, observerId);
    if (f.vp >= winTarget) return { id: p.id, z: 30 };
    const zLin = dot(f, useWeights);
    const zNn = mlp ? mlpForward(featuresToVec(f), mlp) : 0;
    return { id: p.id, z: zLin + zNn };
  });

  const maxZ = Math.max(...logits.map((x) => x.z));
  const exps = logits.map((x) => ({ id: x.id, e: Math.exp(Math.max(-30, Math.min(30, x.z - maxZ))) }));
  const sumE = exps.reduce((s, x) => s + x.e, 0) || 1;

  const probs = {};
  for (const x of exps) probs[x.id] = x.e / sumE;
  return probs;
}

module.exports = {
  FEATURE_NAMES,
  FEATURE_SCALES,
  DEFAULT_VALUE_WEIGHTS,
  extractPlayerFeatures,
  featuresToVec,
  mlpForward,
  setGlobalMlp,
  setGlobalCkModel,
  predictWinProbs,
};
