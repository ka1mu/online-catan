// 盤面スナップショット＆AI最善手（数値ベース＋学習重み寄与度）解析モジュール
const { RESOURCES, RESOURCE_META, BUILD_COSTS, DICE_PIPS } = require('./constants');
const { FEATURE_NAMES, DEFAULT_VALUE_WEIGHTS, extractPlayerFeatures, predictWinProbs } = require('./value_model');

const FEATURE_LABELS = {
  vp: '勝利点(VP)',
  vpDiff: 'トップとのVP差',
  cities: '都市数',
  settlements: '開拓地数',
  longestRoad: '最長交易路',
  largestArmy: '最大騎士力',
  knights: '騎士使用数',
  prodTotal: '総資源生産力(ピップ)',
  prodWheatOre: '小麦・鉄生産力',
  prodWoodBrick: '木・煉瓦生産力',
  handTotal: '手札枚数',
  handWheatOre: '手札の小麦・鉄',
  burstRisk: '7バースト危険度',
  unplayedDevs: '未使用発展カード',
  harborCount: '所有港数',
  blockedPips: '盗賊ブロック損失',
  earlyHandTotal: '序盤の手札テンポ価値',
  earlyProdTotal: '序盤の生産力価値',
  lateVpUrgency: '終盤リーチ圧力',
  maxOppUnplayedDevs: '相手の発展カード脅威',
  resDiversity: '所持資源の多様性',
  roadLength: '最長街道長',
};

function totalCards(res) {
  return RESOURCES.reduce((s, r) => s + (res[r] || 0), 0);
}

function hasRes(res, cost) {
  return RESOURCES.every((r) => (res[r] || 0) >= (cost[r] || 0));
}

function vertexSummary(board, vid) {
  const v = board.vertices[vid];
  if (!v) return `頂点#${vid}`;
  const parts = v.hexIds.map((hid) => {
    const h = board.hexes[hid];
    if (h.terrain === 'desert') return '🏜️砂';
    if (h.terrain === 'sea') return '🌊海';
    if (h.terrain === 'gold') return `🪙金${h.number || ''}`;
    return `${(RESOURCE_META[h.terrain] || { icon: '❓' }).icon}${h.number}`;
  });
  const port = v.harbor ? `(${v.harbor.type === 'any' ? '3:1港' : RESOURCE_META[v.harbor.type].icon + '2:1港'})` : '';
  return `[${parts.join('/')}]${port}`;
}

function captureSnapshot(game) {
  return {
    robberHexId: game.board.robberHexId,
    vertices: game.board.vertices
      .filter((v) => v.owner)
      .map((v) => ({ id: v.id, owner: v.owner, building: v.building })),
    edges: game.board.edges
      .filter((e) => e.owner)
      .map((e) => ({ id: e.id, owner: e.owner })),
    players: game.players.map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color,
      vp: game.calcVP(p.id, true),
      hand: { ...p.resources },
      handTotal: totalCards(p.resources),
      devCount: p.devCards.filter((c) => !c.played).length,
    })),
  };
}

function computeWeightBreakdown(beforeFeat, afterFeat, weights) {
  const items = [];
  for (const k of FEATURE_NAMES) {
    const diff = Math.round(((afterFeat[k] || 0) - (beforeFeat[k] || 0)) * 100) / 100;
    if (diff === 0) continue;
    const w = Math.round((weights[k] || 0) * 1000) / 1000;
    const impact = Math.round(diff * w * 1000) / 1000;
    if (Math.abs(impact) < 0.005) continue;
    items.push({
      key: k,
      label: FEATURE_LABELS[k] || k,
      weight: w,
      diff,
      impact,
    });
  }
  items.sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact));
  return items.slice(0, 5);
}

// 1手仮想適用して V_theta(s, p) と学習重み寄与度を算出（必ず原状復帰）
function evalHypothetical(game, player, weights, beforeFeat, applyFn, revertFn) {
  applyFn();
  const afterProbs = predictWinProbs(game, weights, player.id);
  const afterFeat = extractPlayerFeatures(game, player, player.id);
  revertFn();
  return {
    winProbPct: Math.round((afterProbs[player.id] || 0) * 1000) / 10,
    breakdown: computeWeightBreakdown(beforeFeat, afterFeat, weights),
  };
}

