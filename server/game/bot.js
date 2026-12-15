// 強化版カタンCPUボット（1,000試合自己対戦で学習した戦略重みを使用）
const fs = require('fs');
const path = require('path');
const { RESOURCES, COMMODITIES, DICE_PIPS, BUILD_COSTS } = require('./constants');
const { totalCards, hasResources } = require('./engine');
const { DEFAULT_VALUE_WEIGHTS, predictWinProbs, setGlobalCkModel } = require('./value_model');

const WEIGHTS_PATH = path.join(__dirname, 'bot_weights.json');

const DEFAULT_WEIGHTS = {
  pipWeight: 1.0,
  diversityWeight: 1.8,
  wheatOreWeight: 1.55,
  woodBrickWeight: 1.05,
  harborWeight: 1.2,
  cityBonus: 13.0,
  settlementBonus: 10.5,
  devCardBonus: 6.5,
  roadBonus: 4.5,
  bankTradeThreshold: 5,
  keepWheatOreOnDiscard: 1.8,
  // 騎士カタン（Cities & Knights）専用戦略パラメータ
  ckSciencePriority: 1.4,
  ckTradePriority: 1.15,
  ckPoliticsPriority: 1.0,
  ckBarbarianAlertPos: 3,
  ckKnightDefenseTarget: 2,
  ckWallHandThreshold: 6,
  ckPromoteTarget: 3,
};

function loadLearnedData() {
  try {
    if (fs.existsSync(WEIGHTS_PATH)) {
      const data = JSON.parse(fs.readFileSync(WEIGHTS_PATH, 'utf8'));
      if (data && data.bestWeights) {
        if (data.ckValueWeights || data.ckMlpWeights) {
          setGlobalCkModel(data.ckValueWeights || null, data.ckMlpWeights || null);
        }
        return {
          weights: { ...DEFAULT_WEIGHTS, ...data.bestWeights },
          ckWeights: { ...DEFAULT_WEIGHTS, ...data.bestWeights, ...(data.ckWeights || {}) },
          valueWeights: { ...DEFAULT_VALUE_WEIGHTS, ...(data.valueWeights || {}) },
          insights: data.insights || null,
        };
      }
    }
  } catch {
    // fallback
  }
  return { weights: { ...DEFAULT_WEIGHTS }, ckWeights: { ...DEFAULT_WEIGHTS }, valueWeights: { ...DEFAULT_VALUE_WEIGHTS }, insights: null };
}

let LEARNED = loadLearnedData();

function reloadWeights() {
  LEARNED = loadLearnedData();
  return LEARNED.weights;
}

function getLearnedInsights() {
  return LEARNED.insights;
}

function vertexScore(game, vid, weights = LEARNED.weights, playerId = null) {
  const v = game.board.vertices[vid];
  let score = 0;
  const terrains = new Set();
  const ownedTerrains = new Set();
  const ownedNumbers = new Set();
  const ownedPipsByRes = { wood: 0, brick: 0, sheep: 0, wheat: 0, ore: 0 };

  if (playerId) {
    for (const ov of game.board.vertices) {
      if (ov.owner !== playerId) continue;
      const mult = ov.building === 'city' ? 2 : 1;
      for (const hid of ov.hexIds) {
        const h = game.board.hexes[hid];
        if (!h || h.terrain === 'desert' || h.terrain === 'sea' || h.terrain === 'fog' || !h.number) continue;
        ownedTerrains.add(h.terrain);
        ownedNumbers.add(h.number);
        if (ownedPipsByRes[h.terrain] !== undefined) {
          ownedPipsByRes[h.terrain] += (DICE_PIPS[h.number] || 0) * mult;
        }
      }
    }
  }

  const isCk = (game.isCk || game.mode === 'ck' || game.mode === 'ck_seafarers');
  const isSetup = game.phase === 'setup_settlement';
  const isCkSecondCity = isCk && isSetup && game.setupStep >= game.players.length;
  const isExistingOwn = !!(playerId && v.owner === playerId);
  const newNumbers = new Set();
  const vertexPipsByRes = { wood: 0, brick: 0, sheep: 0, wheat: 0, ore: 0 };

  for (const hid of v.hexIds) {
    const h = game.board.hexes[hid];
    if (h && h.terrain !== 'desert' && h.terrain !== 'sea' && h.terrain !== 'fog' && h.number) {
      const pips = DICE_PIPS[h.number] || 0;
      let resMult = 1.0;
      if (h.terrain === 'gold') {
        resMult = 1.85; // 黄金の川は好きな資源を選べる最強タイル
      } else if (isCkSecondCity) {
        // 騎士カタンの2つ目初期都市は「森(紙)→科学水道橋」と「羊(布)・鉄(貨)・麦」が超重要！
        if (h.terrain === 'wood') resMult = 1.75 * (weights.ckSciencePriority || 1.2);
        else if (h.terrain === 'ore') resMult = 1.50;
        else if (h.terrain === 'wheat') resMult = 1.45;
        else if (h.terrain === 'sheep') resMult = 1.25;
        else resMult = 0.85;
      } else {
        if (h.terrain === 'wheat' || h.terrain === 'ore') resMult = weights.wheatOreWeight;
        else if (h.terrain === 'wood' || h.terrain === 'brick') resMult = weights.woodBrickWeight;
      }
      score += pips * weights.pipWeight * resMult;
      terrains.add(h.terrain);
      if (vertexPipsByRes[h.terrain] !== undefined) vertexPipsByRes[h.terrain] += pips;

      if (playerId && !isExistingOwn && !ownedTerrains.has(h.terrain)) {
        score += weights.diversityWeight * 0.9;
      }
      // 出目バリエーション評価：ピップ重みに比例した穏やかな分散ボーナス（高ピップを壊さない）
      if (!isExistingOwn && !ownedNumbers.has(h.number) && !newNumbers.has(h.number)) {
        newNumbers.add(h.number);
        score += (isSetup ? 0.12 : 0.06) * pips * weights.pipWeight;
      }
    }
  }
  score += terrains.size * weights.diversityWeight;

  // 全5資源コンプリートボーナス（新規配置のみ・ピップ重みに比例させて高ピップと両立）
  if (playerId && !isExistingOwn) {
    const combined = new Set([...ownedTerrains, ...terrains]);
    const hasGold = combined.has('gold');
    const stdCount = ['wood', 'brick', 'sheep', 'wheat', 'ore'].filter((r) => combined.has(r)).length;
    const effectiveTypes = Math.min(5, stdCount + (hasGold ? 1 : 0));
    const prevStdCount = ['wood', 'brick', 'sheep', 'wheat', 'ore'].filter((r) => ownedTerrains.has(r)).length;
    const prevEffective = Math.min(5, prevStdCount + (ownedTerrains.has('gold') ? 1 : 0));
    if (effectiveTypes === 5 && prevEffective < 5) {
      const newlyAdded = ['wood', 'brick', 'sheep', 'wheat', 'ore'].filter((r) => !ownedTerrains.has(r) && vertexPipsByRes[r] > 0);
      const minNewPips = newlyAdded.length > 0 ? Math.min(...newlyAdded.map((r) => vertexPipsByRes[r])) : 3;
      score += (isSetup ? (1.2 + Math.min(1.5, minNewPips * 0.35)) : 1.5) * weights.pipWeight;
    }
    if (isCkSecondCity && combined.has('sheep') && combined.has('ore') && combined.has('wheat')) {
      score += 1.0 * weights.pipWeight;
    }
  }

  // 港評価（専門港はその資源の生産力に応じて穏やかに加点）
  if (v.harbor) {
    if (v.harbor.type === 'any') {
      score += weights.harborWeight;
    } else {
      const symPips = (ownedPipsByRes[v.harbor.type] || 0) + (vertexPipsByRes[v.harbor.type] || 0);
      score += weights.harborWeight * (0.6 + Math.min(1.2, symPips * 0.12));
    }
  }
  // 航海者版：新島ボーナス(+2VP)対象は超優先、初期配置では海へ出られる沿岸拠点を評価
  if (game.isSeafarers) {
    const pl = playerId ? game.getPlayer(playerId) : null;
    const discovered = new Set(pl?.discoveredIslands || []);
    if (game.phase !== 'setup_settlement' && (v.islandIds || []).some((id) => id >= 0 && !discovered.has(id))) {
      score += 28;
    }
    if (game.phase === 'setup_settlement' && v.edgeIds.some((eid) => game.board.edges[eid]?.isSea)) {
      score += 4.5;
    }
  }
  return score;
}

// 航海者版：船エッジの戦略評価（新島+2VP・黄金の川・霧めくり・未発見島への接近）
function scoreShipEdge(game, cur, eid) {
  const e = game.board.edges[eid];
  if (!e) return -1e9;
  const discovered = new Set(cur.discoveredIslands || []);
  const targetHexes = game.board.hexes.filter((h) =>
    (h.fog) || (h.terrain !== 'sea' && h.terrain !== 'desert' && h.islandId >= 0 && !discovered.has(h.islandId))
  );
  const mx = (e.x1 + e.x2) / 2;
  const my = (e.y1 + e.y2) / 2;
  let sc = 0;
  for (const vid of [e.v1, e.v2]) {
    const v = game.board.vertices[vid];
    if (!v) continue;
    if (v.isLand && game.isDistanceRuleOk(vid) && (v.islandIds || []).some((id) => id >= 0 && !discovered.has(id))) {
      sc += 160; // 新島開拓地(+3VP)に直結！
    }
    for (const hid of v.hexIds) {
      const hx = game.board.hexes[hid];
      if (hx?.terrain === 'gold' && game.isDistanceRuleOk(vid)) sc += 75;
      if (hx?.fog) sc += 65;
    }
  }
  if (targetHexes.length > 0) {
    const minDist = Math.min(...targetHexes.map((h) => Math.hypot(h.x - mx, h.y - my)));
    sc += Math.max(0, 45 - minDist * 0.12);
  }
  return sc;
}

