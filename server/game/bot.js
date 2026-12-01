// カタンCPUボット（自己対戦で学習した戦略重みを使用）
const fs = require('fs');
const path = require('path');
const { RESOURCES, DICE_PIPS, BUILD_COSTS } = require('./constants');
const { totalCards, hasResources } = require('./engine');

const WEIGHTS_PATH = path.join(__dirname, 'bot_weights.json');

const DEFAULT_WEIGHTS = {
  pipWeight: 1.0,
  diversityWeight: 1.6,
  wheatOreWeight: 1.35,
  woodBrickWeight: 1.0,
  harborWeight: 1.1,
  cityBonus: 10,
  settlementBonus: 9,
  devCardBonus: 5.5,
  roadBonus: 4.0,
  bankTradeThreshold: 6,
};

function loadLearnedWeights() {
  try {
    if (fs.existsSync(WEIGHTS_PATH)) {
      const data = JSON.parse(fs.readFileSync(WEIGHTS_PATH, 'utf8'));
      if (data && data.bestWeights) {
        return { ...DEFAULT_WEIGHTS, ...data.bestWeights };
      }
    }
  } catch {
    // fallback to defaults
  }
  return { ...DEFAULT_WEIGHTS };
}

let CACHED_WEIGHTS = loadLearnedWeights();

function reloadWeights() {
  CACHED_WEIGHTS = loadLearnedWeights();
  return CACHED_WEIGHTS;
}

function vertexScore(game, vid, weights = CACHED_WEIGHTS, playerId = null) {
  const v = game.board.vertices[vid];
  let score = 0;
  const terrains = new Set();
  const ownedTerrains = new Set();

  if (playerId) {
    for (const ov of game.board.vertices) {
      if (ov.owner !== playerId) continue;
      for (const hid of ov.hexIds) {
        const h = game.board.hexes[hid];
        if (h.terrain !== 'desert') ownedTerrains.add(h.terrain);
      }
    }
  }

  for (const hid of v.hexIds) {
    const h = game.board.hexes[hid];
    if (h.terrain !== 'desert' && h.number) {
      const pips = DICE_PIPS[h.number] || 0;
      let resMult = 1.0;
      if (h.terrain === 'wheat' || h.terrain === 'ore') resMult = weights.wheatOreWeight;
      else if (h.terrain === 'wood' || h.terrain === 'brick') resMult = weights.woodBrickWeight;
      score += pips * weights.pipWeight * resMult;
      terrains.add(h.terrain);
      if (playerId && !ownedTerrains.has(h.terrain)) {
        score += weights.diversityWeight * 0.8;
      }
    }
  }
  score += terrains.size * weights.diversityWeight;
  if (v.harbor) score += weights.harborWeight;
  return score;
}