function evaluateMainCandidates(game, playerId, weights = DEFAULT_VALUE_WEIGHTS) {
  const p = game.getPlayer(playerId);
  if (!p) return null;

  const beforeProbs = predictWinProbs(game, weights, playerId);
  const baseWinProbPct = Math.round((beforeProbs[playerId] || 0) * 1000) / 10;
  const beforeFeat = extractPlayerFeatures(game, p, playerId);
  const candidates = [];

  // 1. そのままターン終了（温存）
  candidates.push({
    key: 'end_turn',
    actionType: 'end_turn',
    label: '⏭️ 温存してターン終了',
    highlight: null,
    winProbPct: baseWinProbPct,
    deltaPct: 0,
    breakdown: [],
  });

  // 2. 都市建設
  if (p.citiesLeft > 0 && hasRes(p.resources, BUILD_COSTS.city)) {
    const validCities = game.getValidCities(playerId);
    for (const vid of validCities) {
      const v = game.board.vertices[vid];
      const res = evalHypothetical(
        game, p, weights, beforeFeat,
        () => {
          v.building = 'city';
          p.resources.wheat -= 2;
          p.resources.ore -= 3;
        },
        () => {
          v.building = 'settlement';
          p.resources.wheat += 2;
          p.resources.ore += 3;
        }
      );
      candidates.push({
        key: `build_city:${vid}`,
        actionType: 'build_city',
        label: `🏰 都市化 ${vertexSummary(game.board, vid)}`,
        highlight: { vertexId: vid },
        winProbPct: res.winProbPct,
        deltaPct: Math.round((res.winProbPct - baseWinProbPct) * 10) / 10,
        breakdown: res.breakdown,
      });
    }
  }

  // 3. 開拓地建設
  if (p.settlementsLeft > 0 && hasRes(p.resources, BUILD_COSTS.settlement)) {
    const validSetts = game.getValidSettlements(playerId);
    for (const vid of validSetts) {
      const v = game.board.vertices[vid];
      const res = evalHypothetical(
        game, p, weights, beforeFeat,
        () => {
          v.owner = playerId;
          v.building = 'settlement';
          p.resources.wood -= 1; p.resources.brick -= 1; p.resources.sheep -= 1; p.resources.wheat -= 1;
        },
        () => {
          v.owner = null;
          v.building = null;
          p.resources.wood += 1; p.resources.brick += 1; p.resources.sheep += 1; p.resources.wheat += 1;
        }
      );
      candidates.push({
        key: `build_settlement:${vid}`,
        actionType: 'build_settlement',
        label: `🏠 開拓地 ${vertexSummary(game.board, vid)}`,
        highlight: { vertexId: vid },
        winProbPct: res.winProbPct,
        deltaPct: Math.round((res.winProbPct - baseWinProbPct) * 10) / 10,
        breakdown: res.breakdown,
      });
    }
  }

  // 4. 発展カード購入
  if (game.devDeck.length > 0 && hasRes(p.resources, BUILD_COSTS.devCard)) {
    const dummyCard = { id: -999, type: 'knight', boughtTurn: game.turnNumber, played: false };
    const res = evalHypothetical(
      game, p, weights, beforeFeat,
      () => {
        p.resources.sheep -= 1; p.resources.wheat -= 1; p.resources.ore -= 1;
        p.devCards.push(dummyCard);
      },
      () => {
        p.devCards.pop();
        p.resources.sheep += 1; p.resources.wheat += 1; p.resources.ore += 1;
      }
    );
    candidates.push({
      key: 'buy_dev_card',
      actionType: 'buy_dev_card',
      label: '🃏 発展カード購入',
      highlight: null,
      winProbPct: res.winProbPct,
      deltaPct: Math.round((res.winProbPct - baseWinProbPct) * 10) / 10,
      breakdown: res.breakdown,
    });
  }

  // 5. 街道建設（代表的な合法辺を評価）
  if (p.roadsLeft > 0 && hasRes(p.resources, BUILD_COSTS.road)) {
    const validRoads = game.getValidRoads(playerId).slice(0, 6);
    let bestRoadCand = null;
    for (const eid of validRoads) {
      const e = game.board.edges[eid];
      const prevHolder = game.longestRoadHolder;
      const prevBest = game.longestRoadBest;
      const prevLen = p.longestRoadLength;
      const res = evalHypothetical(
        game, p, weights, beforeFeat,
        () => {
          e.owner = playerId;
          p.resources.wood -= 1; p.resources.brick -= 1;
          game.updateLongestRoad(true);
        },
        () => {
          e.owner = null;
          p.resources.wood += 1; p.resources.brick += 1;
          game.longestRoadHolder = prevHolder;
          game.longestRoadBest = prevBest;
          p.longestRoadLength = prevLen;
        }
      );
      const cand = {
        key: `build_road:${eid}`,
        actionType: 'build_road',
        label: `🛤️ 街道建設 (辺#${eid})`,
        highlight: { edgeId: eid },
        winProbPct: res.winProbPct,
        deltaPct: Math.round((res.winProbPct - baseWinProbPct) * 10) / 10,
        breakdown: res.breakdown,
      };
      // 2手詰めチェック：この街道を伸ばした直後に開拓地を建てて10VP勝利確定できるか？
      if (p.settlementsLeft > 0 && game.calcVP(playerId, true) >= 9) {
        e.owner = playerId;
        p.resources.wood -= 1; p.resources.brick -= 1;
        const canWinNext = hasRes(p.resources, BUILD_COSTS.settlement) && game.getValidSettlements(playerId).length > 0;
        e.owner = null;
        p.resources.wood += 1; p.resources.brick += 1;
        if (canWinNext) {
          cand.winProbPct = 100;
          cand.deltaPct = Math.round((100 - baseWinProbPct) * 10) / 10;
          cand.label = `🏆 街道→開拓で勝利確定! (辺#${eid})`;
        }
      }
      if (!bestRoadCand || cand.winProbPct > bestRoadCand.winProbPct) {
        bestRoadCand = cand;
      }
    }
    if (bestRoadCand) candidates.push(bestRoadCand);
  }

  // 6. 銀行/港貿易（最良の1件のみ追加）
  const ratios = game.getTradeRatios(playerId);
  let bestTradeCand = null;
  for (const give of RESOURCES) {
    const ratio = ratios[give];
    if ((p.resources[give] || 0) < ratio) continue;
    for (const want of RESOURCES) {
      if (want === give || (game.bank[want] || 0) <= 0) continue;
      const res = evalHypothetical(
        game, p, weights, beforeFeat,
        () => {
          p.resources[give] -= ratio;
          p.resources[want] += 1;
        },
        () => {
          p.resources[give] += ratio;
          p.resources[want] -= 1;
        }
      );
      const cand = {
        key: `bank_trade:${give}:${want}`,
        actionType: 'bank_trade',
        label: `⚓ 貿易(${ratio}:1) ${RESOURCE_META[give].icon}→${RESOURCE_META[want].icon}`,
        highlight: null,
        winProbPct: res.winProbPct,
        deltaPct: Math.round((res.winProbPct - baseWinProbPct) * 10) / 10,
        breakdown: res.breakdown,
      };
      // 2手詰めチェック：この貿易の直後に都市化または開拓地で10VP勝利確定できるか？
      if (game.calcVP(playerId, true) >= 9) {
        p.resources[give] -= ratio; p.resources[want] += 1;
        const winCity = p.citiesLeft > 0 && hasRes(p.resources, BUILD_COSTS.city) && game.getValidCities(playerId).length > 0;
        const winSett = p.settlementsLeft > 0 && hasRes(p.resources, BUILD_COSTS.settlement) && game.getValidSettlements(playerId).length > 0;
        p.resources[give] += ratio; p.resources[want] -= 1;
        if (winCity || winSett) {
          cand.winProbPct = 100;
          cand.deltaPct = Math.round((100 - baseWinProbPct) * 10) / 10;
          cand.label = `🏆 貿易(${RESOURCE_META[give].icon}→${RESOURCE_META[want].icon})→${winCity ? '都市' : '開拓'}で勝利確定!`;
        }
      }
      if (!bestTradeCand || cand.winProbPct > bestTradeCand.winProbPct) {
        bestTradeCand = cand;
      }
    }
  }
  if (bestTradeCand) candidates.push(bestTradeCand);

  // 7. 使用可能な発展カード（メインフェーズでの使用）
  const devCands = evaluatePlayableDevCards(game, p, weights, beforeFeat, baseWinProbPct, false);
  for (const dc of devCands) candidates.push(dc);

  candidates.sort((a, b) => b.winProbPct - a.winProbPct);
  return {
    baseWinProbPct,
    candidates,
  };
}