// 辺の戦略評価：次の開拓地候補に近づく辺・最長交易路を伸ばす辺を高評価
function edgeScore(game, eid, weights, playerId) {
  const e = game.board.edges[eid];
  if (game.isSeafarers && e?.isSea && playerId) {
    const pl = game.getPlayer(playerId);
    if (pl) {
      const shipSc = scoreShipEdge(game, pl, eid);
      return shipSc * 0.35;
    }
  }
  let best = 0;
  for (const vid of [e.v1, e.v2]) {
    if (game.isDistanceRuleOk(vid)) {
      best = Math.max(best, vertexScore(game, vid, weights, playerId) + 4);
    } else {
      // 2ホップ先に良い開拓地候補があるか
      for (const adj of game.board.vertices[vid].adjVertices) {
        if (game.isDistanceRuleOk(adj)) {
          best = Math.max(best, vertexScore(game, adj, weights, playerId) * 0.65);
        }
      }
    }
  }
  return best;
}

// 錬金術（Alchemist）：自分の生産最大＆相手生産最小＆進歩カード獲得条件を満たす最適な (d1, d2) を算出
function chooseBestAlchemistDice(game, cur) {
  let best = { d1: 4, d2: 4, score: -1e9 };
  const maxLv = Math.max(cur.cityTracks?.trade || 0, cur.cityTracks?.science || 0, cur.cityTracks?.politics || 0);
  for (let d1 = 1; d1 <= 6; d1++) {
    for (let d2 = 1; d2 <= 6; d2++) {
      const sum = d1 + d2;
      if (sum === 7) continue;
      let myGain = 0;
      let oppGain = 0;
      for (const h of game.board.hexes) {
        if (h.number !== sum || h.terrain === 'desert' || h.id === game.board.robberHexId) continue;
        for (const vid of h.vertexIds) {
          const v = game.board.vertices[vid];
          if (!v.owner) continue;
          const mult = v.building === 'city' ? 2.4 : 1.0;
          if (v.owner === cur.id) myGain += mult;
          else oppGain += mult;
        }
      }
      const progBonus = (maxLv >= 1 && d1 <= maxLv + 1) ? 1.2 : 0;
      const sc = myGain * 2.5 - oppGain * 0.9 + progBonus;
      if (sc > best.score) best = { d1, d2, score: sc };
    }
  }
  return { d1: best.d1, d2: best.d2 };
}

// 騎士カタン進歩カードのインテリジェントな対象選択
function buildSmartProgressOptions(game, cur, pc) {
  const bestMonoRes = [...RESOURCES].sort((a, b) =>
    game.players.filter((p) => p.id !== cur.id).reduce((s, p) => s + p.resources[b], 0) -
    game.players.filter((p) => p.id !== cur.id).reduce((s, p) => s + p.resources[a], 0)
  )[0];
  const bestMonoComm = [...COMMODITIES].sort((a, b) =>
    game.players.filter((p) => p.id !== cur.id).reduce((s, p) => s + (p.commodities?.[b] || 0), 0) -
    game.players.filter((p) => p.id !== cur.id).reduce((s, p) => s + (p.commodities?.[a] || 0), 0)
  )[0];
  const mostOwnedCard = [...RESOURCES, ...COMMODITIES].sort((a, b) => game._getCardCount(cur, b) - game._getCardCount(cur, a))[0];

  const opts = { card: mostOwnedCard, resource: bestMonoRes, commodity: bestMonoComm };

  if (pc.type === 'merchant') {
    const validHexes = game.getValidMerchantHexes(cur.id);
    if (validHexes.length === 0) return null;
    // すでに自分が商人を持っているなら温存（誰かに奪われた時に取り返す方が強い）
    if (game.ck.merchantOwnerId === cur.id) return null;
    const ratios = game.getTradeRatios(cur.id);
    validHexes.sort((a, b) => {
      const ha = game.board.hexes[a];
      const hb = game.board.hexes[b];
      const scA = (ratios[ha.terrain] > 2 ? 4 : 0) + (cur.resources[ha.terrain] || 0) * 1.5 + (DICE_PIPS[ha.number] || 0);
      const scB = (ratios[hb.terrain] > 2 ? 4 : 0) + (cur.resources[hb.terrain] || 0) * 1.5 + (DICE_PIPS[hb.number] || 0);
      return scB - scA;
    });
    opts.hexId = validHexes[0];
  } else if (pc.type === 'merchant_fleet') {
    const ratios = game.getTradeRatios(cur.id);
    const needToDump = (cur.progressCards?.length || 0) >= 3;
    const minCnt = needToDump ? 1 : 2;
    const candidates = [...RESOURCES, ...COMMODITIES]
      .filter((k) => game._getCardCount(cur, k) >= minCnt && (ratios[k] || 4) > 2)
      .sort((a, b) => game._getCardCount(cur, b) - game._getCardCount(cur, a));
    if (candidates.length === 0) return null;
    opts.card = candidates[0];
  } else if (pc.type === 'deserter') {
    const enemyKnights = game.board.vertices.filter((v) => v.knight && v.knight.owner !== cur.id);
    if (enemyKnights.length === 0) return null;
    // 相手が差し出す騎士を選ぶため、最も弱い騎士でも高Lv・高VPの相手を優先して指名する
    const byOwner = new Map();
    for (const v of enemyKnights) {
      const oid = v.knight.owner;
      if (!byOwner.has(oid)) byOwner.set(oid, []);
      byOwner.get(oid).push(v);
    }
    const ranked = [...byOwner.entries()].map(([oid, ks]) => {
      ks.sort((a, b) => a.knight.level - b.knight.level || (a.knight.active ? 1 : 0) - (b.knight.active ? 1 : 0));
      const weakest = ks[0];
      const sc = weakest.knight.level * 4 + (weakest.knight.active ? 2 : 0) + game.calcVP(oid, false) * 0.8 + (ks.length === 1 ? 1.5 : 0);
      return { oid, sc };
    }).sort((a, b) => b.sc - a.sc);
    opts.targetId = ranked[0].oid;
  } else if (pc.type === 'diplomat') {
    const openRoads = game.getOpenRoads().filter((eid) => game.board.edges[eid].owner !== cur.id);
    if (openRoads.length === 0) return null;
    openRoads.sort((a, b) => {
      const oa = game.board.edges[a].owner;
      const ob = game.board.edges[b].owner;
      const scA = (game.longestRoadHolder === oa ? 10 : 0) + game.calcVP(oa, false);
      const scB = (game.longestRoadHolder === ob ? 10 : 0) + game.calcVP(ob, false);
      return scB - scA;
    });
    opts.edgeId = openRoads[0];
  } else if (pc.type === 'spy') {
    const others = game.players
      .filter((op) => op.id !== cur.id && (op.progressCards?.length || 0) > 0)
      .sort((a, b) => game.calcVP(b.id, false) - game.calcVP(a.id, false));
    if (others.length === 0) return null;
    const t = others[0];
    const cardPrio = ['medicine', 'crane', 'merchant', 'road_network', 'alchemist', 'inventor', 'master_merchant', 'irrigation', 'mining', 'bishop', 'deserter', 'saboteur'];
    const bestCard = [...t.progressCards].sort((a, b) => {
      const ia = cardPrio.indexOf(a.type);
      const ib = cardPrio.indexOf(b.type);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    })[0];
    opts.targetId = t.id;
    if (bestCard) opts.targetCardId = bestCard.id;
  } else if (pc.type === 'warlord') {
    const inactive = game.board.vertices.filter((v) => v.knight && v.knight.owner === cur.id && !v.knight.active);
    if (inactive.length === 0) return null;
  } else if (pc.type === 'road_network') {
    const canRoad = cur.roadsLeft > 0 && game.getValidRoads(cur.id).length > 0;
    const canShip = game.isSeafarers && cur.shipsLeft > 0 && game.getValidShips(cur.id).length > 0;
    if (!canRoad && !canShip) return null;
  } else if (pc.type === 'irrigation' || pc.type === 'mining') {
    const targetTerrain = pc.type === 'irrigation' ? 'wheat' : 'ore';
    const hasAdj = game.board.hexes.some((h) => h.terrain === targetTerrain && h.vertexIds.some((vid) => game.board.vertices[vid]?.owner === cur.id));
    if (!hasAdj) return null;
  } else if (pc.type === 'inventor') {
    const swappable = game.board.hexes.filter((h) => h.number && ![2, 6, 8, 12].includes(h.number));
    const myWeak = swappable
      .filter((h) => h.vertexIds.some((vid) => game.board.vertices[vid].owner === cur.id))
      .sort((a, b) => (DICE_PIPS[a.number] || 0) - (DICE_PIPS[b.number] || 0));
    const oppStrong = swappable
      .filter((h) => !h.vertexIds.some((vid) => game.board.vertices[vid].owner === cur.id))
      .sort((a, b) => (DICE_PIPS[b.number] || 0) - (DICE_PIPS[a.number] || 0));
    if (myWeak.length > 0 && oppStrong.length > 0 && (DICE_PIPS[oppStrong[0].number] || 0) > (DICE_PIPS[myWeak[0].number] || 0)) {
      opts.hex1 = myWeak[0].id;
      opts.hex2 = oppStrong[0].id;
    } else {
      return null; // 有利な交換がなければ温存
    }
  } else if (pc.type === 'master_merchant') {
    const myVP = game.calcVP(cur.id, false);
    const eligible = game.players
      .filter((op) => op.id !== cur.id && game.calcVP(op.id, false) > myVP && game.getPlayerHandCount(op) > 0)
      .sort((a, b) => game.calcVP(b.id, false) - game.calcVP(a.id, false));
    if (eligible.length === 0) return null;
    const t = eligible[0];
    opts.targetId = t.id;
    const prio = ['paper', 'cloth', 'coin', 'ore', 'wheat', 'sheep', 'wood', 'brick'];
    const picked = [];
    for (const k of prio) {
      let cnt = game._getCardCount(t, k);
      while (cnt > 0 && picked.length < 2) { picked.push(k); cnt--; }
    }
    opts.cards = picked;
  } else if (pc.type === 'crane') {
    if (!game.board.vertices.some((v) => v.owner === cur.id && v.building === 'city')) return null;
    const trackMeta = [['science', 'paper'], ['trade', 'cloth'], ['politics', 'coin']];
    const cand = trackMeta
      .filter(([tk, cm]) => {
        const lv = cur.cityTracks[tk] || 0;
        return lv < 5 && (cur.commodities[cm] || 0) >= Math.max(0, lv);
      })
      .sort(([tkA], [tkB]) => (cur.cityTracks[tkB] || 0) - (cur.cityTracks[tkA] || 0));
    if (cand.length === 0) return null;
    opts.track = cand[0][0];
  } else if (pc.type === 'commercial_harbor') {
    const myRes = [...RESOURCES].filter((r) => (cur.resources[r] || 0) > 0).sort((a, b) => cur.resources[b] - cur.resources[a]);
    const ops = game.players
      .filter((op) => op.id !== cur.id && COMMODITIES.some((cm) => (op.commodities?.[cm] || 0) > 0))
      .sort((a, b) => game.calcVP(b.id, false) - game.calcVP(a.id, false));
    if (myRes.length === 0 || ops.length === 0) return null;
    const t = ops[0];
    const wantCm = ['paper', 'cloth', 'coin'].find((cm) => (t.commodities?.[cm] || 0) > 0);
    opts.targetId = t.id;
    opts.giveResource = myRes[0];
    opts.wantCommodity = wantCm;
  } else if (pc.type === 'engineer') {
    const walls = game.getValidCityWalls(cur.id, true);
    if (walls.length === 0) return null;
    opts.vertexId = walls[0];
  } else if (pc.type === 'medicine') {
    const cities = game.getValidCities(cur.id);
    if (cities.length === 0 || (cur.resources.ore || 0) < 2 || (cur.resources.wheat || 0) < 1) return null;
    if (!isCitySafeFromBarbarians(game, cur)) return null;
    cities.sort((a, b) => vertexScore(game, b, LEARNED.ckWeights, cur.id) - vertexScore(game, a, LEARNED.ckWeights, cur.id));
    opts.vertexId = cities[0];
  } else if (pc.type === 'smith') {
    const valid = game.getValidSmithKnights(cur.id);
    if (valid.length === 0) return null;
    opts.vertexIds = valid.slice(0, 2);
  } else if (pc.type === 'intrigue') {
    const targets = game.getValidIntrigueTargets(cur.id);
    if (targets.length === 0) return null;
    opts.vertexId = targets[0];
  } else if (pc.type === 'saboteur') {
    const myVP = game.calcVP(cur.id, false);
    const targets = game.players.filter((op) => op.id !== cur.id && game.calcVP(op.id, false) >= myVP && game.getPlayerHandCount(op) >= 4);
    if (targets.length === 0) return null;
  } else if (pc.type === 'wedding') {
    const myVP = game.calcVP(cur.id, false);
    const targets = game.players.filter((op) => op.id !== cur.id && game.calcVP(op.id, false) > myVP && game.getPlayerHandCount(op) >= 2);
    if (targets.length === 0) return null;
  }
  return opts;
}