function stepBot(game, weightsByPlayerId = null) {
  if (game.phase === 'finished') return false;

  // 1. 7バースト破棄
  if (game.phase === 'discard') {
    for (const [pid, need] of Object.entries(game.pendingDiscards)) {
      const p = game.getPlayer(pid);
      if (p && p.isBot) {
        const discards = { wood: 0, brick: 0, sheep: 0, wheat: 0, ore: 0 };
        let left = need;
        while (left > 0) {
          const sorted = [...RESOURCES].sort((a, b) => (p.resources[b] - discards[b]) - (p.resources[a] - discards[a]));
          discards[sorted[0]] += 1;
          left -= 1;
        }
        game.discardResources(pid, discards);
        return true;
      }
    }
    return false;
  }

  // 2. 進行中の交渉にBotがpendingなら応答
  if (game.activeTrade) {
    for (const [pid, status] of Object.entries(game.activeTrade.responses)) {
      const p = game.getPlayer(pid);
      if (p && p.isBot && status === 'pending') {
        const canAccept = hasResources(p.resources, game.activeTrade.want);
        const wantsSum = totalCards(game.activeTrade.want);
        const givesSum = totalCards(game.activeTrade.give);
        const accept = canAccept && givesSum >= wantsSum;
        game.respondTrade(pid, accept);
        return true;
      }
    }
  }

  const cur = game.currentPlayer();
  if (!cur || !cur.isBot) return false;
  const w = (weightsByPlayerId && weightsByPlayerId[cur.id]) || CACHED_WEIGHTS;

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
    // 次の良い頂点へ向かう辺を優先
    valid.sort((a, b) => {
      const ea = game.board.edges[a];
      const eb = game.board.edges[b];
      const va = ea.v1 === game.lastSetupSettlementId ? ea.v2 : ea.v1;
      const vb = eb.v1 === game.lastSetupSettlementId ? eb.v2 : eb.v1;
      return vertexScore(game, vb, w, cur.id) - vertexScore(game, va, w, cur.id);
    });
    game.placeSetupRoad(cur.id, valid[0]);
    return true;
  }

  // 4. サイコロ前（騎士で自分のブロック解除を優先）
  if (game.phase === 'pre_roll') {
    const robberHex = game.board.hexes[game.board.robberHexId];
    const isBlockingMe = robberHex.vertexIds.some((vid) => game.board.vertices[vid].owner === cur.id);
    const knight = cur.devCards.find((c) => !c.played && c.type === 'knight' && c.boughtTurn < game.turnNumber);
    if (isBlockingMe && knight && !game.devCardPlayedThisTurn) {
      game.playDevCard(cur.id, knight.id);
      return true;
    }
    game.rollDice(cur.id);
    return true;
  }

  // 5. 盗賊移動（VPトップの相手を最優先で妨害）
  if (game.phase === 'robber_move') {
    let bestHexId = null;
    let bestScore = -999;
    for (const h of game.board.hexes) {
      if (h.id === game.board.robberHexId) continue;
      let sc = 0;
      let hurtsSelf = false;
      for (const vid of h.vertexIds) {
        const v = game.board.vertices[vid];
        if (!v.owner) continue;
        if (v.owner === cur.id) {
          hurtsSelf = true;
        } else {
          const op = game.getPlayer(v.owner);
          const mult = v.building === 'city' ? 2 : 1;
          sc += mult * (DICE_PIPS[h.number] || 0) * (1 + game.calcVP(op.id, false) * 0.25);
          if (totalCards(op.resources) > 0) sc += 3.5;
        }
      }
      if (hurtsSelf) sc -= 50;
      if (sc > bestScore) {
        bestScore = sc;
        bestHexId = h.id;
      }
    }
    game.moveRobber(cur.id, bestHexId ?? 0);
    return true;
  }

  // 6. 盗賊強奪
  if (game.phase === 'robber_steal') {
    const targets = [...game.stealTargets].sort((a, b) => game.calcVP(b, false) - game.calcVP(a, false));
    game.stealFrom(cur.id, targets[0]);
    return true;
  }

  // 7. 街道建設カード効果中
  if (game.phase === 'road_building') {
    const valid = game.getValidRoads(cur.id);
    if (valid.length > 0) {
      game.buildRoad(cur.id, valid[0], true);
      return true;
    }
    return false;
  }

  // 8. メインフェーズ：重み付きアクション選択
  if (game.phase === 'main') {
    const cities = game.getValidCities(cur.id);
    const settlements = game.getValidSettlements(cur.id);
    const roads = game.getValidRoads(cur.id);

    const options = [];
    if (cities.length > 0 && hasResources(cur.resources, BUILD_COSTS.city)) {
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
    if (roads.length > 0 && hasResources(cur.resources, BUILD_COSTS.road) && settlements.length === 0) {
      options.push({ score: w.roadBonus, run: () => game.buildRoad(cur.id, roads[Math.floor(Math.random() * roads.length)]) });
    }

    if (options.length > 0) {
      options.sort((a, b) => b.score - a.score);
      options[0].run();
      return true;
    }

    // 発展カード使用
    if (!game.devCardPlayedThisTurn) {
      const playable = cur.devCards.find((c) => !c.played && c.type !== 'vp' && c.boughtTurn < game.turnNumber);
      if (playable) {
        if (playable.type === 'year_of_plenty') {
          const sorted = [...RESOURCES].sort((a, b) => cur.resources[a] - cur.resources[b]);
          game.playDevCard(cur.id, playable.id, { r1: sorted[0], r2: sorted[1] });
          return true;
        }
        if (playable.type === 'monopoly') {
          const bestRes = [...RESOURCES].sort((a, b) => {
            const sa = game.players.filter((p) => p.id !== cur.id).reduce((s, p) => s + p.resources[a], 0);
            const sb = game.players.filter((p) => p.id !== cur.id).reduce((s, p) => s + p.resources[b], 0);
            return sb - sa;
          })[0];
          game.playDevCard(cur.id, playable.id, { resource: bestRes });
          return true;
        }
        if (playable.type === 'road_building' && cur.roadsLeft > 0 && roads.length > 0) {
          game.playDevCard(cur.id, playable.id);
          return true;
        }
        if (playable.type === 'knight') {
          game.playDevCard(cur.id, playable.id);
          return true;
        }
      }
    }

    // 銀行/港トレード（バースト回避＆不足資源確保）
    if (totalCards(cur.resources) >= w.bankTradeThreshold) {
      const ratios = game.getTradeRatios(cur.id);
      for (const give of RESOURCES) {
        if (cur.resources[give] >= ratios[give] + 1) {
          const want = [...RESOURCES].filter((r) => r !== give && game.bank[r] > 0)
            .sort((a, b) => cur.resources[a] - cur.resources[b])[0];
          if (want) {
            game.bankTrade(cur.id, give, want);
            return true;
          }
        }
      }
    }

    game.endTurn(cur.id);
    return true;
  }

  return false;
}

module.exports = { stepBot, DEFAULT_WEIGHTS, reloadWeights };