// 発展カード（騎士・独占・収穫・街道建設）の使用価値を仮想評価
function evaluatePlayableDevCards(game, p, weights, beforeFeat, baseWinProbPct, isPreRoll = false) {
  if (game.devCardPlayedThisTurn) return [];
  const playable = p.devCards.filter((c) => !c.played && c.type !== 'vp' && c.boughtTurn < game.turnNumber);
  if (playable.length === 0) return [];

  const seenTypes = new Set();
  const out = [];
  for (const card of playable) {
    if (seenTypes.has(card.type)) continue;
    seenTypes.add(card.type);

    if (card.type === 'knight') {
      // 最善の盗賊移動先（自分のブロック解除＋相手トップ妨害）＋騎士+1（最大騎士力含む）を仮想評価
      const robberEval = evaluateRobberCandidates(game, p.id);
      const bestHexId = robberEval.candidates[0]?.highlight?.hexId ?? game.board.robberHexId;
      const prevRobber = game.board.robberHexId;
      const prevKnights = p.knightsPlayed;
      const prevArmyHolder = game.largestArmyHolder;
      const prevArmyBest = game.largestArmyBest;

      // サイコロ前に自分のマスが塞がれている場合は、今ロールで資源を取り逃さない実益ボーナスを加算
      let ownBlockedPips = 0;
      const curHex = game.board.hexes[prevRobber];
      if (isPreRoll && curHex && curHex.number) {
        for (const vid of curHex.vertexIds) {
          const v = game.board.vertices[vid];
          if (v.owner === p.id) ownBlockedPips += (DICE_PIPS[curHex.number] || 0) * (v.building === 'city' ? 2 : 1);
        }
      }

      const res = evalHypothetical(
        game, p, weights, beforeFeat,
        () => {
          card.played = true;
          p.knightsPlayed += 1;
          game.board.robberHexId = bestHexId;
          game.updateLargestArmy(true);
        },
        () => {
          card.played = false;
          p.knightsPlayed = prevKnights;
          game.board.robberHexId = prevRobber;
          game.largestArmyHolder = prevArmyHolder;
          game.largestArmyBest = prevArmyBest;
        }
      );
      const preRollBonus = isPreRoll ? Math.round(ownBlockedPips * 0.45 * 10) / 10 : 0;
      const wp = Math.min(99.5, Math.round((res.winProbPct + preRollBonus) * 10) / 10);
      out.push({
        key: 'play_dev:knight',
        actionType: 'play_dev_card',
        label: isPreRoll ? '⚔️ 振る前に騎士を使う' : '⚔️ 騎士を使う',
        highlight: { hexId: bestHexId },
        winProbPct: wp,
        deltaPct: Math.round((wp - baseWinProbPct) * 10) / 10,
        breakdown: res.breakdown,
      });
    } else if (card.type === 'monopoly') {
      let bestMono = null;
      for (const r of RESOURCES) {
        const snapshots = game.players.map((pl) => ({ pl, cnt: pl.resources[r] }));
        const totalOthers = snapshots.filter((x) => x.pl.id !== p.id).reduce((s, x) => s + x.cnt, 0);
        if (totalOthers === 0) continue;
        const res = evalHypothetical(
          game, p, weights, beforeFeat,
          () => {
            card.played = true;
            for (const x of snapshots) {
              if (x.pl.id !== p.id) { x.pl.resources[r] = 0; p.resources[r] += x.cnt; }
            }
          },
          () => {
            card.played = false;
            for (const x of snapshots) x.pl.resources[r] = x.cnt;
          }
        );
        const cand = {
          key: `play_dev:monopoly:${r}`,
          actionType: 'play_dev_card',
          label: `👑 独占(${RESOURCE_META[r].icon}×${totalOthers})`,
          highlight: null,
          winProbPct: res.winProbPct,
          deltaPct: Math.round((res.winProbPct - baseWinProbPct) * 10) / 10,
          breakdown: res.breakdown,
        };
        if (!bestMono || cand.winProbPct > bestMono.winProbPct) bestMono = cand;
      }
      if (bestMono) out.push(bestMono);
    } else if (card.type === 'year_of_plenty') {
      let bestYop = null;
      for (let i = 0; i < RESOURCES.length; i++) {
        for (let j = i; j < RESOURCES.length; j++) {
          const r1 = RESOURCES[i], r2 = RESOURCES[j];
          const res = evalHypothetical(
            game, p, weights, beforeFeat,
            () => { card.played = true; p.resources[r1] += 1; p.resources[r2] += 1; },
            () => { card.played = false; p.resources[r1] -= 1; p.resources[r2] -= 1; }
          );
          const cand = {
            key: `play_dev:yop:${r1}:${r2}`,
            actionType: 'play_dev_card',
            label: `🎁 収穫(${RESOURCE_META[r1].icon}${RESOURCE_META[r2].icon})`,
            highlight: null,
            winProbPct: res.winProbPct,
            deltaPct: Math.round((res.winProbPct - baseWinProbPct) * 10) / 10,
            breakdown: res.breakdown,
          };
          if (!bestYop || cand.winProbPct > bestYop.winProbPct) bestYop = cand;
        }
      }
      if (bestYop) out.push(bestYop);
    } else if (card.type === 'road_building') {
      const validRoads = game.getValidRoads(p.id);
      if (validRoads.length > 0 && p.roadsLeft > 0) {
        const eid = validRoads[0];
        const e = game.board.edges[eid];
        const prevHolder = game.longestRoadHolder;
        const prevBest = game.longestRoadBest;
        const prevLen = p.longestRoadLength;
        const res = evalHypothetical(
          game, p, weights, beforeFeat,
          () => { card.played = true; e.owner = p.id; game.updateLongestRoad(true); },
          () => { card.played = false; e.owner = null; game.longestRoadHolder = prevHolder; game.longestRoadBest = prevBest; p.longestRoadLength = prevLen; }
        );
        out.push({
          key: 'play_dev:road_building',
          actionType: 'play_dev_card',
          label: '🛤️ 街道建設を使う',
          highlight: { edgeId: eid },
          winProbPct: res.winProbPct,
          deltaPct: Math.round((res.winProbPct - baseWinProbPct) * 10) / 10,
          breakdown: res.breakdown,
        });
      }
    }
  }
  return out;
}