// 蛮族襲来寸前に都市化すると「総都市数 > 総活性戦力」になり自分の都市が破壊される（自爆）のを防ぐ判定
function isCitySafeFromBarbarians(game, cur) {
  const isCk = (game.isCk || game.mode === 'ck' || game.mode === 'ck_seafarers');
  if (!isCk) return true;
  if (game.calcVP(cur.id, true) + 1 >= (game.winningVP || 13)) return true;
  const pos = game.ck?.barbarianPos || 0;
  if (pos < 4) return true;
  const totalCitiesAfter = game.board.vertices.filter((v) => v.owner && v.building === 'city').length + 1;
  const totalActive = game.players.reduce((s, pl) => s + game._getActiveKnightStrength(pl.id), 0);
  if (totalActive >= totalCitiesAfter) return true;
  const myActive = game._getActiveKnightStrength(cur.id);
  const vulnPlayers = game.players.filter((pl) =>
    pl.id === cur.id || game.board.vertices.some((v) => v.owner === pl.id && v.building === 'city' && !v.metropolis)
  );
  const minVulnActive = Math.min(...vulnPlayers.map((pl) => game._getActiveKnightStrength(pl.id)));
  return myActive > minVulnActive;
}

// 銀行/港トレードで即座に目標建設（都市→開拓地→発展カード）を達成できるかチェック
function tryGoalBankTrade(game, cur, w, urgentBarbOnly = false) {
  const ratios = game.getTradeRatios(cur.id);
  const isCk = (game.isCk || game.mode === 'ck' || game.mode === 'ck_seafarers');
  const handTotal = game.getPlayerHandCount(cur);
  const handLimit = isCk ? 7 + (cur.cityWalls || 0) * 2 : 7;

  // 騎士カタンで余剰な交易品（Lv4以上達成済み・商業Lv3の2:1・バースト超過中）を交換候補に含める
  const commTrackMap = { cloth: 'trade', paper: 'science', coin: 'politics' };
  const tradableGiveKeys = isCk ? [...RESOURCES, ...COMMODITIES] : [...RESOURCES];
  const myCitiesCount = game.board.vertices.filter((v) => v.owner === cur.id && v.building === 'city').length;
  const getSurplusForGoal = (k, cost) => {
    const have = game._getCardCount(cur, k);
    if (RESOURCES.includes(k)) return have - (cost[k] || 0);
    // 交易品：都市0個（開発不可）or Lv4以上（不要なLv5）or 商業Lv3(2:1) or バースト危機なら全額交換可能、それ以外は次Lvコスト分を残す
    const tk = commTrackMap[k];
    const lv = cur.cityTracks?.[tk] || 0;
    const keep = (myCitiesCount === 0 || lv >= 4 || (cur.cityTracks?.trade || 0) >= 3 || handTotal > handLimit) ? 0 : (lv + 1);
    return Math.max(0, have - keep);
  };

  const targets = [];
  const validCities = game.getValidCities(cur.id);
  const validSettles = game.getValidSettlements(cur.id);
  // 騎士カタン：蛮族襲来が近く、自分の活性騎士が不足している場合は騎士活性化(麦)・雇用(羊+鉄)を最優先で銀行貿易！
  if (isCk) {
    const myHasVulnCityT = game.board.vertices.some((v) => v.owner === cur.id && v.building === 'city' && !v.metropolis);
    const totalCitiesT = game.board.vertices.filter((v) => v.owner && v.building === 'city').length;
    const totalActiveT = game.players.reduce((s, pl) => s + game._getActiveKnightStrength(pl.id), 0);
    const myActiveStrT = game._getActiveKnightStrength(cur.id);
    const minActiveStrT = Math.min(...game.players.map((pl) => game._getActiveKnightStrength(pl.id)));
    const barbUrgentT = myHasVulnCityT && (
      (game.ck.barbarianPos >= 2 && myActiveStrT === 0) ||
      (game.ck.barbarianPos >= 3 && (totalActiveT < totalCitiesT || myActiveStrT <= minActiveStrT))
    );
    if (barbUrgentT) {
      const hasInactiveK = game.board.vertices.some((v) => v.knight && v.knight.owner === cur.id && !v.knight.active);
      if (hasInactiveK) {
        targets.push({ wheat: 1 });
      } else if ((cur.knightsLeft?.[1] || 0) > 0 && game.getValidFreeKnightSpots(cur.id).length > 0) {
        targets.push({ sheep: 1, ore: 1 });
      }
    }
  }
  if (!urgentBarbOnly) {
    if (validCities.length > 0 && isCitySafeFromBarbarians(game, cur)) targets.push(BUILD_COSTS.city);
    if (validSettles.length > 0) targets.push(BUILD_COSTS.settlement);
    if (!isCk && game.devDeck.length > 0) targets.push(BUILD_COSTS.devCard);
    if (isCk && myCitiesCount > 0 && game.getValidCityWalls(cur.id, true).length > 0 && handTotal >= handLimit) {
      targets.push({ brick: 2 });
    }
    if (game.isSeafarers && cur.shipsLeft > 0) {
      const validShips = game.getValidShips(cur.id);
      if (validShips.length > 0 && validShips.some((eid) => scoreShipEdge(game, cur, eid) >= 35)) {
        targets.push(BUILD_COSTS.ship);
      }
    }
    if (game.getValidRoads(cur.id).length > 0 && (validSettles.length === 0 || (cur.longestRoadLength || 0) >= 4)) {
      targets.push(BUILD_COSTS.road);
    }
  }

  for (const cost of targets) {
    const missing = RESOURCES.filter((r) => cur.resources[r] < (cost[r] || 0));
    const totalMissing = missing.reduce((s, r) => s + ((cost[r] || 0) - cur.resources[r]), 0);
    if (missing.length >= 1 && (totalMissing === 1 || (totalMissing === 2 && handTotal >= handLimit))) {
      const want = missing[0];
      if ((game.bank[want] || 0) <= 0) continue;
      // 交換レートが安いもの（2:1交易品・専門港）から優先して交換
      const candidates = tradableGiveKeys
        .filter((g) => g !== want && getSurplusForGoal(g, cost) >= (ratios[g] || 4))
        .sort((a, b) => (ratios[a] || 4) - (ratios[b] || 4));
      if (candidates.length > 0) {
        game.bankTrade(cur.id, candidates[0], want);
        return true;
      }
    }
  }

  // 7バースト回避のための余剰トレード（資源＋交易品の合計が上限超過／閾値以上なら圧縮！）
  if (!urgentBarbOnly && (handTotal > handLimit || totalCards(cur.resources) >= w.bankTradeThreshold)) {
    const sortedGive = tradableGiveKeys
      .filter((give) => {
        const have = game._getCardCount(cur, give);
        const r = ratios[give] || 4;
        if (have < r) return false;
        if (handTotal > handLimit) return true; // 上限超過なら即圧縮
        return have >= r + 1;
      })
      .sort((a, b) => (ratios[a] || 4) - (ratios[b] || 4));
    for (const give of sortedGive) {
      const want = [...RESOURCES]
        .filter((r) => r !== give && (game.bank[r] || 0) > 0)
        .sort((a, b) => {
          const pa = (a === 'wheat' || a === 'ore') ? -1 : 0;
          const pb = (b === 'wheat' || b === 'ore') ? -1 : 0;
          return (cur.resources[a] + pa) - (cur.resources[b] + pb);
        })[0];
      if (want) {
        game.bankTrade(cur.id, give, want);
        return true;
      }
    }
  }
  return false;
}

