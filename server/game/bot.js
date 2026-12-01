// カタンCPUボット（ソロテスト＆空き席補充用）
const { RESOURCES, DICE_PIPS, BUILD_COSTS } = require('./constants');
const { totalCards, hasResources } = require('./engine');

function vertexScore(game, vid) {
  const v = game.board.vertices[vid];
  let score = 0;
  const terrains = new Set();
  for (const hid of v.hexIds) {
    const h = game.board.hexes[hid];
    if (h.terrain !== 'desert' && h.number) {
      score += DICE_PIPS[h.number] || 0;
      terrains.add(h.terrain);
    }
  }
  // 資源の多様性ボーナス
  score += terrains.size * 1.5;
  if (v.harbor) score += 1.0;
  return score;
}

function stepBot(game) {
  if (game.phase === 'finished') return false;

  // 1. まず7バースト待ちにBotがいれば即座に破棄処理
  if (game.phase === 'discard') {
    for (const [pid, need] of Object.entries(game.pendingDiscards)) {
      const p = game.getPlayer(pid);
      if (p && p.isBot) {
        const discards = { wood: 0, brick: 0, sheep: 0, wheat: 0, ore: 0 };
        let left = need;
        // 多い資源から順に捨てる
        while (left > 0) {
          const sorted = [...RESOURCES].sort((a, b) => (p.resources[b] - discards[b]) - (p.resources[a] - discards[a]));
          const pick = sorted[0];
          discards[pick] += 1;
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
        // 相手が出す資源が自分の少ない資源で、手札に余裕があれば承諾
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

  // 2.5 先手決めサイコロ
  if (game.phase === 'order_roll') {
    game.rollForOrder(cur.id);
    return true;
  }

  // 3. 初期配置
  if (game.phase === 'setup_settlement') {
    const valid = game.getValidSetupSettlements();
    valid.sort((a, b) => vertexScore(game, b) - vertexScore(game, a));
    game.placeSetupSettlement(cur.id, valid[0]);
    return true;
  }
  if (game.phase === 'setup_road') {
    const valid = game.getValidSetupRoads(game.lastSetupSettlementId);
    const best = valid[Math.floor(Math.random() * valid.length)];
    game.placeSetupRoad(cur.id, best);
    return true;
  }

  // 4. サイコロ前（騎士を持っていて自分のヘクスが塞がれていたら使う、そうでなければ振る）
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

  // 5. 盗賊移動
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
          sc += mult * (DICE_PIPS[h.number] || 0) * (1 + game.calcVP(op.id, false) * 0.2);
          if (totalCards(op.resources) > 0) sc += 3;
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
      game.buildRoad(cur.id, valid[Math.floor(Math.random() * valid.length)], true);
      return true;
    }
    return false;
  }

  // 8. メインフェーズ
  if (game.phase === 'main') {
    // (a) 都市化
    const cities = game.getValidCities(cur.id);
    if (cities.length > 0 && hasResources(cur.resources, BUILD_COSTS.city)) {
      cities.sort((a, b) => vertexScore(game, b) - vertexScore(game, a));
      game.buildCity(cur.id, cities[0]);
      return true;
    }

    // (b) 開拓地
    const settlements = game.getValidSettlements(cur.id);
    if (settlements.length > 0 && hasResources(cur.resources, BUILD_COSTS.settlement)) {
      settlements.sort((a, b) => vertexScore(game, b) - vertexScore(game, a));
      game.buildSettlement(cur.id, settlements[0]);
      return true;
    }

    // (c) 街道（まだ開拓地を置ける場所が少ない or 資源余剰）
    const roads = game.getValidRoads(cur.id);
    if (roads.length > 0 && hasResources(cur.resources, BUILD_COSTS.road) && settlements.length === 0) {
      game.buildRoad(cur.id, roads[Math.floor(Math.random() * roads.length)]);
      return true;
    }

    // (d) 発展カード購入
    if (game.devDeck.length > 0 && hasResources(cur.resources, BUILD_COSTS.devCard)) {
      game.buyDevCard(cur.id);
      return true;
    }

    // (e) 発展カード使用（収穫・独占・街道建設・騎士）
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

    // (f) 銀行/港トレード（手札が6枚以上で、レート以上余っている資源を一番少ない資源に交換）
    if (totalCards(cur.resources) >= 6) {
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

    // (g) ターン終了
    game.endTurn(cur.id);
    return true;
  }

  return false;
}

module.exports = { stepBot };