// サイコロ前：そのまま振る vs 発展カード（騎士等）を先に使う
function evaluatePreRollCandidates(game, playerId, weights = DEFAULT_VALUE_WEIGHTS) {
  const p = game.getPlayer(playerId);
  if (!p) return null;
  const beforeProbs = predictWinProbs(game, weights, playerId);
  const baseWinProbPct = Math.round((beforeProbs[playerId] || 0) * 1000) / 10;
  const beforeFeat = extractPlayerFeatures(game, p, playerId);
  const devCands = evaluatePlayableDevCards(game, p, weights, beforeFeat, baseWinProbPct, true);
  if (devCands.length === 0) return null; // 使える発展カードがない時はサイコロを振る一択

  const candidates = [
    {
      key: 'roll_dice',
      actionType: 'roll_dice',
      label: '🎲 そのままサイコロを振る',
      highlight: null,
      winProbPct: baseWinProbPct,
      deltaPct: 0,
      breakdown: [],
    },
    ...devCands,
  ];
  candidates.sort((a, b) => b.winProbPct - a.winProbPct);
  return { baseWinProbPct, candidates };
}

// 盗賊強奪：誰から奪うのが一番勝率が上がるか（相手の手札の各資源を1枚奪った期待値で厳密評価）
function evaluateStealCandidates(game, playerId, weights = DEFAULT_VALUE_WEIGHTS) {
  const p = game.getPlayer(playerId);
  const targets = game.stealTargets || [];
  if (!p || targets.length === 0) return null;

  const beforeProbs = predictWinProbs(game, weights, playerId);
  const baseWinProbPct = Math.round((beforeProbs[playerId] || 0) * 1000) / 10;
  const candidates = [];

  for (const tid of targets) {
    const op = game.getPlayer(tid);
    if (!op) continue;
    const total = totalCards(op.resources);
    if (total <= 0) continue;

    let expProb = 0;
    for (const r of RESOURCES) {
      const cnt = op.resources[r] || 0;
      if (cnt <= 0) continue;
      op.resources[r] -= 1;
      p.resources[r] += 1;
      const after = predictWinProbs(game, weights, playerId);
      op.resources[r] += 1;
      p.resources[r] -= 1;
      expProb += (cnt / total) * (after[playerId] || 0);
    }
    const wp = Math.round(expProb * 1000) / 10;
    candidates.push({
      key: `steal:${tid}`,
      actionType: 'steal_from',
      targetId: tid,
      label: `👤 ${op.name} から奪う`,
      highlight: null,
      winProbPct: wp,
      deltaPct: Math.round((wp - baseWinProbPct) * 10) / 10,
      breakdown: [],
    });
  }
  candidates.sort((a, b) => b.winProbPct - a.winProbPct);
  return { baseWinProbPct, candidates };
}