// 1手先読みによる Win-Win 交易評価：学習済み勝率モデル V(s) を使って互いの勝率変化を算出
function countImmediateBuilds(game, player) {
  let score = 0;
  if (game.getValidCities(player.id).length > 0 && hasResources(player.resources, BUILD_COSTS.city)) score += 3;
  if (game.getValidSettlements(player.id).length > 0 && hasResources(player.resources, BUILD_COSTS.settlement)) score += 2.5;
  if (game.devDeck.length > 0 && hasResources(player.resources, BUILD_COSTS.devCard)) score += 1.2;
  if (game.getValidRoads(player.id).length > 0 && hasResources(player.resources, BUILD_COSTS.road)) score += 0.6;
  return score;
}

function evaluateWinWinTrade(game, proposer, partner, give, want, observerId = null) {
  const vw = LEARNED.valueWeights || DEFAULT_VALUE_WEIGHTS;
  // observerId（判断するボット自身）から見える情報のみで勝率を算出（敵の秘密発展カードは見ない！）
  const beforeProbs = predictWinProbs(game, vw, observerId);
  const propBuildBefore = countImmediateBuilds(game, proposer);
  const partBuildBefore = countImmediateBuilds(game, partner);

  // 仮に交換を適用して勝率と即時建設可能度を評価（finally で必ず復元）
  for (const r of RESOURCES) {
    const g = give[r] || 0;
    const w = want[r] || 0;
    proposer.resources[r] = proposer.resources[r] - g + w;
    partner.resources[r] = partner.resources[r] + g - w;
  }

  let afterProbs;
  let propBuildAfter;
  let partBuildAfter;
  try {
    afterProbs = predictWinProbs(game, vw, observerId);
    propBuildAfter = countImmediateBuilds(game, proposer);
    partBuildAfter = countImmediateBuilds(game, partner);
  } finally {
    for (const r of RESOURCES) {
      const g = give[r] || 0;
      const w = want[r] || 0;
      proposer.resources[r] = proposer.resources[r] + g - w;
      partner.resources[r] = partner.resources[r] - g + w;
    }
  }

  // 勝率変化（確率差分）＋ 即時建設が解放される実益ボーナス
  const proposerDelta = (afterProbs[proposer.id] - beforeProbs[proposer.id]) + Math.max(0, propBuildAfter - propBuildBefore) * 0.012;
  const partnerDelta = (afterProbs[partner.id] - beforeProbs[partner.id]) + Math.max(0, partBuildAfter - partBuildBefore) * 0.012;

  return {
    proposerDelta,
    partnerDelta,
    proposerAfterProb: afterProbs[proposer.id],
    partnerAfterProb: afterProbs[partner.id],
    isWinWin:
      partnerDelta > 0.002 &&
      proposerDelta > 0.001 &&
      afterProbs[proposer.id] < 0.65 &&
      proposerDelta <= partnerDelta + 0.055,
  };
}