// 7バースト破棄：どの資源を捨てるのが最も勝率低下が少ないか
function evaluateDiscardAdvice(game, playerId, need, weights = DEFAULT_VALUE_WEIGHTS) {
  const p = game.getPlayer(playerId);
  if (!p || !need || need <= 0) return null;
  const plan = { wood: 0, brick: 0, sheep: 0, wheat: 0, ore: 0 };
  const backup = { ...p.resources };

  try {
    for (let step = 0; step < need; step++) {
      let bestRes = null;
      let bestProb = -1;
      for (const r of RESOURCES) {
        if (p.resources[r] <= 0) continue;
        p.resources[r] -= 1;
        const prob = predictWinProbs(game, weights, playerId)[playerId] || 0;
        p.resources[r] += 1;
        if (prob > bestProb) {
          bestProb = prob;
          bestRes = r;
        }
      }
      if (!bestRes) break;
      p.resources[bestRes] -= 1;
      plan[bestRes] += 1;
    }
  } finally {
    for (const r of RESOURCES) p.resources[r] = backup[r];
  }
  return plan;
}

function evaluateSetupCandidates(game, playerId) {
  const valid = game.getValidSetupSettlements();
  const ownedRes = new Set();
  for (const v of game.board.vertices) {
    if (v.owner !== playerId) continue;
    for (const hid of v.hexIds) {
      const h = game.board.hexes[hid];
      if (h.terrain !== 'desert') ownedRes.add(h.terrain);
    }
  }

  const scored = valid.map((vid) => {
    const v = game.board.vertices[vid];
    let pips = 0;
    let wheatOre = 0;
    let newTypes = 0;
    const localSet = new Set();
    for (const hid of v.hexIds) {
      const h = game.board.hexes[hid];
      if (h.terrain === 'desert' || !h.number) continue;
      const dp = DICE_PIPS[h.number] || 0;
      pips += dp;
      if (h.terrain === 'wheat' || h.terrain === 'ore') wheatOre += dp;
      if (!localSet.has(h.terrain)) {
        localSet.add(h.terrain);
        if (!ownedRes.has(h.terrain)) newTypes += 1;
      }
    }
    const portBonus = v.harbor ? (v.harbor.type === 'any' ? 1.8 : 2.2) : 0;
    const score = Math.round((pips * 1.15 + wheatOre * 0.45 + newTypes * 2.1 + portBonus) * 10) / 10;
    const breakdown = [
      { key: 'prodTotal', label: '総生産ピップ', weight: 1.15, diff: pips, impact: Math.round(pips * 1.15 * 10) / 10 },
      { key: 'prodWheatOre', label: '小麦・鉄ピップ', weight: 0.45, diff: wheatOre, impact: Math.round(wheatOre * 0.45 * 10) / 10 },
      { key: 'diversity', label: '新規資源種数', weight: 2.1, diff: newTypes, impact: Math.round(newTypes * 2.1 * 10) / 10 },
    ];
    if (portBonus > 0) {
      breakdown.push({ key: 'harborCount', label: '港ボーナス', weight: portBonus, diff: 1, impact: portBonus });
    }
    return {
      key: `setup_settlement:${vid}`,
      actionType: 'setup_settlement',
      label: `🏠 初期開拓地 ${vertexSummary(game.board, vid)}`,
      highlight: { vertexId: vid },
      winProbPct: score, // 初期配置は評価スコア表示
      isSetupScore: true,
      deltaPct: 0,
      breakdown,
    };
  });

  scored.sort((a, b) => b.winProbPct - a.winProbPct);
  return { baseWinProbPct: 25, candidates: scored };
}

// 初期街道・無料街道の方向候補を評価（先の空き開拓地ポテンシャル・港・拡張性）
function evaluateRoadCandidates(game, playerId, edgeIds) {
  const b = game.board;
  const ownedRes = new Set();
  for (const v of b.vertices) {
    if (v.owner !== playerId) continue;
    for (const hid of v.hexIds) {
      const h = b.hexes[hid];
      if (h.terrain !== 'desert') ownedRes.add(h.terrain);
    }
  }

  const scoreVertexPotential = (vid) => {
    const v = b.vertices[vid];
    if (!v || !game.isDistanceRuleOk(vid)) return 0;
    let pips = 0;
    let newTypes = 0;
    const seen = new Set();
    for (const hid of v.hexIds) {
      const h = b.hexes[hid];
      if (h.terrain === 'desert' || !h.number) continue;
      pips += DICE_PIPS[h.number] || 0;
      if (!seen.has(h.terrain)) {
        seen.add(h.terrain);
        if (!ownedRes.has(h.terrain)) newTypes += 1;
      }
    }
    const port = v.harbor ? (v.harbor.type === 'any' ? 2.0 : 2.6) : 0;
    return pips + newTypes * 2.0 + port;
  };

  const scored = edgeIds.map((eid) => {
    const e = b.edges[eid];
    // どちらの頂点が伸び先かを判定
    const v1Owned = b.vertices[e.v1].owner === playerId;
    const tipV = v1Owned ? b.vertices[e.v2] : b.vertices[e.v1];

    // 伸び先から1歩先（距離ルールを満たす将来の開拓地候補）の最良ポテンシャルを探索
    let bestTargetScore = 0;
    let bestTargetVid = tipV.id;
    let openBranches = 0;
    for (const adjVid of tipV.adjVertices) {
      if (adjVid === (v1Owned ? e.v1 : e.v2)) continue;
      const sc = scoreVertexPotential(adjVid);
      if (sc > bestTargetScore) {
        bestTargetScore = sc;
        bestTargetVid = adjVid;
      }
      if (b.vertices[adjVid].owner === null) openBranches += 1;
    }
    // 中心寄りの拡張性（外周行き止まりより内側へ伸ばす方を優遇）
    const distFromCenter = Math.hypot(tipV.x, tipV.y);
    const centerBonus = Math.max(0, (220 - distFromCenter) / 80);
    const total = Math.round((bestTargetScore * 1.0 + openBranches * 1.2 + centerBonus) * 10) / 10;

    return {
      key: `setup_road:${eid}`,
      actionType: 'setup_road',
      label: `🛤️ ${vertexSummary(b, bestTargetVid)}方向`,
      highlight: { edgeId: eid },
      winProbPct: total,
      deltaPct: 0,
      isSetupScore: true,
      breakdown: [],
    };
  });

  scored.sort((a, b) => b.winProbPct - a.winProbPct);
  return { baseWinProbPct: 25, candidates: scored };
}