function stepBot(game, weightsByPlayerId = null) {
  if (game.phase === 'finished') return false;

  // 1. 騎士カタン：投降兵の騎士選択・蛮族都市選択・進歩カード上限超過(5枚以上)の破棄・水道橋選択・7バースト破棄
  if (game.phase === 'ck_deserter_choose') {
    const victimId = game.ck?.deserterTargetId;
    const victim = victimId ? game.getPlayer(victimId) : null;
    if (victim && victim.isBot) {
      const vKnights = game.board.vertices
        .filter((v) => v.knight && v.knight.owner === victim.id)
        .sort((a, b) => a.knight.level - b.knight.level || (a.knight.active ? 1 : 0) - (b.knight.active ? 1 : 0));
      if (vKnights.length > 0) {
        game.chooseDeserterKnight(victim.id, vKnights[0].id);
        return true;
      }
    }
    return false;
  }

  if (game.phase === 'ck_barbarian_city') {
    for (const pid of [...(game.ck?.pendingBarbarianCity || [])]) {
      const p = game.getPlayer(pid);
      if (p && p.isBot) {
        const cities = game.board.vertices.filter((v) => v.owner === pid && v.building === 'city' && !v.metropolis);
        if (cities.length > 0) {
          game.chooseBarbarianCity(pid, cities[0].id);
          return true;
        }
      }
    }
    return false;
  }

  if (game.phase === 'ck_discard_progress') {
    for (const pid of [...(game.ck?.pendingProgressDiscard || [])]) {
      const p = game.getPlayer(pid);
      if (p && p.isBot && p.progressCards.length > 4) {
        // 既に自分が商人を持っている2枚目の商人や、今すぐ使いにくいカードを優先して戻す
        const sorted = [...p.progressCards].sort((a, b) => {
          const valA = a.type === 'alchemist' ? 9 : a.type === 'crane' ? 8 : a.type === 'medicine' ? 8 : a.type === 'merchant' && game.ck.merchantOwnerId === pid ? 1 : 5;
          const valB = b.type === 'alchemist' ? 9 : b.type === 'crane' ? 8 : b.type === 'medicine' ? 8 : b.type === 'merchant' && game.ck.merchantOwnerId === pid ? 1 : 5;
          return valA - valB;
        });
        game.discardProgressCard(pid, sorted[0].id);
        return true;
      }
    }
    return false;
  }

  if (game.phase === 'sf_gold') {
    for (const pid of Object.keys(game.sf?.pendingGold || {})) {
      const p = game.getPlayer(pid);
      if (p && p.isBot) {
        // 都市・開拓地・船の建設にあと1枚足りない資源を優先選択！
        const goals = [BUILD_COSTS.city, BUILD_COSTS.settlement, BUILD_COSTS.ship];
        let bestRes = null;
        for (const cost of goals) {
          const miss = RESOURCES.filter((r) => (p.resources[r] || 0) < (cost[r] || 0) && (game.bank[r] || 0) > 0);
          if (miss.length === 1) { bestRes = miss[0]; break; }
        }
        if (!bestRes) {
          bestRes = [...RESOURCES]
            .filter((r) => (game.bank[r] || 0) > 0)
            .sort((a, b) => ((a === 'wheat' || a === 'ore') ? -0.5 : 0) - ((b === 'wheat' || b === 'ore') ? -0.5 : 0) || (p.resources[a] - p.resources[b]))[0]
            || RESOURCES[0];
        }
        game.chooseGoldResource(pid, bestRes);
        return true;
      }
    }
    return false;
  }

  if (game.phase === 'ck_aqueduct') {
    for (const pid of [...(game.ck?.pendingAqueduct || [])]) {
      const p = game.getPlayer(pid);
      if (p && p.isBot) {
        const leastRes = [...RESOURCES].sort((a, b) => p.resources[a] - p.resources[b])[0];
        game.chooseAqueductResource(pid, leastRes);
        return true;
      }
    }
    return false;
  }

  if (game.phase === 'discard') {
    for (const [pid, need] of Object.entries(game.pendingDiscards)) {
      const p = game.getPlayer(pid);
      if (p && p.isBot) {
        const w = (weightsByPlayerId && weightsByPlayerId[pid]) || LEARNED.weights;
        const discards = { wood: 0, brick: 0, sheep: 0, wheat: 0, ore: 0, cloth: 0, paper: 0, coin: 0 };
        let left = need;
        while (left > 0) {
          const sorted = [...RESOURCES]
            .filter((r) => p.resources[r] - discards[r] > 0)
            .sort((a, b) => {
              const remA = p.resources[a] - discards[a];
              const remB = p.resources[b] - discards[b];
              const valA = (a === 'wheat' || a === 'ore') ? w.keepWheatOreOnDiscard : 1.0;
              const valB = (b === 'wheat' || b === 'ore') ? w.keepWheatOreOnDiscard : 1.0;
              return (remB / valB) - (remA / valA);
            });
          if (sorted.length > 0) {
            discards[sorted[0]] += 1;
          } else {
            const commAvail = COMMODITIES.filter((cm) => (p.commodities?.[cm] || 0) - discards[cm] > 0);
            if (commAvail.length === 0) break;
            discards[commAvail[0]] += 1;
          }
          left -= 1;
        }
        game.discardResources(pid, discards);
        return true;
      }
    }
    return false;
  }

  // 2. 進行中の交渉にBotがpendingなら Win-Win (V(s)勝率上昇) で判定し、提案者がBotなら確定
  if (game.activeTrade) {
    const proposer = game.getPlayer(game.activeTrade.fromId);
    for (const [pid, status] of Object.entries(game.activeTrade.responses)) {
      const p = game.getPlayer(pid);
      if (p && p.isBot && status === 'pending') {
        const canAccept = game._hasAllCards(p, game.activeTrade.want);
        const proposerVP = game.calcVP(game.activeTrade.fromId, false);
        let accept = false;
        if (canAccept && proposer && proposerVP < 9) {
          const ev = evaluateWinWinTrade(game, proposer, p, game.activeTrade.give, game.activeTrade.want, p.id);
          accept = ev.isWinWin;
        }
        game.respondTrade(pid, accept);
        return true;
      }
    }
    if (proposer && proposer.isBot) {
      // 人間を含む全対象プレイヤーが承諾/断るを押し終わるまで必ず待つ！
      const anyPending = Object.values(game.activeTrade.responses).some((s) => s === 'pending');
      if (anyPending) {
        return false; // 人間の応答待ち
      }
      const acceptedPids = Object.keys(game.activeTrade.responses).filter((id) => game.activeTrade.responses[id] === 'accepted');
      if (acceptedPids.length > 0) {
        // 複数人（人間＋他AI等）が承諾した場合、提案AIにとって最も勝率が高くなる相手を選んで確定！
        let bestPid = acceptedPids[0];
        let bestProb = -1;
        for (const aid of acceptedPids) {
          const cand = game.getPlayer(aid);
          if (!cand || !game._hasAllCards(cand, game.activeTrade.want)) continue;
          const ev = evaluateWinWinTrade(game, proposer, cand, game.activeTrade.give, game.activeTrade.want, proposer.id);
          if (ev.proposerAfterProb > bestProb) {
            bestProb = ev.proposerAfterProb;
            bestPid = aid;
          }
        }
        game.confirmTrade(proposer.id, bestPid);
        return true;
      }
      game.cancelTrade(proposer.id);
      return true;
    }
  }

  const cur = game.currentPlayer();
  if (!cur || !cur.isBot) return false;
  const defaultW = (game.isCk || game.mode === 'ck' || game.mode === 'ck_seafarers') ? LEARNED.ckWeights : LEARNED.weights;
  const w = (weightsByPlayerId && weightsByPlayerId[cur.id]) || defaultW;

  // 2.5 先手決めサイコロ
  if (game.phase === 'order_roll') {
    game.rollForOrder(cur.id);
    return true;
  }

  // 3. 初期配置
  if (game.phase === 'setup_settlement') {
    const valid = game.getValidSetupSettlements();
    valid.sort((a, b) => vertexScore(game, b, w, cur.id) - vertexScore(game, a, w, cur.id));
    game.placeSetupSettlement(cur.id, valid[0]);
    return true;
  }
  if (game.phase === 'setup_road') {
    const valid = game.getValidSetupRoads(game.lastSetupSettlementId);
    valid.sort((a, b) => edgeScore(game, b, w, cur.id) - edgeScore(game, a, w, cur.id));
    game.placeSetupRoad(cur.id, valid[0]);
    return true;
  }

  // 3.5 脱走兵による無料騎士配置フェーズ
  if (game.phase === 'ck_place_knight') {
    const spots = game.getValidFreeKnightSpots(cur.id);
    if (spots.length > 0) {
      game.placeFreeKnight(cur.id, spots[0]);
      return true;
    }
    game.phase = 'main';
    return true;
  }

  // 4. サイコロ前（騎士でブロック解除または最大騎士力狙い、騎士カタンの錬金術も発動可）
  if (game.phase === 'pre_roll') {
    if ((game.isCk || game.mode === 'ck' || game.mode === 'ck_seafarers') && cur.progressCards) {
      const alch = cur.progressCards.find((c) => c.type === 'alchemist');
      if (alch) {
        const bestDice = chooseBestAlchemistDice(game, cur);
        game.playProgressCard(cur.id, alch.id, bestDice);
        return true;
      }
    }
    const robberHex = (game.board.robberHexId !== null && game.board.robberHexId !== undefined)
      ? game.board.hexes[game.board.robberHexId]
      : null;
    const isBlockingMe = !!(robberHex && robberHex.vertexIds.some((vid) => game.board.vertices[vid].owner === cur.id));
    const knight = cur.devCards.find((c) => !c.played && c.type === 'knight' && c.boughtTurn < game.turnNumber);
    if ((isBlockingMe || (cur.knightsPlayed >= 2 && game.largestArmyHolder !== cur.id)) && knight && !game.devCardPlayedThisTurn) {
      game.playDevCard(cur.id, knight.id);
      return true;
    }
    game.rollDice(cur.id);
    return true;
  }

  // 5. 盗賊移動（学習済みMLPの1手先読みで最も自分の勝率が上がるヘクスを選択！）
  if (game.phase === 'robber_move') {
    let bestHexId = null;
    let bestScore = -1e9;
    const origRobber = game.board.robberHexId;
    const useMlp = w.useMlpSearch !== false;
    for (const h of game.board.hexes) {
      if (h.terrain === 'sea' || h.terrain === 'fog') continue; // Botは基本陸の生産タイルを盗賊で止める
      if (h.id === origRobber) continue;
      let hurtsSelf = false;
      let stealBonus = 0;
      let heurSc = 0;
      for (const vid of h.vertexIds) {
        const v = game.board.vertices[vid];
        if (!v.owner) continue;
        if (v.owner === cur.id) {
          hurtsSelf = true;
        } else {
          const op = game.getPlayer(v.owner);
          const mult = v.building === 'city' ? 2 : 1;
          const opVp = game.calcVP(op.id, false);
          heurSc += mult * (DICE_PIPS[h.number] || 0) * (1 + opVp * 0.3);
          if (game.getPlayerHandCount(op) > 0) {
            stealBonus = Math.max(stealBonus, 0.008 + opVp * 0.0015);
            heurSc += 4;
          }
        }
      }
      let sc;
      if (useMlp) {
        game.board.robberHexId = h.id;
        const p = predictWinProbs(game, LEARNED.valueWeights, cur.id)[cur.id] || 0;
        sc = p + stealBonus - (hurtsSelf ? 0.15 : 0);
      } else {
        sc = heurSc - (hurtsSelf ? 60 : 0);
      }
      if (sc > bestScore) {
        bestScore = sc;
        bestHexId = h.id;
      }
    }
    game.board.robberHexId = origRobber;
    game.moveRobber(cur.id, bestHexId ?? 0);
    return true;
  }

  // 6. 盗賊強奪
  if (game.phase === 'robber_steal') {
    const targets = [...game.stealTargets].sort((a, b) => game.calcVP(b, false) - game.calcVP(a, false));
    game.stealFrom(cur.id, targets[0]);
    return true;
  }

  // 7. 街道建設カード効果中（航海者版では新島へ近づくなら船を優先無料建造！）
  if (game.phase === 'road_building') {
    const validRoads = game.getValidRoads(cur.id);
    const validShips = game.isSeafarers ? game.getValidShips(cur.id) : [];
    if (validShips.length > 0) {
      validShips.sort((a, b) => scoreShipEdge(game, cur, b) - scoreShipEdge(game, cur, a));
      const bestShipSc = scoreShipEdge(game, cur, validShips[0]);
      if (validRoads.length === 0 || bestShipSc >= 40) {
        game.buildShip(cur.id, validShips[0], true);
        return true;
      }
    }
    if (validRoads.length > 0) {
      validRoads.sort((a, b) => edgeScore(game, b, w, cur.id) - edgeScore(game, a, w, cur.id));
      game.buildRoad(cur.id, validRoads[0], true);
      return true;
    }
    return false;
  }

  // 8. メインフェーズ
  if (game.phase === 'main') {
    // まず発展カード使用（収穫・独占は建設前に使うと即建設できる！）
    if (!game.devCardPlayedThisTurn) {
      const playable = cur.devCards.find((c) => !c.played && c.type !== 'vp' && c.boughtTurn < game.turnNumber);
      if (playable) {
        if (playable.type === 'year_of_plenty') {
          const sorted = [...RESOURCES].sort((a, b) => {
            const needA = (a === 'ore' || a === 'wheat') ? -1 : 0;
            const needB = (b === 'ore' || b === 'wheat') ? -1 : 0;
            return (cur.resources[a] + needA) - (cur.resources[b] + needB);
          });
          game.playDevCard(cur.id, playable.id, { r1: sorted[0], r2: sorted[1] });
          return true;
        }
        if (playable.type === 'monopoly') {
          let bestRes = 'wheat';
          let bestCnt = -1;
          for (const r of RESOURCES) {
            const cnt = game.players.filter((p) => p.id !== cur.id).reduce((s, p) => s + p.resources[r], 0);
            if (cnt > bestCnt) { bestCnt = cnt; bestRes = r; }
          }
          if (bestCnt >= 2) {
            game.playDevCard(cur.id, playable.id, { resource: bestRes });
            return true;
          }
        }
        const roadsNow = game.getValidRoads(cur.id);
        if (playable.type === 'road_building' && cur.roadsLeft > 0 && roadsNow.length > 0) {
          game.playDevCard(cur.id, playable.id);
          return true;
        }
        if (playable.type === 'knight') {
          game.playDevCard(cur.id, playable.id);
          return true;
        }
      }
    }

    // 0. リーサル最優先チェック（この1手で即勝利できるなら迷わず実行！）
    const curVP = game.calcVP(cur.id, true);
    const needVP = (game.winningVP || 10) - curVP;
    if (needVP <= 3) {
      const lethalSettles = game.getValidSettlements(cur.id);
      if (game.isSeafarers && lethalSettles.length > 0 && hasResources(cur.resources, BUILD_COSTS.settlement)) {
        const discoveredLethal = new Set(cur.discoveredIslands || []);
        const newIslandSpot = lethalSettles.find((vid) => (game.board.vertices[vid]?.islandIds || []).some((id) => id >= 0 && !discoveredLethal.has(id)));
        if (newIslandSpot !== undefined) {
          game.buildSettlement(cur.id, newIslandSpot);
          return true;
        }
      }
    }
    if (needVP <= 2) {
      const lethalCities = game.getValidCities(cur.id);
      if (needVP <= 1 && lethalCities.length > 0 && hasResources(cur.resources, BUILD_COSTS.city)) {
        game.buildCity(cur.id, lethalCities[0]);
        return true;
      }
      const lethalSettles = game.getValidSettlements(cur.id);
      if (needVP <= 1 && lethalSettles.length > 0 && hasResources(cur.resources, BUILD_COSTS.settlement)) {
        game.buildSettlement(cur.id, lethalSettles[0]);
        return true;
      }
      if ((game.isCk || game.mode === 'ck' || game.mode === 'ck_seafarers') && needVP <= 1 && (cur.resources.ore || 0) >= 2 && (cur.resources.wheat || 0) >= 1 && lethalCities.length > 0) {
        const medCard = (cur.progressCards || []).find((c) => c.type === 'medicine');
        if (medCard) {
          game.playProgressCard(cur.id, medCard.id, { vertexId: lethalCities[0] });
          return true;
        }
      }
      if ((game.isCk || game.mode === 'ck' || game.mode === 'ck_seafarers') && needVP <= 1 && game.ck.merchantOwnerId !== cur.id) {
        const mCard = (cur.progressCards || []).find((c) => c.type === 'merchant');
        const mHexes = mCard ? game.getValidMerchantHexes(cur.id) : [];
        if (mCard && mHexes.length > 0) {
          game.playProgressCard(cur.id, mCard.id, { hexId: mHexes[0] });
          return true;
        }
      }
      if ((game.isCk || game.mode === 'ck' || game.mode === 'ck_seafarers') && game.board.vertices.some((v) => v.owner === cur.id && v.building === 'city' && !v.metropolis)) {
        for (const [tk, cm] of [['science', 'paper'], ['trade', 'cloth'], ['politics', 'coin']]) {
          const lv = cur.cityTracks[tk] || 0;
          if (lv >= 5) continue;
          const curM = game.ck.metropolis[tk];
          const winsMetro = lv + 1 >= 4 && (!curM || (curM.ownerId !== cur.id && lv + 1 > curM.level));
          const cost = Math.max(1, lv + 1 - (cur.craneDiscount ? 1 : 0));
          if (winsMetro && (cur.commodities[cm] || 0) >= cost) {
            game.upgradeCityTrack(cur.id, tk);
            return true;
          }
        }
      }
    }

    // 騎士カタン（Cities & Knights）専用アクション
    if ((game.isCk || game.mode === 'ck' || game.mode === 'ck_seafarers')) {
      // 0. 緊急蛮族防衛：初回の蛮族襲来で初期都市を失うのは致命的！
      //    barbarianPos >= 1 で騎士0体、barbarianPos >= 2 で活性戦力0、または barbarianPos >= 3 で全体防衛不足/最低戦力なら最優先で騎士を活性化・雇用・昇格！
      const totalCities = game.board.vertices.filter((v) => v.owner && v.building === 'city').length;
      const totalActive = game.players.reduce((s, pl) => s + game._getActiveKnightStrength(pl.id), 0);
      const myActiveStr = game._getActiveKnightStrength(cur.id);
      const myTotalKnights = game.board.vertices.filter((v) => v.knight && v.knight.owner === cur.id).length;
      const minActiveStr = Math.min(...game.players.map((pl) => game._getActiveKnightStrength(pl.id)));
      const myHasVulnCity = game.board.vertices.some((v) => v.owner === cur.id && v.building === 'city' && !v.metropolis);
      const barbarianUrgent = myHasVulnCity && (
        (game.ck.barbarianPos >= 3 && (totalActive < totalCities || myActiveStr <= minActiveStr)) ||
        (game.ck.barbarianPos >= 2 && myActiveStr === 0) ||
        (game.ck.barbarianPos >= 1 && myTotalKnights === 0)
      );
      if (barbarianUrgent) {
        const actUrgent = game.getValidActivateKnights(cur.id);
        if (actUrgent.length > 0) { game.activateKnight(cur.id, actUrgent[0]); return true; }
        const hireUrgent = game.getValidKnightSpots(cur.id);
        if (hireUrgent.length > 0) { game.buildKnight(cur.id, hireUrgent[0]); return true; }
        if (game.ck.barbarianPos >= 4 && totalActive < totalCities) {
          const promUrgent = game.getValidPromoteKnights(cur.id);
          if (promUrgent.length > 0) { game.promoteKnight(cur.id, promUrgent[0]); return true; }
        }
        // 資源が足りず騎士を用意できない場合は、他の建設に資源を使う前に銀行貿易で確保を試みる
        if (game.ck.barbarianPos >= 2 && (myActiveStr === 0 || (game.ck.barbarianPos >= 4 && myActiveStr <= minActiveStr && totalActive < totalCities))) {
          if (tryGoalBankTrade(game, cur, w, true)) return true;
        }
      }

      // 0.5. 都市0個リカバリー：蛮族で都市を失って0個になった場合は交易品が止まるため、安全なら都市建設を最優先！
      const myCitiesNow = game.board.vertices.filter((v) => v.owner === cur.id && v.building === 'city').length;
      if (myCitiesNow === 0 && isCitySafeFromBarbarians(game, cur)) {
        const recoverCities = game.getValidCities(cur.id);
        if (recoverCities.length > 0 && hasResources(cur.resources, BUILD_COSTS.city)) {
          recoverCities.sort((a, b) => vertexScore(game, b, w, cur.id) - vertexScore(game, a, w, cur.id));
          game.buildCity(cur.id, recoverCities[0]);
          return true;
        }
      }

      // 1. 進歩カードがあれば賢い対象を選んで積極使用
      if (cur.progressCards && cur.progressCards.length > 0) {
        for (const pc of cur.progressCards) {
          if (pc.type === 'alchemist') continue; // pre_roll専用
          const smartOpts = buildSmartProgressOptions(game, cur, pc);
          if (smartOpts === null) continue;
          try {
            game.playProgressCard(cur.id, pc.id, smartOpts);
            return true;
          } catch {
            // 条件未達なら次のカードを試す
          }
        }
      }
      // 2. 交易品が貯まっていれば都市開発（0→1解放・科学Lv3水道橋・Lv4メトロポリスを優先し、不要なLv5は温存！）
      const hasCity = game.board.vertices.some((v) => v.owner === cur.id && v.building === 'city');
      if (hasCity) {
        const trackPairs = [
          ['science', 'paper', w.ckSciencePriority || 2.1],
          ['trade', 'cloth', w.ckTradePriority || 1.0],
          ['politics', 'coin', w.ckPoliticsPriority || 1.25],
        ].sort((a, b) => {
          const scoreTrack = ([tk, , prio]) => {
            const lv = cur.cityTracks[tk] || 0;
            if (lv === 0) return prio + 3.5; // 0→1はコスト1で出目1・2解放（コスパ最強）
            if (lv === 2) return prio + (tk === 'science' ? 5.5 : 3.0); // 2→3は特殊能力解放
            if (lv === 3 && !game.ck.metropolis[tk]) return prio + 10.0; // 3→4はメトロポリス+2VP
            if (lv === 4) {
              const curM = game.ck.metropolis[tk];
              const stealsMetro = curM && curM.ownerId !== cur.id && curM.level < 5;
              return stealsMetro ? prio + 9.0 : prio - 4.0; // 不要なLv5は低優先
            }
            return prio;
          };
          return scoreTrack(b) - scoreTrack(a);
        });
        const handTotalNow = game.getPlayerHandCount(cur);
        const handLimitNow = 7 + (cur.cityWalls || 0) * 2;
        for (const [tk, cm] of trackPairs) {
          const lv = cur.cityTracks[tk] || 0;
          const reqCost = Math.max(0, lv + 1 - (cur.craneDiscount ? 1 : 0));
          if (lv < 5 && (cur.commodities[cm] || 0) >= reqCost) {
            // Lv4→5はコスト5枚と重いため、メトロポリス奪取/防衛が必要か、バースト回避のときだけ実行
            if (lv === 4 && reqCost >= 4) {
              const curM = game.ck.metropolis[tk];
              const stealsMetro = curM && curM.ownerId !== cur.id && curM.level < 5;
              const oppThreat = game.players.some((op) => op.id !== cur.id && (op.cityTracks?.[tk] || 0) >= 3);
              if (!stealsMetro && !oppThreat && handTotalNow <= handLimitNow) continue;
            }
            game.upgradeCityTrack(cur.id, tk);
            return true;
          }
        }
        // あと1枚の交易品で Lv1(0→1) / Lv3(水道橋等) / Lv4(メトロポリス+2VP) に到達できるなら、余剰カードで銀行貿易して即開発！
        const ratiosCk = game.getTradeRatios(cur.id);
        for (const [tk, cm] of trackPairs) {
          const lv = cur.cityTracks[tk] || 0;
          const reqCost = Math.max(0, lv + 1 - (cur.craneDiscount ? 1 : 0));
          if ((lv === 0 || (lv >= 2 && lv < 4)) && (cur.commodities[cm] || 0) === reqCost - 1 && (game.bank[cm] || 0) > 0) {
            const donor = [...RESOURCES, ...COMMODITIES].find((k) => {
              if (k === cm) return false;
              const r = ratiosCk[k] || 4;
              // 他の有用な交易品を壊さないように、資源または不要交易品を優先
              if (COMMODITIES.includes(k) && game._getCardCount(cur, k) < r) return false;
              return game._getCardCount(cur, k) >= r;
            });
            if (donor) {
              game.bankTrade(cur.id, donor, cm);
              return true;
            }
          }
        }
      }
      // 2.5 都市化（開拓地→都市）は交易品産出の要なので、非緊急の騎士や街道より優先！（ただし蛮族襲来寸前の自爆都市化は回避）
      const ckCitiesNow = game.getValidCities(cur.id);
      if (ckCitiesNow.length > 0 && hasResources(cur.resources, BUILD_COSTS.city) && isCitySafeFromBarbarians(game, cur)) {
        ckCitiesNow.sort((a, b) => vertexScore(game, b, w, cur.id) - vertexScore(game, a, w, cur.id));
        game.buildCity(cur.id, ckCitiesNow[0]);
        return true;
      }
      // 2.6 開拓地建設：置ける場所と資源があるなら非緊急の騎士昇格/城壁/温存より優先して即建設！
      //     （ただし蛮族襲来が迫っていて自分の活性騎士が0のときは防衛優先）
      const ckSettlesNow = game.getValidSettlements(cur.id);
      if (ckSettlesNow.length > 0 && hasResources(cur.resources, BUILD_COSTS.settlement) && !(myHasVulnCity && myActiveStr === 0 && game.ck.barbarianPos >= 3)) {
        const discSetCk = new Set(cur.discoveredIslands || []);
        ckSettlesNow.sort((a, b) => {
          const newA = (game.isSeafarers && (game.board.vertices[a]?.islandIds || []).some((id) => id >= 0 && !discSetCk.has(id))) ? 100 : 0;
          const newB = (game.isSeafarers && (game.board.vertices[b]?.islandIds || []).some((id) => id >= 0 && !discSetCk.has(id))) ? 100 : 0;
          return (newB + vertexScore(game, b, w, cur.id)) - (newA + vertexScore(game, a, w, cur.id));
        });
        game.buildSettlement(cur.id, ckSettlesNow[0]);
        return true;
      }
      // 3. 蛮族防衛＆盗賊対策：騎士の活性化・昇格・雇用・移動（都市0個で再建中なら新規雇用は控えめに）
      const alertPos = w.ckBarbarianAlertPos || 3;
      const defTarget = w.ckKnightDefenseTarget || 2;
      const promTarget = w.ckPromoteTarget || 3;
      const actK = game.getValidActivateKnights(cur.id);
      if (actK.length > 0 && (game.ck.barbarianPos >= alertPos || game._getActiveKnightStrength(cur.id) < defTarget)) {
        game.activateKnight(cur.id, actK[0]);
        return true;
      }
      const chaseK = game.getValidChaseRobberKnights(cur.id);
      if (chaseK.length > 0) {
        game.knightChaseRobber(cur.id, chaseK[0]);
        return true;
      }
      const promK = game.getValidPromoteKnights(cur.id);
      if (myCitiesNow > 0 && promK.length > 0 && game._getActiveKnightStrength(cur.id) < promTarget) {
        game.promoteKnight(cur.id, promK[0]);
        return true;
      }
      const spotK = game.getValidKnightSpots(cur.id);
      if (myCitiesNow > 0 && spotK.length > 0 && (game._getActiveKnightStrength(cur.id) < defTarget || game.ck.barbarianPos >= Math.min(6, alertPos + 1))) {
        game.buildKnight(cur.id, spotK[0]);
        return true;
      }
      // 3.5. 活性騎士で相手の弱い騎士を追い出せるなら撃退！
      const moveKnights = game.getValidMoveKnights(cur.id);
      for (const mkId of moveKnights) {
        const targets = game.getValidKnightMoveTargets(cur.id, mkId);
        const enemyTarget = targets.find((tid) => game.board.vertices[tid]?.knight && game.board.vertices[tid].knight.owner !== cur.id);
        if (enemyTarget !== undefined) {
          game.moveKnight(cur.id, mkId, enemyTarget);
          return true;
        }
      }
      // 4. 手札が多いなら城壁建設（バースト上限+2。ただし開拓地予定地がなく街道を伸ばしたい序盤は煉瓦を温存）
      const wallV = game.getValidCityWalls(cur.id);
      const handNowCk = game.getPlayerHandCount(cur);
      const wallLimitCk = 7 + (cur.cityWalls || 0) * 2;
      if (wallV.length > 0 && handNowCk >= Math.max(w.ckWallHandThreshold || 6, wallLimitCk - 1)) {
        game.buildCityWall(cur.id, wallV[0]);
        return true;
      }
    }

    // 航海者版：船の無料移動（1ターン1隻）を建設判断の前に実行し、新島開拓地予定地を即確保！
    if (game.isSeafarers && !game.sf?.shipMovedThisTurn) {
      const movable = game.getValidMovableShips(cur.id);
      let bestMove = null;
      let bestGain = 12;
      for (const fromId of movable) {
        const curSc = scoreShipEdge(game, cur, fromId);
        const dsts = game.getValidShips(cur.id, fromId);
        for (const toId of dsts) {
          const gain = scoreShipEdge(game, cur, toId) - curSc;
          if (gain > bestGain) {
            bestGain = gain;
            bestMove = { fromId, toId };
          }
        }
      }
      if (bestMove) {
        game.moveShip(cur.id, bestMove.fromId, bestMove.toId);
        return true;
      }
    }

    // 重み付き建設・購入（useMlpSearch有効時は学習済みMLP 1-ply先読みで最善手＋温存を直接比較！）
    const cities = game.getValidCities(cur.id);
    const settlements = game.getValidSettlements(cur.id);
    const roads = game.getValidRoads(cur.id);
    const handTotalMain = game.getPlayerHandCount(cur);
    const isCkMain = (game.isCk || game.mode === 'ck' || game.mode === 'ck_seafarers');
    const handLimitMain = isCkMain ? 7 + (cur.cityWalls || 0) * 2 : 7;

    if (w.useMlpSearch !== false) {
      const baseProb = predictWinProbs(game, LEARNED.valueWeights, cur.id)[cur.id] || 0;
      // 手札が上限に近い/超過しているときはバースト回避のため建設を積極採用
      let bestProb = baseProb + (handTotalMain >= handLimitMain ? -0.015 : 0.0005);
      let bestRun = null;

      const evalInPlace = (applyFn, revertFn, runFn, tieBonus = 0) => {
        applyFn();
        try {
          const p = (predictWinProbs(game, LEARNED.valueWeights, cur.id)[cur.id] || 0) + tieBonus;
          if (p > bestProb) {
            bestProb = p;
            bestRun = runFn;
          }
        } finally {
          revertFn();
        }
      };

      // 1. 都市化候補（上位2頂点：騎士カタンで蛮族襲来寸前の自爆都市化は回避）
      if (cities.length > 0 && hasResources(cur.resources, BUILD_COSTS.city) && isCitySafeFromBarbarians(game, cur)) {
        cities.sort((a, b) => vertexScore(game, b, w, cur.id) - vertexScore(game, a, w, cur.id));
        for (const vid of cities.slice(0, 2)) {
          const v = game.board.vertices[vid];
          evalInPlace(
            () => {
              v.building = 'city'; cur.citiesLeft -= 1; cur.settlementsLeft += 1;
              cur.resources.wheat -= 2; cur.resources.ore -= 3;
            },
            () => {
              v.building = 'settlement'; cur.citiesLeft += 1; cur.settlementsLeft -= 1;
              cur.resources.wheat += 2; cur.resources.ore += 3;
            },
            () => game.buildCity(cur.id, vid),
            0.025
          );
        }
      }

      // 2. 開拓地候補（上位2頂点：航海者版の新島+2VPも正確にシミュレーション！）
      if (settlements.length > 0 && hasResources(cur.resources, BUILD_COSTS.settlement)) {
        settlements.sort((a, b) => vertexScore(game, b, w, cur.id) - vertexScore(game, a, w, cur.id));
        const discoveredSet = new Set(cur.discoveredIslands || []);
        for (const vid of settlements.slice(0, 2)) {
          const v = game.board.vertices[vid];
          const isNewIsland = game.isSeafarers && (v.islandIds || []).some((id) => id >= 0 && !discoveredSet.has(id));
          evalInPlace(
            () => {
              v.owner = cur.id; v.building = 'settlement'; cur.settlementsLeft -= 1;
              cur.resources.wood -= 1; cur.resources.brick -= 1; cur.resources.sheep -= 1; cur.resources.wheat -= 1;
              if (isNewIsland) cur.islandBonusVP = (cur.islandBonusVP || 0) + 2;
            },
            () => {
              v.owner = null; v.building = null; cur.settlementsLeft += 1;
              cur.resources.wood += 1; cur.resources.brick += 1; cur.resources.sheep += 1; cur.resources.wheat += 1;
              if (isNewIsland) cur.islandBonusVP = Math.max(0, (cur.islandBonusVP || 0) - 2);
            },
            () => game.buildSettlement(cur.id, vid),
            isNewIsland ? 0.08 : 0.02
          );
        }
      }

      // 2.5 航海者版：新島・黄金の川・霧へ向かう船建造を陸の街道より優先評価！（すでに新島開拓地予定地があるなら開拓地資源を温存）
      const discoveredNow = new Set(cur.discoveredIslands || []);
      const hasNewIslandSettleSpot = settlements.some((vid) => (game.board.vertices[vid]?.islandIds || []).some((id) => id >= 0 && !discoveredNow.has(id)));
      if (game.isSeafarers && hasResources(cur.resources, BUILD_COSTS.ship) && (!hasNewIslandSettleSpot || handTotalMain >= handLimitMain)) {
        const validShips = game.getValidShips(cur.id);
        if (validShips.length > 0) {
          validShips.sort((a, b) => scoreShipEdge(game, cur, b) - scoreShipEdge(game, cur, a));
          const topShipId = validShips[0];
          const topShipSc = scoreShipEdge(game, cur, topShipId);
          if (topShipSc >= 30 || (settlements.length === 0 && handTotalMain >= 5)) {
            const e = game.board.edges[topShipId];
            const prevLen = cur.longestRoadLength || 0;
            const shipBonus = topShipSc >= 120 ? 0.055 : (topShipSc >= 50 ? 0.032 : 0.018);
            evalInPlace(
              () => {
                e.owner = cur.id; e.isShip = true; cur.shipsLeft -= 1; cur.longestRoadLength = prevLen + 1;
                cur.resources.wood -= 1; cur.resources.sheep -= 1;
              },
              () => {
                e.owner = null; e.isShip = false; cur.shipsLeft += 1; cur.longestRoadLength = prevLen;
                cur.resources.wood += 1; cur.resources.sheep += 1;
              },
              () => game.buildShip(cur.id, topShipId),
              shipBonus
            );
          }
        }
      }

      // 3. 騎士カタン：城壁候補（上位1都市）
      if (isCkMain) {
        const wallSpots = game.getValidCityWalls(cur.id);
        if (wallSpots.length > 0) {
          const wv = game.board.vertices[wallSpots[0]];
          evalInPlace(
            () => { wv.cityWall = true; cur.cityWalls += 1; cur.resources.brick -= 2; },
            () => { wv.cityWall = false; cur.cityWalls -= 1; cur.resources.brick += 2; },
            () => game.buildCityWall(cur.id, wallSpots[0]),
            0.005
          );
        }
      }

      // 4. 発展カード購入（通常カタン）
      if (!isCkMain && game.devDeck.length > 0 && hasResources(cur.resources, BUILD_COSTS.devCard)) {
        const dummy = { id: -999, type: 'knight', boughtTurn: game.turnNumber, played: false };
        evalInPlace(
          () => { cur.devCards.push(dummy); cur.resources.sheep -= 1; cur.resources.wheat -= 1; cur.resources.ore -= 1; },
          () => { cur.devCards.pop(); cur.resources.sheep += 1; cur.resources.wheat += 1; cur.resources.ore += 1; },
          () => game.buyDevCard(cur.id),
          0.004
        );
      }

      // 5. 街道建設（開拓地予定地がない・最長交易路圏内・手札過剰のとき上位2辺を評価）
      if (roads.length > 0 && hasResources(cur.resources, BUILD_COSTS.road) && (settlements.length === 0 || cur.longestRoadLength >= 4 || handTotalMain >= handLimitMain)) {
        roads.sort((a, b) => edgeScore(game, b, w, cur.id) - edgeScore(game, a, w, cur.id));
        const roadInvestBonus = settlements.length === 0 ? 0.025 : (handTotalMain >= handLimitMain ? 0.015 : 0.008);
        for (const eid of roads.slice(0, 2)) {
          const e = game.board.edges[eid];
          const prevLen = cur.longestRoadLength || 0;
          evalInPlace(
            () => {
              e.owner = cur.id; cur.roadsLeft -= 1; cur.longestRoadLength = prevLen + 1;
              cur.resources.wood -= 1; cur.resources.brick -= 1;
            },
            () => {
              e.owner = null; cur.roadsLeft += 1; cur.longestRoadLength = prevLen;
              cur.resources.wood += 1; cur.resources.brick += 1;
            },
            () => game.buildRoad(cur.id, eid),
            roadInvestBonus
          );
        }
      }

      if (bestRun) {
        bestRun();
        return true;
      }
    } else {
      const options = [];
      if (cities.length > 0 && hasResources(cur.resources, BUILD_COSTS.city) && isCitySafeFromBarbarians(game, cur)) {
        cities.sort((a, b) => vertexScore(game, b, w, cur.id) - vertexScore(game, a, w, cur.id));
        options.push({ score: w.cityBonus, run: () => game.buildCity(cur.id, cities[0]) });
      }
      if (settlements.length > 0 && hasResources(cur.resources, BUILD_COSTS.settlement)) {
        settlements.sort((a, b) => vertexScore(game, b, w, cur.id) - vertexScore(game, a, w, cur.id));
        options.push({ score: w.settlementBonus, run: () => game.buildSettlement(cur.id, settlements[0]) });
      }
      if (game.devDeck.length > 0 && hasResources(cur.resources, BUILD_COSTS.devCard)) {
        options.push({ score: w.devCardBonus, run: () => game.buyDevCard(cur.id) });
      }
      if (roads.length > 0 && hasResources(cur.resources, BUILD_COSTS.road) && (settlements.length === 0 || cur.longestRoadLength >= 4)) {
        roads.sort((a, b) => edgeScore(game, b, w, cur.id) - edgeScore(game, a, w, cur.id));
        options.push({ score: w.roadBonus, run: () => game.buildRoad(cur.id, roads[0]) });
      }
      if (options.length > 0) {
        options.sort((a, b) => b.score - a.score);
        options[0].run();
        return true;
      }
    }

    // 目標達成・バースト回避のための銀行/港トレード
    if (tryGoalBankTrade(game, cur, w)) return true;

    // 航海者版：フォールバック船建造（すでに新島開拓地予定地があるなら資源温存、バースト危機なら建造）
    if (game.isSeafarers && hasResources(cur.resources, BUILD_COSTS.ship)) {
      const discoveredFb = new Set(cur.discoveredIslands || []);
      const hasNewIslandFb = settlements.some((vid) => (game.board.vertices[vid]?.islandIds || []).some((id) => id >= 0 && !discoveredFb.has(id)));
      if (!hasNewIslandFb || handTotalMain >= handLimitMain) {
        const validShips = game.getValidShips(cur.id);
        if (validShips.length > 0) {
          validShips.sort((a, b) => scoreShipEdge(game, cur, b) - scoreShipEdge(game, cur, a));
          if (scoreShipEdge(game, cur, validShips[0]) >= 25 || handTotalMain >= handLimitMain) {
            game.buildShip(cur.id, validShips[0]);
            return true;
          }
        }
      }
    }

    // ボット同士のプレイヤー間交換（1ターン最大1回、あと1枚で都市/開拓地/蛮族防衛騎士/発展カードが建つ時）
    const tradeTurnKey = `${game.turnNumber}:${cur.id}`;
    if (!game.activeTrade && game._lastBotTradeTurn !== tradeTurnKey) {
      const goals = [];
      if (isCkMain) {
        const myHasVulnCityP = game.board.vertices.some((v) => v.owner === cur.id && v.building === 'city' && !v.metropolis);
        const myActiveStrP = game._getActiveKnightStrength(cur.id);
        if (myHasVulnCityP && myActiveStrP === 0 && game.ck.barbarianPos >= 2) {
          const hasInactiveKP = game.board.vertices.some((v) => v.knight && v.knight.owner === cur.id && !v.knight.active);
          if (hasInactiveKP) goals.push({ wheat: 1 });
          else if ((cur.knightsLeft?.[1] || 0) > 0 && game.getValidFreeKnightSpots(cur.id).length > 0) goals.push({ sheep: 1, ore: 1 });
        }
      }
      if (cities.length > 0) goals.push(BUILD_COSTS.city);
      if (settlements.length > 0) goals.push(BUILD_COSTS.settlement);
      if (!isCkMain && game.devDeck.length > 0) goals.push(BUILD_COSTS.devCard);
      for (const cost of goals) {
        const missing = RESOURCES.filter((r) => cur.resources[r] < (cost[r] || 0));
        if (missing.length === 1) {
          const wantRes = missing[0];
          const giveRes = RESOURCES.find((r) => r !== wantRes && cur.resources[r] - (cost[r] || 0) >= 1);
          if (giveRes) {
            // 互いに Win-Win（自分の視点のV(s)勝率が両方プラス）になる相手（人間・ボット両方！）を探す
            const winWinPartners = game.players.filter((op) => {
              if (op.id === cur.id || op.resources[wantRes] < 1 || game.calcVP(op.id, false) >= 9) return false;
              const ev = evaluateWinWinTrade(game, cur, op, { [giveRes]: 1 }, { [wantRes]: 1 }, cur.id);
              return ev.isWinWin;
            });
            if (winWinPartners.length > 0) {
              game._lastBotTradeTurn = tradeTurnKey;
              const hasHumanPartner = winWinPartners.some((op) => !op.isBot);
              // 人間が対象に含まれていて候補が複数いる場合は全員宛で提案（人間の返答を待ってからAIが選択！）
              const targetId = (hasHumanPartner && winWinPartners.length > 1) ? null : winWinPartners[0].id;
              game.proposeTrade(cur.id, { [giveRes]: 1 }, { [wantRes]: 1 }, targetId);
              return true;
            }
          }
        }
      }
    }

    game.endTurn(cur.id);
    return true;
  }

  return false;
}

module.exports = { stepBot, DEFAULT_WEIGHTS, reloadWeights, getLearnedInsights };