// 盗賊移動先候補の評価（トップの相手の高生産マスを止めつつ自分のマスを避ける）
function evaluateRobberCandidates(game, playerId) {
  const b = game.board;
  const scored = [];
  for (const hex of b.hexes) {
    if (hex.id === b.robberHexId) continue;
    const pips = hex.terrain === 'desert' || !hex.number ? 0 : (DICE_PIPS[hex.number] || 0);
    let score = 0;
    let selfHit = 0;
    const victimNames = new Set();
    for (const vid of hex.vertexIds) {
      const v = b.vertices[vid];
      if (!v.owner) continue;
      const mult = v.building === 'city' ? 2 : 1;
      if (v.owner === playerId) {
        selfHit += pips * mult;
      } else {
        const op = game.getPlayer(v.owner);
        const opVp = game.calcVP(v.owner, false);
        const vpMult = 1 + Math.max(0, opVp - 2) * 0.25;
        const stealBonus = totalCards(op.resources) > 0 ? 3.0 : 0;
        score += pips * mult * vpMult + stealBonus;
        victimNames.add(op.name);
      }
    }
    score -= selfHit * 2.2;
    const hLabel = hex.terrain === 'desert'
      ? '🏜️砂漠'
      : hex.terrain === 'sea'
        ? '☠️海賊(海)'
        : hex.terrain === 'gold'
          ? `🪙黄金${hex.number || ''}`
          : hex.terrain === 'fog'
            ? '🌫️霧'
            : `${(RESOURCE_META[hex.terrain] || { icon: '❓' }).icon}${hex.number || ''}`;
    const vText = victimNames.size > 0 ? `(${[...victimNames].slice(0, 2).join('・')})` : '';
    scored.push({
      key: `move_robber:${hex.id}`,
      actionType: 'move_robber',
      label: `${hex.terrain === 'sea' ? '☠️' : '🏴‍☠️'} ${hLabel}${vText}`,
      highlight: { hexId: hex.id },
      winProbPct: Math.round(score * 10) / 10,
      deltaPct: 0,
      isSetupScore: true,
      breakdown: [],
    });
  }
  scored.sort((a, b) => b.winProbPct - a.winProbPct);
  return { baseWinProbPct: 25, candidates: scored };
}

// 麻雀AI（Mortal / NAGA）風のリアルタイム推奨行動％（温度付きSoftmax分布）を算出
function computeLiveAssist(game, playerId, weights = DEFAULT_VALUE_WEIGHTS) {
  if (!game) return null;
  try {
    return _computeLiveAssistInner(game, playerId, weights);
  } catch (err) {
    return null;
  }
}

function _computeLiveAssistInner(game, playerId, weights = DEFAULT_VALUE_WEIGHTS) {
  if (!game) return null;
  // 7バースト破棄は自分の手番でなくても発生する
  if (game.phase === 'discard' && game.pendingDiscards && game.pendingDiscards[playerId] > 0) {
    const need = game.pendingDiscards[playerId];
    const plan = evaluateDiscardAdvice(game, playerId, need, weights);
    return {
      phase: 'discard',
      isSetup: false,
      discardPlan: plan,
      items: [],
    };
  }

  if (game.currentPlayer().id !== playerId) return null;
  let evalRes = null;
  let temp = 2.5;
  let isSetup = false;

  if (game.phase === 'pre_roll') {
    evalRes = evaluatePreRollCandidates(game, playerId, weights);
    temp = 1.6;
  } else if (game.phase === 'robber_steal') {
    evalRes = evaluateStealCandidates(game, playerId, weights);
    temp = 1.2;
  } else if (game.phase === 'setup_settlement') {
    evalRes = evaluateSetupCandidates(game, playerId);
    temp = 2.2;
    isSetup = true;
  } else if (game.phase === 'setup_road') {
    const valid = game.getValidSetupRoads(game.lastSetupSettlementId);
    evalRes = evaluateRoadCandidates(game, playerId, valid);
    temp = 2.0;
    isSetup = true;
  } else if (game.phase === 'road_building') {
    const valid = game.getValidRoads(playerId);
    evalRes = evaluateRoadCandidates(game, playerId, valid);
    temp = 2.0;
    isSetup = true;
  } else if (game.phase === 'robber_move') {
    evalRes = evaluateRobberCandidates(game, playerId);
    temp = 4.0;
    isSetup = true;
  } else if (game.phase === 'main') {
    evalRes = evaluateMainCandidates(game, playerId, weights);
    temp = 2.4;
  } else {
    return null;
  }

  if (!evalRes || !evalRes.candidates || evalRes.candidates.length === 0) return null;
  const top = evalRes.candidates.slice(0, 4);
  const maxVal = Math.max(...top.map((c) => c.winProbPct));
  const exps = top.map((c) => Math.exp(Math.max(-20, Math.min(20, (c.winProbPct - maxVal) / temp))));
  const sumE = exps.reduce((a, b) => a + b, 0) || 1;

  const items = top.slice(0, 3).map((c, i) => ({
    rank: i + 1,
    actionType: c.actionType,
    targetId: c.targetId || null,
    label: c.label,
    highlight: c.highlight,
    recommendPct: Math.max(1, Math.round((exps[i] / sumE) * 100)),
    winProbPct: c.winProbPct,
    deltaPct: c.deltaPct,
    isSetup,
  }));

  // 表示合計がちょうど100%になるよう1位で微調整
  const sumPct = items.reduce((s, x) => s + x.recommendPct, 0);
  if (items.length > 0 && sumPct !== 100) {
    items[0].recommendPct = Math.max(1, items[0].recommendPct + (100 - sumPct));
  }

  return {
    phase: game.phase,
    isSetup,
    baseWinProbPct: evalRes.baseWinProbPct,
    items,
  };
}

module.exports = {
  FEATURE_LABELS,
  captureSnapshot,
  evaluateMainCandidates,
  evaluateSetupCandidates,
  computeLiveAssist,
  vertexSummary,
};
