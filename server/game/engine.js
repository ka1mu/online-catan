// カタン完全ルールエンジン ＋ 運カウンター（Luck Counter）
const {
  RESOURCES,
  RESOURCE_META,
  DICE_PIPS,
  BUILD_COSTS,
  PIECE_LIMITS,
  DEV_CARD_DECK,
  DEV_CARD_META,
  PLAYER_COLORS,
  WINNING_VP,
  CK_WINNING_VP,
  SF_WINNING_VP,
  CK_SF_WINNING_VP,
  SF_NEW_ISLAND_VP,
  BANK_INITIAL_COUNT,
  COMMODITIES,
  COMMODITY_META,
  CK_TRACKS,
  CK_COSTS,
  CK_EVENT_DIE_FACES,
  CK_BARBARIAN_MAX,
  CK_PROGRESS_META,
  CK_PROGRESS_DECKS,
} = require('./constants');
const { generateBoard } = require('./board');
const { DEFAULT_VALUE_WEIGHTS, predictWinProbs, setGlobalMlp, setGlobalCkModel } = require('./value_model');
const { captureSnapshot, evaluateMainCandidates, evaluateSetupCandidates, computeLiveAssist, vertexSummary } = require('./advisor');

let VALUE_WEIGHTS = { ...DEFAULT_VALUE_WEIGHTS };
try {
  const saved = require('./bot_weights.json');
  if (saved && saved.valueWeights) {
    VALUE_WEIGHTS = { ...DEFAULT_VALUE_WEIGHTS, ...saved.valueWeights };
  }
  if (saved && saved.mlpWeights) {
    setGlobalMlp(saved.mlpWeights);
  }
  if (saved && (saved.ckValueWeights || saved.ckMlpWeights)) {
    setGlobalCkModel(saved.ckValueWeights || null, saved.ckMlpWeights || null);
  }
} catch {
  // 学習前または未生成時はデフォルト重みを使用
}

function setValueWeights(w) {
  if (w) VALUE_WEIGHTS = { ...DEFAULT_VALUE_WEIGHTS, ...w };
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function emptyHand() {
  return { wood: 0, brick: 0, sheep: 0, wheat: 0, ore: 0 };
}

function totalCards(hand) {
  if (!hand) return 0;
  return Object.values(hand).reduce((s, v) => s + (v || 0), 0);
}

function hasResources(hand, cost) {
  return RESOURCES.every((r) => (hand[r] || 0) >= (cost[r] || 0));
}

function createPlayerLuck() {
  return {
    actualGainedByDice: 0,
    expectedGainedByDice: 0,
    luckScore: 0,         // カード枚数差分（参考）
    // 勝利期待値差分（WPA: %ポイント単位。例 +12.4 = 運で勝率が12.4%上がった）
    wpaTotal: 0,
    wpaDice: 0,           // サイコロ出目による勝率増減
    wpaSteal: 0,          // 盗賊の強奪・被奪による勝率増減
    wpaBurst: 0,          // 7バーストによる勝率増減
    wpaDevDraw: 0,        // 発展カードの引きによる勝率増減
    stolenFromCount: 0,   // 盗賊に狙われた回数
    stolenFromCards: 0,   // 盗賊に奪われた枚数
    stoleCards: 0,        // 盗賊で奪った枚数
    burstLostCards: 0,    // 7のバーストで捨てた枚数
    robberBlockedLoss: 0, // 盗賊に塞がれて取り損ねた枚数
    monopolyLostCards: 0, // 独占で奪われた枚数
    monopolyGainedCards: 0,
  };
}

class CatanGame {
  constructor(playerDefs, customBoard = null, options = {}) {
    // playerDefs: [{ id, name, isBot }] (3〜4人)
    // mode: 'standard' | 'ck' | 'seafarers' | 'ck_seafarers'
    const validModes = ['standard', 'ck', 'seafarers', 'ck_seafarers'];
    this.mode = validModes.includes(options.mode) ? options.mode : 'standard';
    this.isCk = this.mode === 'ck' || this.mode === 'ck_seafarers';
    this.isSeafarers = this.mode === 'seafarers' || this.mode === 'ck_seafarers';
    this.winningVP = this.mode === 'ck_seafarers'
      ? CK_SF_WINNING_VP
      : (this.isCk ? CK_WINNING_VP : (this.isSeafarers ? SF_WINNING_VP : WINNING_VP));
    const reqScenario = options.seafarersScenario || (customBoard && customBoard.seafarersScenario) || 'new_shores';
    const useCustom = customBoard && (!!customBoard.isSeafarers === this.isSeafarers)
      && (!this.isSeafarers || (customBoard.seafarersScenario || 'new_shores') === reqScenario);
    this.board = useCustom
      ? JSON.parse(JSON.stringify(customBoard))
      : generateBoard({ seafarers: this.isSeafarers, seafarersScenario: reqScenario, centerDesert: !!options.centerDesert });
    this.seafarersScenario = this.isSeafarers ? (this.board.seafarersScenario || 'new_shores') : null;
    for (const v of this.board.vertices) {
      if (v.knight === undefined) v.knight = null;
      if (v.cityWall === undefined) v.cityWall = false;
      if (v.metropolis === undefined) v.metropolis = null;
      if (v.isLand === undefined) v.isLand = true;
      if (!Array.isArray(v.islandIds)) v.islandIds = [0];
    }
    for (const e of this.board.edges) {
      if (e.isLand === undefined) e.isLand = true;
      if (e.isSea === undefined) e.isSea = false;
      if (e.isCoast === undefined) e.isCoast = false;
      if (e.type === undefined) e.type = null;
      if (e.builtTurn === undefined) e.builtTurn = -1;
    }
    if (this.board.pirateHexId === undefined) this.board.pirateHexId = null;
    this.sf = {
      shipMovedThisTurn: false,
      pendingGold: {},     // { playerId: remainingCount }
      postGoldPhase: null, // 'main' | 'ck_aqueduct' etc.
      prevPirateHexId: null,
    };
    this.showWinProbInGame = !!options.showWinProbInGame;
    this.showLuckInGame = options.showLuckInGame !== false;
    this.allowAiAssist = !!options.allowAiAssist;
    this.allowActionEval = !!options.allowActionEval;
    this.reviewMoments = [];
    this.reviewSeq = 0;
    this.bank = {};
    RESOURCES.forEach((r) => {
      this.bank[r] = BANK_INITIAL_COUNT;
    });
    COMMODITIES.forEach((c) => {
      this.bank[c] = 12;
    });
    this.devDeck = this.isCk ? [] : shuffle(DEV_CARD_DECK);

    this.ck = {
      barbarianPos: 0,
      barbarianMax: CK_BARBARIAN_MAX,
      barbarianFirstAttackDone: false,
      lastEventDie: null,
      merchantFleetCard: null, // 商船団で今ターン2:1交換可能なカード（後方互換）
      merchantFleetCards: [],  // 商船団で今ターン2:1交換可能なカード一覧（複数枚重ねがけ対応）
      merchantHexId: null,     // 商人駒が配置されているタイルID
      merchantOwnerId: null,   // 商人駒の所有者ID（＋1VP＆該当資源2:1交換）
      bishopActive: false,     // 司教で盗賊移動中（隣接全員から1枚ずつ奪う）
      freeKnightLevel: 0,      // 投降兵で無料配置する騎士のレベル
      freeKnightActive: false, // 投降兵で無料配置する騎士の活性状態（公式ルール引き継ぎ）
      pendingAqueduct: [],     // 科学Lv3（水道橋）で好きな資源を1枚選ぶ待ちプレイヤーID一覧
      pendingProgressDiscard: [], // 進歩カード5枚以上所持で選んで捨てる待ちプレイヤーID一覧
      postProgressDiscardPhase: null, // 進歩カード破棄完了後に復帰するフェーズ
      pendingBarbarianCity: [], // 蛮族襲来で格下げする都市を自分で選ぶ待ちプレイヤーID一覧
      postBarbarianCityPhase: null, // 蛮族都市選択完了後に復帰するフェーズ
      spyTargetId: null,       // スパイで対象プレイヤーを指定した後の奪取待ち相手ID
      deserterTargetId: null,  // 投降兵で奪われる側が差し出す騎士を選ぶ待ちプレイヤーID
      metropolis: { trade: null, science: null, politics: null }, // { ownerId, vertexId, level }
      progressDecks: {
        trade: shuffle(CK_PROGRESS_DECKS.trade),
        science: shuffle(CK_PROGRESS_DECKS.science),
        politics: shuffle(CK_PROGRESS_DECKS.politics),
      },
    };

    const shuffledDefs = shuffle(playerDefs);
    this.players = shuffledDefs.map((p, idx) => ({
      id: p.id,
      name: p.name,
      isBot: !!p.isBot,
      seatIndex: idx,
      color: PLAYER_COLORS[idx],
      resources: emptyHand(),
      commodities: { cloth: 0, paper: 0, coin: 0 },
      cityTracks: { trade: 0, science: 0, politics: 0 },
      cityWalls: 0,
      defenderVP: 0,
      progressVP: 0,
      progressCards: [],   // [{ id, type, track, meta }]
      knightsLeft: { 1: 2, 2: 2, 3: 2 },
      devCards: [],        // [{ id, type, boughtTurn, played }]
      knightsPlayed: 0,
      roadsLeft: PIECE_LIMITS.road,
      shipsLeft: PIECE_LIMITS.ship,
      settlementsLeft: PIECE_LIMITS.settlement,
      citiesLeft: PIECE_LIMITS.city,
      discoveredIslands: (this.isSeafarers && ['four_islands', 'fog_islands', 'cloth_for_catan', 'new_world'].includes(this.seafarersScenario)) ? [] : [0], // 初期島は除外、新島初上陸で各+2VP
      islandBonusVP: 0,
      longestRoadLength: 0,
      luck: createPlayerLuck(),
      aiStats: { decisions: 0, bestMatches: 0, totalRegret: 0 },
    }));

    this.devCardSeq = 1;
    this.turnNumber = 1;
    this.currentPlayerIndex = 0;

    // フェーズ管理:
    // 'order_roll' (先手決めサイコロ)
    // 'setup_settlement' -> 'setup_road' (スネーク順)
    // 'pre_roll' -> 'discard' / 'robber_move' / 'robber_steal' -> 'main'
    // 'road_building' (街道建設カードで2本配置中)
    // 'finished'
    this.phase = 'order_roll';
    this.orderRollCandidates = this.players.map((p) => p.id);
    this.orderRolls = {}; // { [playerId]: { d1, d2, sum } }
    this.orderRollRound = 1;

    this.setupOrder = [
      ...this.players.map((_, i) => i),
      ...this.players.map((_, i) => i).reverse(),
    ];
    this.setupStep = 0;
    this.lastSetupSettlementId = null;

    this.devCardPlayedThisTurn = false;
    this.freeRoadsToPlace = 0;
    this.lastDice = null; // { d1, d2, sum, seq, rollerName, kind }
    this.rollSeq = 0;
    this.lastEvent = null; // { seq, kind, icon, title, subtitle, theme }
    this.eventSeq = 0;

    // 7バースト待ち: { [playerId]: discardCount }
    this.pendingDiscards = {};
    // 盗賊強奪候補プレイヤーID配列
    this.stealTargets = [];
    this.prevRobberHexId = null;
    // 盗賊移動後の遷移先 ('main' または 'pre_roll')
    this.postRobberPhase = 'main';

    // 特別カード保持者（playerId または null）
    this.longestRoadHolder = null;
    this.longestRoadBest = 4; // 5本以上で獲得
    this.largestArmyHolder = null;
    this.largestArmyBest = 2; // 3枚以上で獲得

    // プレイヤー間貿易オファー
    this.activeTrade = null; // { id, fromId, fromName, targetId, targetName, give, want, responses }
    this.tradeSeq = 1;

    // 個人完結アクションの取り消しスタック（ランダム・交渉・他者干渉が入ったら即クリア）
    this.undoStack = [];

    // 全体運統計（サイコロ出目分布＋勝率変動のターニングポイント）
    this.diceCounts = {};
    for (let n = 2; n <= 12; n++) this.diceCounts[n] = 0;
    this.totalRolls = 0;
    this.rollHistory = [];
    this.turningPoints = []; // [{ turn, category, playerId, playerName, deltaPct, desc }]
    this.winProbHistory = []; // [{ step, turn, actor, action, probs, deltas }]

    this.winnerId = null;
    this.logs = [];
    this.addLog(`🏝️ カタン開拓スタート！まずはサイコロを振って順番を決めます（${this.currentPlayer().name} の番）。`);
  }

  addLog(text) {
    this.logs.push({
      id: this.logs.length + 1,
      ts: Date.now(),
      text,
    });
    if (this.logs.length > 150) this.logs.shift();
  }

  _emitEvent(kind, icon, title, subtitle, theme = 'gold', extra = null) {
    this.eventSeq += 1;
    this.lastEvent = { seq: this.eventSeq, kind, icon, title, subtitle, theme, ...(extra || {}) };
  }

  _recordProbHistory(actorName, actionLabel, actorId = null) {
    const probsRaw = predictWinProbs(this, VALUE_WEIGHTS, null);
    const probs = {};
    const deltas = {};
    const prev = this.winProbHistory.length > 0 ? this.winProbHistory[this.winProbHistory.length - 1].probs : null;
    for (const p of this.players) {
      const pct = Math.round((probsRaw[p.id] || 0) * 1000) / 10;
      probs[p.id] = pct;
      deltas[p.id] = prev ? Math.round((pct - (prev[p.id] || 0)) * 10) / 10 : 0;
    }
    this.probSeq = (this.probSeq || 0) + 1;
    const entry = {
      seq: this.probSeq,
      step: this.winProbHistory.length + 1,
      turn: this.turnNumber,
      actor: actorName,
      actorId,
      action: actionLabel,
      probs,
      deltas,
    };
    this.winProbHistory.push(entry);
    if (actorId) {
      if (!this.lastPlayerActionEval) this.lastPlayerActionEval = {};
      this.lastPlayerActionEval[actorId] = {
        seq: entry.seq,
        turn: entry.turn,
        action: entry.action,
        delta: deltas[actorId] || 0,
      };
    }
    if (this.winProbHistory.length > 300) {
      // 古い履歴を間引かず先頭と直近を保持
      this.winProbHistory = [this.winProbHistory[0], ...this.winProbHistory.slice(-299)];
    }
  }

  // 全プレイヤーの主要選択をAI評価して精度統計(aiStats)を集計＋人間には盤面スナップショットを記録
  _recordReviewMoment(player, mode, chosenKey, chosenLabel, chosenHighlight = null) {
    if (!player) return;
    try {
      const evalRes = mode === 'setup'
        ? evaluateSetupCandidates(this, player.id)
        : evaluateMainCandidates(this, player.id, VALUE_WEIGHTS);
      if (!evalRes || !evalRes.candidates || evalRes.candidates.length < 2) return;

      const best = evalRes.candidates[0];
      let chosen = evalRes.candidates.find((c) => c.key === chosenKey);
      if (!chosen) {
        chosen = {
          key: chosenKey,
          actionType: chosenKey.split(':')[0],
          label: chosenLabel,
          highlight: chosenHighlight,
          winProbPct: evalRes.baseWinProbPct,
          deltaPct: 0,
          isSetupScore: mode === 'setup',
          breakdown: [],
        };
      }
      const regret = Math.max(0, Math.round((best.winProbPct - chosen.winProbPct) * 10) / 10);

      // 全プレイヤー（人間＋AI）のAI最適行動統計を更新
      if (player.aiStats) {
        player.aiStats.decisions += 1;
        const matchThreshold = mode === 'setup' ? 0.5 : 0.6;
        if (best.key === chosen.key || regret <= matchThreshold) {
          player.aiStats.bestMatches += 1;
        }
        // 初期配置スコア差は勝率%換算にスケール調整(×0.5)
        const normRegret = mode === 'setup' ? regret * 0.5 : regret;
        player.aiStats.totalRegret = Math.round((player.aiStats.totalRegret + normRegret) * 10) / 10;
      }

      if (player.isBot) return; // 盤面スナップショット保存は人間のみ
      const top3 = evalRes.candidates.slice(0, 3);
      this.reviewSeq += 1;
      this.reviewMoments.push({
        id: this.reviewSeq,
        mode,
        turn: this.turnNumber,
        playerId: player.id,
        playerName: player.name,
        baseWinProbPct: evalRes.baseWinProbPct,
        chosen,
        best,
        top3,
        regret,
        snapshot: captureSnapshot(this),
      });
      if (this.reviewMoments.length > 28) {
        // 初期配置と分岐点（regret大）を優先して残す
        const setups = this.reviewMoments.filter((m) => m.mode === 'setup');
        const mains = this.reviewMoments.filter((m) => m.mode !== 'setup');
        mains.sort((a, b) => (b.regret - a.regret) || (b.id - a.id));
        const kept = [...setups, ...mains.slice(0, 24)].sort((a, b) => a.id - b.id);
        this.reviewMoments = kept;
      }
    } catch {
      // 振り返り記録の失敗でゲーム進行を止めない
    }
  }

  // ランダム事象の前後で勝利期待値 V(s) の差分（WPA %ポイント）を運として記録
  _recordWpaDelta(beforeProbs, category, descBuilder) {
    const afterProbs = predictWinProbs(this, VALUE_WEIGHTS);
    const fieldMap = {
      dice: 'wpaDice',
      steal: 'wpaSteal',
      burst: 'wpaBurst',
      dev: 'wpaDevDraw',
    };
    const field = fieldMap[category] || 'wpaDice';
    for (const p of this.players) {
      const deltaPct = Math.round(((afterProbs[p.id] || 0) - (beforeProbs[p.id] || 0)) * 1000) / 10;
      if (deltaPct === 0) continue;
      p.luck[field] = Math.round((p.luck[field] + deltaPct) * 10) / 10;
      p.luck.wpaTotal = Math.round((p.luck.wpaDice + p.luck.wpaSteal + p.luck.wpaBurst + p.luck.wpaDevDraw) * 10) / 10;
      if (Math.abs(deltaPct) >= 2.5 && descBuilder) {
        this.turningPoints.push({
          turn: this.turnNumber,
          category,
          playerId: p.id,
          playerName: p.name,
          deltaPct,
          desc: descBuilder(p, deltaPct),
        });
        if (this.turningPoints.length > 80) {
          this.turningPoints.sort((a, b) => Math.abs(b.deltaPct) - Math.abs(a.deltaPct));
          this.turningPoints = this.turningPoints.slice(0, 60);
        }
      }
    }
  }

  currentPlayer() {
    return this.players[this.currentPlayerIndex];
  }

  getPlayer(playerId) {
    return this.players.find((p) => p.id === playerId) || null;
  }

  assertTurn(playerId) {
    if (this.phase === 'finished') throw new Error('ゲームはすでに終了しています');
    if (this.currentPlayer().id !== playerId) throw new Error('あなたの手番ではありません');
  }

  // ---------------------------------------------------------------------------
  // 取り消し（Undo）：サイコロ・ランダム引き・盗賊強奪・交渉など運/他者応答が起きる前の全操作
  // ---------------------------------------------------------------------------
  _pushUndo(playerId, label) {
    const snapshot = {
      playerId,
      label,
      phase: this.phase,
      setupStep: this.setupStep,
      lastSetupSettlementId: this.lastSetupSettlementId,
      freeRoadsToPlace: this.freeRoadsToPlace,
      postRobberPhase: this.postRobberPhase,
      devCardPlayedThisTurn: this.devCardPlayedThisTurn,
      board: JSON.parse(JSON.stringify(this.board)),
      bank: { ...this.bank },
      players: JSON.parse(JSON.stringify(this.players)),
      ck: JSON.parse(JSON.stringify(this.ck)),
      sf: JSON.parse(JSON.stringify(this.sf)),
      longestRoadHolder: this.longestRoadHolder,
      longestRoadBest: this.longestRoadBest,
      largestArmyHolder: this.largestArmyHolder,
      largestArmyBest: this.largestArmyBest,
    };
    this.undoStack.push(snapshot);
    if (this.undoStack.length > 30) this.undoStack.shift();
  }

  _clearUndo() {
    this.undoStack = [];
  }

  _isUndoablePhase() {
    return (
      this.phase === 'main' ||
      this.phase === 'pre_roll' ||
      this.phase === 'road_building' ||
      this.phase === 'ck_place_knight' ||
      this.phase === 'ck_place_metropolis' ||
      this.phase === 'setup_road' ||
      this.phase === 'setup_settlement'
    );
  }

  undoLastAction(playerId) {
    this.assertTurn(playerId);
    if (!this._isUndoablePhase()) {
      throw new Error('今は取り消しできません');
    }
    if (this.undoStack.length === 0) throw new Error('取り消せる操作がありません（運要素や交渉の後は取り消せません）');

    const top = this.undoStack[this.undoStack.length - 1];
    if (top.playerId !== playerId) throw new Error('取り消せる操作がありません');

    this.undoStack.pop();
    this.phase = top.phase;
    this.setupStep = top.setupStep;
    this.lastSetupSettlementId = top.lastSetupSettlementId;
    if (top.freeRoadsToPlace !== undefined) this.freeRoadsToPlace = top.freeRoadsToPlace;
    if (top.postRobberPhase !== undefined) this.postRobberPhase = top.postRobberPhase;
    if (top.devCardPlayedThisTurn !== undefined) this.devCardPlayedThisTurn = top.devCardPlayedThisTurn;
    this.board = top.board;
    this.bank = top.bank;
    this.players = top.players;
    if (top.ck) this.ck = top.ck;
    if (top.sf) this.sf = top.sf;
    this.longestRoadHolder = top.longestRoadHolder;
    this.longestRoadBest = top.longestRoadBest;
    if (top.largestArmyHolder !== undefined) this.largestArmyHolder = top.largestArmyHolder;
    if (top.largestArmyBest !== undefined) this.largestArmyBest = top.largestArmyBest;
    this.addLog(`↩️ ${this.currentPlayer().name} が「${top.label}」を取り消しました。`);
  }

  giveFromBank(player, resource, amount) {
    const actual = Math.min(this.bank[resource], amount);
    if (actual > 0) {
      this.bank[resource] -= actual;
      player.resources[resource] += actual;
    }
    return actual;
  }

  payToBank(player, cost) {
    if (!hasResources(player.resources, cost)) {
      throw new Error('資源が足りません');
    }
    for (const r of RESOURCES) {
      const c = cost[r] || 0;
      if (c > 0) {
        player.resources[r] -= c;
        this.bank[r] += c;
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 建設可能位置チェック
  // ---------------------------------------------------------------------------
  isDistanceRuleOk(vertexId) {
    const v = this.board.vertices[vertexId];
    if (!v || v.owner !== null || v.knight !== null) return false;
    return v.adjVertices.every((adjId) => this.board.vertices[adjId].owner === null);
  }

  getValidSetupSettlements() {
    const startMainOnly = this.isSeafarers && ['new_shores', 'through_desert', 'forgotten_tribe', 'pirate_islands'].includes(this.seafarersScenario);
    return this.board.vertices
      .filter((v) => {
        if (!v.isLand) return false;
        if (startMainOnly && !(v.islandIds || []).includes(0)) return false;
        return this.isDistanceRuleOk(v.id);
      })
      .map((v) => v.id);
  }

  getValidSetupRoads(vertexId) {
    const v = this.board.vertices[vertexId];
    if (!v) return [];
    return v.edgeIds.filter((eid) => {
      const e = this.board.edges[eid];
      if (e.owner !== null) return false;
      return this.isSeafarers ? (e.isLand || e.isSea) : true;
    });
  }

  getValidSettlements(playerId) {
    const p = this.getPlayer(playerId);
    if (!p || p.settlementsLeft <= 0) return [];
    return this.board.vertices
      .filter((v) => {
        if (!v.isLand) return false;
        if (!this.isDistanceRuleOk(v.id)) return false;
        // 自分の街道または自分の船に隣接している必要がある
        return v.edgeIds.some((eid) => this.board.edges[eid].owner === playerId);
      })
      .map((v) => v.id);
  }

  getValidCities(playerId) {
    const p = this.getPlayer(playerId);
    if (!p) return [];
    return this.board.vertices
      .filter((v) => v.owner === playerId && v.building === 'settlement' && (v.pillagedCity || p.citiesLeft > 0))
      .map((v) => v.id);
  }

  _isEdgeBlockedByPirate(edgeId) {
    if (!this.isSeafarers || this.board.pirateHexId === null || this.board.pirateHexId === undefined) return false;
    const e = this.board.edges[edgeId];
    return e && e.hexIds.includes(this.board.pirateHexId);
  }

  getValidRoads(playerId) {
    const p = this.getPlayer(playerId);
    if (!p || p.roadsLeft <= 0) return [];
    return this.board.edges
      .filter((e) => {
        if (e.owner !== null) return false;
        if (!e.isLand) return false;
        for (const vid of [e.v1, e.v2]) {
          const v = this.board.vertices[vid];
          if (v.owner === playerId) return true;
          // 公式ルール：街道は自分の街道とのみ直接接続（船とは開拓地/都市経由のみ）
          if (v.owner === null && (!v.knight || v.knight.owner === playerId)) {
            if (v.edgeIds.some((oeid) => {
              const oe = this.board.edges[oeid];
              return oe.owner === playerId && oe.type !== 'ship';
            })) {
              return true;
            }
          }
        }
        return false;
      })
      .map((e) => e.id);
  }

  getValidShips(playerId, ignoreEdgeId = null) {
    if (!this.isSeafarers) return [];
    const p = this.getPlayer(playerId);
    if (!p || (ignoreEdgeId === null && p.shipsLeft <= 0)) return [];
    return this.board.edges
      .filter((e) => {
        if (e.id === ignoreEdgeId) return false;
        if (e.owner !== null) return false;
        if (!e.isSea) return false;
        if (this._isEdgeBlockedByPirate(e.id)) return false;
        for (const vid of [e.v1, e.v2]) {
          const v = this.board.vertices[vid];
          if (v.owner === playerId) return true;
          // 公式ルール：船は自分の船とのみ直接接続（街道とは開拓地/都市経由のみ）
          if (v.owner === null && (!v.knight || v.knight.owner === playerId)) {
            if (v.edgeIds.some((oeid) => {
              if (oeid === ignoreEdgeId) return false;
              const oe = this.board.edges[oeid];
              return oe.owner === playerId && oe.type === 'ship';
            })) {
              return true;
            }
          }
        }
        return false;
      })
      .map((e) => e.id);
  }

  // 公式ルール：開いた航路の先端にある船（同ターン建造でない・海賊非隣接・外しても他の船が孤立しない）のみ移動可
  getValidMovableShips(playerId) {
    if (!this.isSeafarers || this.sf.shipMovedThisTurn) return [];
    const myShips = this.board.edges.filter((e) => e.owner === playerId && e.type === 'ship');
    if (myShips.length === 0) return [];

    // 自分の開拓地/都市または（騎士×航海者では）自分の騎士から船を辿って到達できる船集合を計算
    const isFixedNode = (vid) => {
      const v = this.board.vertices[vid];
      if (v.owner === playerId) return true;
      if (this.isCk && v.knight && v.knight.owner === playerId) return true;
      return false;
    };
    const isClosedRouteShip = (shipEdge) => {
      // 片端が開いていれば開いた航路の先端
      const isEndOpen = (vid) => {
        if (isFixedNode(vid)) return false;
        return !this.board.vertices[vid].edgeIds.some((oeid) => {
          if (oeid === shipEdge.id) return false;
          const oe = this.board.edges[oeid];
          return oe.owner === playerId && oe.type === 'ship';
        });
      };
      if (!isEndOpen(shipEdge.v1) && !isEndOpen(shipEdge.v2)) return true;
      return false;
    };

    const movable = [];
    for (const s of myShips) {
      if (s.builtTurn >= this.turnNumber) continue; // 建造した同ターンは移動不可
      if (this._isEdgeBlockedByPirate(s.id)) continue; // 海賊隣接は移動不可
      if (isClosedRouteShip(s)) continue; // 開いた先端のみ
      if (this.getValidShips(playerId, s.id).length > 0) {
        movable.push(s.id);
      }
    }
    return movable;
  }

  // ---------------------------------------------------------------------------
  // 先手決めサイコロ（公式ルール：最も大きい出目の人から時計回り）
  // ---------------------------------------------------------------------------
  rollForOrder(playerId) {
    this.assertTurn(playerId);
    if (this.phase !== 'order_roll') throw new Error('今は順番決めフェーズではありません');

    const p = this.currentPlayer();
    const d1 = 1 + Math.floor(Math.random() * 6);
    const d2 = 1 + Math.floor(Math.random() * 6);
    const sum = d1 + d2;
    this.rollSeq += 1;
    this.lastDice = { d1, d2, sum, seq: this.rollSeq, rollerName: p.name, kind: 'order' };
    this.orderRolls[p.id] = { d1, d2, sum };
    this.addLog(`🎲【順番決め】${p.name}：${d1} ＋ ${d2} ＝ 【${sum}】`);

    // 次の未ロール候補を探す
    const nextCandidateId = this.orderRollCandidates.find((cid) => !this.orderRolls[cid]);
    if (nextCandidateId) {
      this.currentPlayerIndex = this.players.findIndex((pl) => pl.id === nextCandidateId);
      return this.lastDice;
    }

    // 候補全員が振り終わった ➔ 最高出目を判定
    let maxSum = -1;
    for (const cid of this.orderRollCandidates) {
      if (this.orderRolls[cid].sum > maxSum) maxSum = this.orderRolls[cid].sum;
    }
    const winners = this.orderRollCandidates.filter((cid) => this.orderRolls[cid].sum === maxSum);

    if (winners.length > 1) {
      // 同点決戦（再ロール）
      const names = winners.map((id) => this.getPlayer(id).name).join('・');
      this.orderRollRound += 1;
      this.orderRollCandidates = winners;
      this.orderRolls = {};
      this.currentPlayerIndex = this.players.findIndex((pl) => pl.id === winners[0]);
      this.addLog(`⚡ 最高出目【${maxSum}】で同点！${names} で決戦ロールを行います！`);
      return this.lastDice;
    }

    // 先手決定！その人を先頭に席順を回転（時計回り）
    const firstId = winners[0];
    const startIdx = this.players.findIndex((pl) => pl.id === firstId);
    this.players = [
      ...this.players.slice(startIdx),
      ...this.players.slice(0, startIdx),
    ];
    this.players.forEach((pl, i) => { pl.seatIndex = i; });
    this.setupOrder = [
      ...this.players.map((_, i) => i),
      ...this.players.map((_, i) => i).reverse(),
    ];
    this.setupStep = 0;
    this.currentPlayerIndex = 0;
    this.phase = 'setup_settlement';
    const orderStr = this.players.map((pl, i) => `${i + 1}.${pl.name}`).join(' → ');
    this.addLog(`👑 先手決定！順番：${orderStr}。${this.players[0].name} から初期開拓地を配置します！`);
    return this.lastDice;
  }

  // ---------------------------------------------------------------------------
  // 初期配置（スネーク順）
  // ---------------------------------------------------------------------------
  placeSetupSettlement(playerId, vertexId) {
    this.assertTurn(playerId);
    if (this.phase !== 'setup_settlement') throw new Error('今は初期開拓地の配置フェーズではありません');
    if (!this.isDistanceRuleOk(vertexId)) throw new Error('ここには開拓地を建てられません（距離ルール）');

    const p = this.currentPlayer();
    this._recordReviewMoment(p, 'setup', `setup_settlement:${vertexId}`, `🏠 初期開拓地 ${vertexSummary(this.board, vertexId)}`, { vertexId });
    this._pushUndo(p.id, '初期開拓地');
    const v = this.board.vertices[vertexId];
    v.owner = p.id;
    // 初期配置した島は発見済みとして登録（別島への初入植で+2VPボーナス対象）
    if (this.isSeafarers && Array.isArray(v.islandIds)) {
      if (!Array.isArray(p.discoveredIslands)) p.discoveredIslands = [];
      for (const islId of v.islandIds) {
        if (islId >= 0 && !p.discoveredIslands.includes(islId)) p.discoveredIslands.push(islId);
      }
    }
    const isSecondRound = this.setupStep >= this.players.length;
    if (this.isCk && isSecondRound) {
      // 騎士カタン：2つ目の初期配置は最初から都市（2点）！
      v.building = 'city';
      p.citiesLeft -= 1;
    } else {
      v.building = 'settlement';
      p.settlementsLeft -= 1;
    }
    this.lastSetupSettlementId = vertexId;

    // 2周目の初期開拓地（騎士カタンは初期都市）は隣接ヘクスから初期資源を1枚ずつ獲得
    if (isSecondRound) {
      const gained = [];
      for (const hid of v.hexIds) {
        const hex = this.board.hexes[hid];
        if (RESOURCES.includes(hex.terrain)) {
          if (this.giveFromBank(p, hex.terrain, 1) > 0) {
            gained.push(RESOURCE_META[hex.terrain].icon + RESOURCE_META[hex.terrain].name);
          }
        }
      }
      this.addLog(`${this.isCk ? '🏰' : '🏠'} ${p.name} が2つ目の${this.isCk ? '初期都市' : '開拓地'}を配置（初期資源: ${gained.join('・') || 'なし'}）`);
    } else {
      this.addLog(`🏠 ${p.name} が1つ目の開拓地を配置`);
    }

    this.phase = 'setup_road';
  }

  placeSetupRoad(playerId, edgeId) {
    this.assertTurn(playerId);
    if (this.phase !== 'setup_road') throw new Error('今は初期街道の配置フェーズではありません');
    const valid = this.getValidSetupRoads(this.lastSetupSettlementId);
    if (!valid.includes(edgeId)) throw new Error('直前に建てた開拓地に隣接する辺を選んでください');

    const p = this.currentPlayer();
    const prevIdx = this.currentPlayerIndex;
    const edge = this.board.edges[edgeId];
    const asShip = this.isSeafarers && !edge.isLand && edge.isSea;
    this._pushUndo(p.id, asShip ? '初期船' : '初期街道');
    edge.owner = p.id;
    edge.type = asShip ? 'ship' : 'road';
    edge.builtTurn = 0;
    if (asShip) {
      p.shipsLeft -= 1;
      this.addLog(`⛵ ${p.name} が初期船を配置`);
    } else {
      p.roadsLeft -= 1;
      this.addLog(`🛤️ ${p.name} が初期街道を配置`);
    }

    this.setupStep += 1;
    if (this.setupStep < this.setupOrder.length) {
      this.currentPlayerIndex = this.setupOrder[this.setupStep];
      this.phase = 'setup_settlement';
    } else {
      // 初期配置完了 ➔ 先手プレイヤーのターン開始
      this.currentPlayerIndex = 0;
      this.phase = 'pre_roll';
      this.turnNumber = 1;
      this.devCardPlayedThisTurn = false;
      this.addLog(`🎲 初期配置完了！第1ターン：${this.currentPlayer().name} の番です。`);
      this._recordProbHistory('開始', '初期配置完了');
    }
    // 手番が別の人に移ったときだけ取り消し履歴をクリア（最後の人の連続2手番・先手のロール前はそのまま取り消し可！）
    if (this.currentPlayerIndex !== prevIdx) {
      this._clearUndo();
    }
    this.updateLongestRoad();
  }

  // ---------------------------------------------------------------------------
  // サイコロ＆資源生産＆運カウンター計算
  // ---------------------------------------------------------------------------
  rollDice(playerId, forcedDice = null) {
    this.assertTurn(playerId);
    if (this.phase !== 'pre_roll') {
      // 同ターン内の二重タップ／遅延送信ならエラーにせず直前の出目を返す
      if (this.lastDice && this.lastDice.kind === 'turn' && this.lastDice.rollerName === this.currentPlayer().name) {
        return this.lastDice;
      }
      throw new Error(`今はサイコロを振れません（現在: ${this.phase}）`);
    }
    this._clearUndo();

    const beforeProbs = predictWinProbs(this, VALUE_WEIGHTS);
    const d1 = forcedDice && forcedDice.d1 >= 1 && forcedDice.d1 <= 6
      ? Math.floor(forcedDice.d1)
      : (1 + Math.floor(Math.random() * 6));
    const d2 = forcedDice && forcedDice.d2 >= 1 && forcedDice.d2 <= 6
      ? Math.floor(forcedDice.d2)
      : (1 + Math.floor(Math.random() * 6));
    const sum = d1 + d2;
    this.rollSeq += 1;
    const p = this.currentPlayer();
    const eventFace = this.isCk
      ? CK_EVENT_DIE_FACES[Math.floor(Math.random() * CK_EVENT_DIE_FACES.length)]
      : null;
    if (this.isCk) this.ck.lastEventDie = eventFace;
    this.lastDice = { d1, d2, sum, seq: this.rollSeq, rollerName: p.name, kind: 'turn', eventFace };
    this.totalRolls += 1;
    this.diceCounts[sum] += 1;

    this.rollHistory.push({ turn: this.turnNumber, roller: p.name, d1, d2, sum, eventFace });
    if (this.rollHistory.length > 50) this.rollHistory.shift();

    const evLabel = eventFace
      ? (eventFace === 'barbarian' ? ' / ⛵蛮族船' : ` / ${CK_TRACKS[eventFace].icon}${CK_TRACKS[eventFace].name}`)
      : '';
    this.addLog(`🎲 ${p.name} がサイコロを振った：赤${d1} ＋ 黄${d2} ＝ 【${sum}】${evLabel}`);

    // 騎士カタン：資源生産の前にイベントダイスを解決！
    if (this.isCk && eventFace) {
      if (eventFace === 'barbarian') {
        this.ck.barbarianPos += 1;
        this.addLog(`⛵ 蛮族船が前進！（${this.ck.barbarianPos} / ${this.ck.barbarianMax}）`);
        if (this.ck.barbarianPos >= this.ck.barbarianMax) {
          this._resolveBarbarianAttack();
          if (this.phase === 'finished') return this.lastDice;
        }
      } else {
        // 商業(黄) / 科学(緑) / 政治(青)：対応Lv >= d1-1 (Lv1:赤1-2, Lv2:赤1-3, ..., Lv5:赤1-6) なら進歩カード獲得！
        for (const pl of this.players) {
          const lv = pl.cityTracks[eventFace] || 0;
          if (lv >= 1 && d1 <= lv + 1) {
            this._drawProgressCard(pl, eventFace);
          }
        }
      }
    }

    // 毎ロール、各プレイヤーの理論期待獲得数（非ブロックヘクス）を加算
    const expectedThisRoll = new Map();
    for (const pl of this.players) {
      let exp = 0;
      for (const v of this.board.vertices) {
        if (v.owner !== pl.id) continue;
        const mult = v.building === 'city' ? 2 : 1;
        for (const hid of v.hexIds) {
          const hex = this.board.hexes[hid];
          if ((!RESOURCES.includes(hex.terrain) && hex.terrain !== 'gold') || !hex.number) continue;
          if (hid === this.board.robberHexId) continue;
          exp += mult * (DICE_PIPS[hex.number] / 36);
        }
      }
      expectedThisRoll.set(pl.id, exp);
      pl.luck.expectedGainedByDice += exp;
    }

    if (sum === 7) {
      // 期待値分だけ運スコアを更新（7は生産0）
      for (const pl of this.players) {
        pl.luck.luckScore = Math.round((pl.luck.actualGainedByDice - pl.luck.expectedGainedByDice) * 10) / 10;
      }

      // バースト上限（通常7枚、騎士カタンは城壁1個ごとに+2枚。交易品も手札枚数に含む）
      this.pendingDiscards = {};
      for (const pl of this.players) {
        const cnt = this.getPlayerHandCount(pl);
        const limit = this.isCk ? 7 + (pl.cityWalls || 0) * 2 : 7;
        if (cnt > limit) {
          this.pendingDiscards[pl.id] = Math.floor(cnt / 2);
        }
      }
      this.postDiscardPhase = null;
      this.postRobberPhase = 'main';
      if (Object.keys(this.pendingDiscards).length > 0) {
        const names = Object.keys(this.pendingDiscards)
          .map((id) => `${this.getPlayer(id).name}(${this.pendingDiscards[id]}枚)`)
          .join('、');
        this.addLog(`💥 7が出た！バースト発生：${names} は手札を半分捨ててください。`);
        this._setPhaseOrProgressDiscard('discard');
      } else if (this.isCk && !this.ck.barbarianFirstAttackDone) {
        this.addLog(`⛵ 初回の蛮族襲来前のため、盗賊は移動しません。`);
        this._setPhaseOrProgressDiscard('main');
      } else {
        this.addLog(`🏴‍☠️ 7が出た！${p.name} は盗賊を移動させてください。`);
        this._setPhaseOrProgressDiscard('robber_move');
      }
      return this.lastDice;
    }

    // 2〜6, 8〜12: 資源（＆騎士カタンは都市から商品）生産
    const demands = {};
    RESOURCES.forEach((r) => { demands[r] = {}; });
    const commDemands = { cloth: {}, paper: {}, coin: {} };
    const TERRAIN_TO_COMM = { sheep: 'cloth', wood: 'paper', ore: 'coin' };

    const vertexGainMap = new Map(); // vertexId -> { vertexId, playerId, items: [{ key, amt }] }
    const addVertexGain = (vid, pid, key, amt) => {
      if (!vertexGainMap.has(vid)) vertexGainMap.set(vid, { vertexId: vid, playerId: pid, items: [] });
      const entry = vertexGainMap.get(vid);
      const ex = entry.items.find((x) => x.key === key);
      if (ex) ex.amt += amt;
      else entry.items.push({ key, amt });
    };

    const goldDemands = {}; // { playerId: count }（航海者版：黄金の川）
    for (const hex of this.board.hexes) {
      if (hex.number !== sum || hex.terrain === 'desert' || hex.terrain === 'sea') continue;
      const isBlocked = hex.id === this.board.robberHexId;
      for (const vid of hex.vertexIds) {
        const v = this.board.vertices[vid];
        if (!v.owner) continue;
        const mult = v.building === 'city' ? 2 : 1;
        if (isBlocked) {
          const victim = this.getPlayer(v.owner);
          victim.luck.robberBlockedLoss += mult;
          continue;
        }
        if (hex.terrain === 'gold') {
          // 航海者版：黄金の川（騎士×航海者でも交易品は出ず、好きな資源のみ！）
          goldDemands[v.owner] = (goldDemands[v.owner] || 0) + mult;
          continue;
        }
        if (this.isCk && v.building === 'city' && TERRAIN_TO_COMM[hex.terrain]) {
          // 騎士カタン：木/羊/鉄の都市は資源1＋対応商品1を生産！
          demands[hex.terrain][v.owner] = (demands[hex.terrain][v.owner] || 0) + 1;
          const cm = TERRAIN_TO_COMM[hex.terrain];
          commDemands[cm][v.owner] = (commDemands[cm][v.owner] || 0) + 1;
          addVertexGain(vid, v.owner, hex.terrain, 1);
          addVertexGain(vid, v.owner, cm, 1);
        } else {
          demands[hex.terrain][v.owner] = (demands[hex.terrain][v.owner] || 0) + mult;
          addVertexGain(vid, v.owner, hex.terrain, mult);
        }
      }
    }

    const gainSummary = [];
    const gainedByPlayer = new Set();
    const gainsByPlayer = {};
    const recordGain = (pid, key, amt) => {
      if (!gainsByPlayer[pid]) gainsByPlayer[pid] = [];
      const ex = gainsByPlayer[pid].find((x) => x.key === key);
      if (ex) ex.amt += amt;
      else gainsByPlayer[pid].push({ key, amt });
    };

    for (const r of RESOURCES) {
      const entries = Object.entries(demands[r]);
      if (entries.length === 0) continue;
      const totalNeed = entries.reduce((s, [, amt]) => s + amt, 0);
      if (totalNeed <= this.bank[r] || entries.length === 1) {
        for (const [pid, amt] of entries) {
          const pl = this.getPlayer(pid);
          const got = this.giveFromBank(pl, r, amt);
          if (got > 0) {
            pl.luck.actualGainedByDice += got;
            gainedByPlayer.add(pid);
            recordGain(pid, r, got);
            gainSummary.push(`${pl.name}:${RESOURCE_META[r].icon}×${got}`);
          }
        }
      } else {
        this.addLog(`⚠️ 銀行の${RESOURCE_META[r].name}が不足しているため、今回は配布されませんでした。`);
      }
    }

    // 航海者版：黄金の川（金鉱）配布（Botは即選択、人間は sf_gold で好きな資源を選択）
    if (this.isSeafarers) {
      this.sf.pendingGold = {};
      for (const [pid, amt] of Object.entries(goldDemands)) {
        const pl = this.getPlayer(pid);
        if (!pl || amt <= 0) continue;
        gainedByPlayer.add(pid);
        if (pl.isBot) {
          for (let k = 0; k < amt; k++) {
            const pick = [...RESOURCES]
              .filter((r) => (this.bank[r] || 0) > 0)
              .sort((a, b) => ((a === 'wheat' || a === 'ore') ? -1 : 0) - ((b === 'wheat' || b === 'ore') ? -1 : 0) || (pl.resources[a] - pl.resources[b]))[0];
            if (pick && this.giveFromBank(pl, pick, 1) > 0) {
              pl.luck.actualGainedByDice += 1;
              recordGain(pid, pick, 1);
              gainSummary.push(`${pl.name}(黄金):${RESOURCE_META[pick].icon}×1`);
            }
          }
        } else {
          this.sf.pendingGold[pid] = amt;
        }
      }
    }

    // 騎士カタン：商品配布＆科学Lv3(水道橋)効果
    if (this.isCk) {
      for (const cm of COMMODITIES) {
        for (const [pid, amt] of Object.entries(commDemands[cm])) {
          const pl = this.getPlayer(pid);
          const got = Math.min(this.bank[cm] || 0, amt);
          if (got > 0) {
            this.bank[cm] -= got;
            pl.commodities[cm] += got;
            pl.luck.actualGainedByDice += got;
            gainedByPlayer.add(pid);
            recordGain(pid, cm, got);
            gainSummary.push(`${pl.name}:${COMMODITY_META[cm].icon}×${got}`);
          }
        }
      }
      this.ck.pendingAqueduct = [];
      for (const pl of this.players) {
        if ((pl.cityTracks.science || 0) >= 3 && !gainedByPlayer.has(pl.id)) {
          if (pl.isBot) {
            // Bot は手札で一番少ない資源を自動獲得
            const leastRes = [...RESOURCES].sort((a, b) => pl.resources[a] - pl.resources[b])[0];
            if (this.giveFromBank(pl, leastRes, 1) > 0) {
              recordGain(pl.id, leastRes, 1);
              gainSummary.push(`${pl.name}(水道橋):${RESOURCE_META[leastRes].icon}×1`);
            }
          } else {
            // 人間プレイヤーは好きな資源1枚を自分で選べる！
            this.ck.pendingAqueduct.push(pl.id);
          }
        }
      }
    }

    this.lastDice.gainsByPlayer = gainsByPlayer;
    this.lastDice.gainVertices = [...vertexGainMap.values()];

    for (const pl of this.players) {
      pl.luck.luckScore = Math.round((pl.luck.actualGainedByDice - pl.luck.expectedGainedByDice) * 10) / 10;
    }

    this._recordWpaDelta(beforeProbs, 'dice', (pl, d) =>
      `第${this.turnNumber}T 出目【${sum}】：${pl.name} 勝率 ${d > 0 ? '+' : ''}${d}%`
    );
    this._recordProbHistory(p.name, `🎲 出目【${sum}】`);

    if (gainSummary.length > 0) {
      this.addLog(`📦 資源生産：${gainSummary.join(' / ')}`);
    } else {
      this.addLog(`💨 今回は誰も資源を獲得できませんでした。`);
    }

    const hasPendingGold = this.isSeafarers && Object.keys(this.sf.pendingGold || {}).length > 0;
    const afterGoldPhase = (this.isCk && this.ck.pendingAqueduct.length > 0) ? 'ck_aqueduct' : 'main';
    if (hasPendingGold) {
      const gNames = Object.keys(this.sf.pendingGold).map((id) => this.getPlayer(id)?.name || '').join('・');
      this.sf.postGoldPhase = afterGoldPhase;
      this.addLog(`🪙 黄金の川！${gNames} は好きな資源を選んでください。`);
      this._setPhaseOrProgressDiscard('sf_gold');
    } else if (this.isCk && this.ck.pendingAqueduct.length > 0) {
      const aqNames = this.ck.pendingAqueduct.map((id) => this.getPlayer(id)?.name || '').join('・');
      this.addLog(`💧 水道橋（科学Lv3）発動！${aqNames} は好きな資源を1枚選んでください。`);
      this._setPhaseOrProgressDiscard('ck_aqueduct');
    } else {
      this._setPhaseOrProgressDiscard('main');
    }
    return this.lastDice;
  }

  chooseGoldResource(playerId, resource) {
    if (!this.isSeafarers || this.phase !== 'sf_gold') throw new Error('今は黄金の川の資源選択フェーズではありません');
    const rem = this.sf.pendingGold?.[playerId] || 0;
    if (rem <= 0) throw new Error('あなたは黄金の川の選択対象ではありません');
    if (!RESOURCES.includes(resource)) throw new Error('無効な資源です');
    const p = this.getPlayer(playerId);
    const got = this.giveFromBank(p, resource, 1);
    if (got > 0) p.luck.actualGainedByDice += got;
    this.addLog(`🪙 ${p.name} が黄金の川で ${RESOURCE_META[resource].icon}${RESOURCE_META[resource].name} を獲得！`);
    if (rem <= 1) {
      delete this.sf.pendingGold[playerId];
    } else {
      this.sf.pendingGold[playerId] = rem - 1;
    }
    if (Object.keys(this.sf.pendingGold).length === 0) {
      const nextP = this.sf.postGoldPhase || 'main';
      this.sf.postGoldPhase = null;
      this.phase = nextP;
    }
  }

  // ---------------------------------------------------------------------------
  // 資源＋交易品の共通ヘルパー（騎士カタンでは交易品も手札・交渉・強奪対象）
  // ---------------------------------------------------------------------------
  _tradableKeys() {
    return this.isCk ? [...RESOURCES, ...COMMODITIES] : RESOURCES;
  }

  _cardMeta(key) {
    return RESOURCE_META[key] || COMMODITY_META[key] || { name: key, icon: '🃏' };
  }

  _getCardCount(p, key) {
    if (COMMODITIES.includes(key)) return (p.commodities && p.commodities[key]) || 0;
    return (p.resources && p.resources[key]) || 0;
  }

  _addCard(p, key, delta) {
    if (COMMODITIES.includes(key)) {
      p.commodities[key] = (p.commodities[key] || 0) + delta;
    } else {
      p.resources[key] = (p.resources[key] || 0) + delta;
    }
  }

  getPlayerHandCount(p) {
    return totalCards(p.resources) + (this.isCk ? totalCards(p.commodities) : 0);
  }

  _hasAllCards(p, map) {
    for (const k of this._tradableKeys()) {
      if (this._getCardCount(p, k) < (map[k] || 0)) return false;
    }
    return true;
  }

  // ---------------------------------------------------------------------------
  // 7バースト破棄・盗賊移動・強奪
  // ---------------------------------------------------------------------------
  discardResources(playerId, discards) {
    if (this.phase !== 'discard') throw new Error('今はバースト破棄フェーズではありません');
    const need = this.pendingDiscards[playerId];
    if (!need) throw new Error('あなたは破棄する必要がありません');

    const p = this.getPlayer(playerId);
    const keys = this._tradableKeys();
    let sum = 0;
    for (const k of keys) {
      const c = Math.max(0, Math.floor(discards[k] || 0));
      if (c > this._getCardCount(p, k)) throw new Error(`${this._cardMeta(k).name}の枚数が手札を超えています`);
      sum += c;
    }
    if (sum !== need) throw new Error(`合計 ${need} 枚ちょうど選んで捨ててください（現在 ${sum} 枚）`);

    const beforeProbs = predictWinProbs(this, VALUE_WEIGHTS);
    for (const k of keys) {
      const c = Math.max(0, Math.floor(discards[k] || 0));
      if (c > 0) {
        this._addCard(p, k, -c);
        this.bank[k] = (this.bank[k] || 0) + c;
      }
    }
    if (this.postDiscardPhase === 'main') {
      this._recordProbHistory(p.name, `💣 妨害による破棄(${need}枚)`);
      delete this.pendingDiscards[playerId];
      this.addLog(`💣 ${p.name} が【妨害】により ${need} 枚破棄しました。`);
    } else {
      p.luck.burstLostCards += need;
      this._recordWpaDelta(beforeProbs, 'burst', (pl, d) =>
        `第${this.turnNumber}T 7バースト(${p.name}が${need}枚破棄)：${pl.name} 勝率 ${d > 0 ? '+' : ''}${d}%`
      );
      this._recordProbHistory(p.name, `💥 バースト破棄(${need}枚)`);
      delete this.pendingDiscards[playerId];
      this.addLog(`🗑️ ${p.name} がバーストで ${need} 枚破棄しました。`);
    }

    if (Object.keys(this.pendingDiscards).length === 0) {
      if (this.postDiscardPhase) {
        this.phase = this.postDiscardPhase;
        this.postDiscardPhase = null;
      } else if (this.isCk && !this.ck.barbarianFirstAttackDone) {
        this.phase = 'main';
      } else {
        this.phase = 'robber_move';
        this.addLog(`🏴‍☠️ ${this.currentPlayer().name} は盗賊を移動させてください。`);
      }
    }
  }

  moveRobber(playerId, hexId) {
    this.assertTurn(playerId);
    if (this.phase !== 'robber_move') throw new Error('今は盗賊・海賊の移動フェーズではありません');
    if (hexId < 0 || hexId >= this.board.hexes.length) throw new Error('無効なヘクスです');
    const hex = this.board.hexes[hexId];
    const isPirateMove = this.isSeafarers && hex.terrain === 'sea';
    if (!isPirateMove && hex.terrain === 'sea') throw new Error('海ヘクスには盗賊を置けません');
    if (isPirateMove) {
      if (hexId === this.board.pirateHexId) throw new Error('現在と同じ海ヘクスには海賊を置けません');
    } else {
      if (hexId === this.board.robberHexId) throw new Error('現在と同じ場所には置けません。別のヘクスを選んでください');
    }

    // 奪える相手が0人なら運要素が起きないため、移動前の状態をUndo保存して置き直し可能にする
    const preMoveRobberHex = this.board.robberHexId;
    const preMovePirateHex = this.board.pirateHexId;
    const p = this.currentPlayer();
    const adjOwners = new Set();
    if (isPirateMove) {
      // 海賊：隣接する辺に船を持つ他プレイヤーが強奪対象（公式ルール）
      for (const eid of hex.edgeIds) {
        const e = this.board.edges[eid];
        if (e.owner && e.owner !== p.id && e.type === 'ship') {
          const op = this.getPlayer(e.owner);
          if (this.getPlayerHandCount(op) > 0) adjOwners.add(e.owner);
        }
      }
    } else {
      for (const vid of hex.vertexIds) {
        const v = this.board.vertices[vid];
        if (v.owner && v.owner !== p.id) {
          const op = this.getPlayer(v.owner);
          if (this.getPlayerHandCount(op) > 0) adjOwners.add(v.owner);
        }
      }
    }
    const targets = [...adjOwners];
    if (targets.length === 0) {
      this._pushUndo(p.id, isPirateMove ? '海賊移動' : '盗賊移動');
    }

    if (isPirateMove) {
      this.prevRobberHexId = null;
      this.sf.prevPirateHexId = preMovePirateHex;
      this.board.pirateHexId = hexId;
      this.addLog(`🏴‍☠️⛵ ${p.name} が海賊を海ヘクスへ移動！`);
      this._recordProbHistory(p.name, `⛵ 海賊移動`, p.id);
    } else {
      this.sf.prevPirateHexId = null;
      this.prevRobberHexId = preMoveRobberHex;
      this.board.robberHexId = hexId;
      const label = hex.terrain === 'desert'
        ? '砂漠'
        : (hex.terrain === 'gold'
          ? `黄金の川(${hex.number})`
          : `${(RESOURCE_META[hex.terrain] || { name: hex.terrain }).name}(${hex.number || ''})`);
      this.addLog(`🏴‍☠️ ${p.name} が盗賊を ${label} に移動！`);
      this._recordProbHistory(p.name, `🏴‍☠️ 盗賊移動(${label})`, p.id);
    }
    if (this.isCk && this.ck.bishopActive) {
      // 司教（公式ルール）：隣接する他プレイヤー全員から1枚ずつ奪う！
      if (targets.length === 0) {
        this.ck.bishopActive = false;
        this.phase = this.postRobberPhase;
      } else if (p.isBot) {
        this.ck.bishopActive = false;
        const stolenNames = [];
        for (const tid of targets) {
          const vic = this.getPlayer(tid);
          if (vic && this.getPlayerHandCount(vic) > 0) {
            this._executeSteal(p, vic);
            stolenNames.push(vic.name);
          }
        }
        if (stolenNames.length > 0) {
          this.addLog(`⛪ 司教の効果で ${p.name} が ${stolenNames.join('・')} 全員から1枚ずつ奪いました！`);
        }
        this.phase = this.postRobberPhase;
      } else {
        // 人間プレイヤーは盗賊と同じく1人ずつ自分でカードを引いて全員から奪える！
        this.stealTargets = targets;
        this.phase = 'robber_steal';
        this.addLog(`⛪ 司教発動！${p.name} は隣接する ${targets.length}人 から1枚ずつカードを引いてください。`);
      }
    } else if (targets.length === 0) {
      this.phase = this.postRobberPhase;
    } else if (targets.length === 1 && p.isBot) {
      // Bot の場合のみ対象1人なら即強奪（人間はカード選択エフェクトで選ぶ）
      this._executeSteal(p, this.getPlayer(targets[0]));
      this.phase = this.postRobberPhase;
    } else {
      this.stealTargets = targets;
      this.phase = 'robber_steal';
      this.addLog(`👉 ${p.name} は奪う相手・カードを選んでください。`);
    }
  }

  cancelRobberMove(playerId) {
    this.assertTurn(playerId);
    if (this.phase !== 'robber_steal') throw new Error('今は盗賊・海賊の場所を置き直せません');
    if (this.prevRobberHexId !== null) {
      this.board.robberHexId = this.prevRobberHexId;
      this.prevRobberHexId = null;
    } else if (this.sf && this.sf.prevPirateHexId !== null) {
      this.board.pirateHexId = this.sf.prevPirateHexId;
      this.sf.prevPirateHexId = null;
    } else {
      throw new Error('戻せる場所がありません');
    }
    this.stealTargets = [];
    this.phase = 'robber_move';
    this.addLog(`↩️ ${this.currentPlayer().name} が盗賊・海賊の配置をやり直します。`);
  }

  stealFrom(playerId, targetId) {
    this.assertTurn(playerId);
    if (this.phase !== 'robber_steal') throw new Error('今は強奪フェーズではありません');
    if (!this.stealTargets.includes(targetId)) throw new Error('その相手からは奪えません');

    // カードをランダムに引いた瞬間に盗賊・海賊の置き直し・Undoを不可にする
    this.prevRobberHexId = null;
    if (this.sf) this.sf.prevPirateHexId = null;
    this._clearUndo();
    const thief = this.currentPlayer();
    const victim = this.getPlayer(targetId);
    const stolenResource = this._executeSteal(thief, victim);

    if (this.isCk && this.ck.bishopActive) {
      // 司教：まだ奪っていない隣接相手が残っていれば続けて強奪！
      this.stealTargets = this.stealTargets.filter((id) => id !== targetId);
      this.prevRobberHexId = null; // 1人奪った後は盗賊位置のやり直し不可
      if (this.stealTargets.length === 0) {
        this.ck.bishopActive = false;
        this.phase = this.postRobberPhase;
      }
    } else {
      this.stealTargets = [];
      this.prevRobberHexId = null;
      this.phase = this.postRobberPhase;
    }
    return stolenResource;
  }

  _executeSteal(thief, victim) {
    const pool = [];
    for (const k of this._tradableKeys()) {
      const cnt = this._getCardCount(victim, k);
      for (let i = 0; i < cnt; i++) pool.push(k);
    }
    if (pool.length === 0) return null;
    const beforeProbs = predictWinProbs(this, VALUE_WEIGHTS);
    const picked = pool[Math.floor(Math.random() * pool.length)];
    const meta = this._cardMeta(picked);
    this._addCard(victim, picked, -1);
    this._addCard(thief, picked, 1);

    victim.luck.stolenFromCount += 1;
    victim.luck.stolenFromCards += 1;
    thief.luck.stoleCards += 1;
    this._recordWpaDelta(beforeProbs, 'steal', (pl, d) =>
      `第${this.turnNumber}T 盗賊強奪(${thief.name}←${victim.name}・${meta.icon})：${pl.name} 勝率 ${d > 0 ? '+' : ''}${d}%`
    );
    this._recordProbHistory(thief.name, `🏴‍☠️ ${victim.name}から${meta.icon}強奪`);
    this._emitEvent(
      'stolen',
      '😱',
      '盗賊に奪われた！',
      `${thief.name} に ${meta.icon}${meta.name} を1枚奪われました…`,
      'red',
      { victimId: victim.id, onlyVictim: true, shake: true }
    );
    this.addLog(`💰 ${thief.name} が ${victim.name} からカードを1枚奪いました！`);
    return picked;
  }

  // ---------------------------------------------------------------------------
  // 建設（街道・開拓地・都市）
  // ---------------------------------------------------------------------------
  buildRoad(playerId, edgeId, isFree = false) {
    this.assertTurn(playerId);
    if (isFree) {
      if (this.phase !== 'road_building') throw new Error('街道建設カードの効果中ではありません');
    } else {
      if (this.phase !== 'main') throw new Error('メインフェーズでのみ建設できます');
    }

    const p = this.currentPlayer();
    if (p.roadsLeft <= 0) throw new Error('街道コマが残っていません（上限15本）');
    const valid = this.getValidRoads(p.id);
    if (!valid.includes(edgeId)) throw new Error('そこには街道を建設できません');

    if (!isFree) {
      if (!hasResources(p.resources, BUILD_COSTS.road)) throw new Error('資源が足りません');
      this._recordReviewMoment(p, 'main', `build_road:${edgeId}`, `🛤️ 街道建設 (辺#${edgeId})`, { edgeId });
      this._pushUndo(p.id, '街道建設');
      this.payToBank(p, BUILD_COSTS.road);
    } else {
      this._pushUndo(p.id, '無料街道建設');
    }
    const edge = this.board.edges[edgeId];
    edge.owner = p.id;
    edge.type = 'road';
    edge.builtTurn = this.turnNumber;
    p.roadsLeft -= 1;
    this.addLog(`🛤️ ${p.name} が街道を建設しました。`);

    this.updateLongestRoad();
    this._recordProbHistory(p.name, '🛤️ 街道建設', p.id);
    if (this.isSeafarers) this._revealAdjacentFog(edge, p);

    if (isFree) {
      this.freeRoadsToPlace -= 1;
      const canMore = this.getValidRoads(p.id).length > 0 || (this.isSeafarers && this.getValidShips(p.id).length > 0);
      if (this.freeRoadsToPlace <= 0 || !canMore) {
        this.freeRoadsToPlace = 0;
        this.phase = this.postRobberPhase; // 街道建設前に戻る（通常は main or pre_roll）
      }
    }
    this.checkVictory();
  }

  buildShip(playerId, edgeId, isFree = false) {
    this.assertTurn(playerId);
    if (!this.isSeafarers) throw new Error('航海者版専用です');
    if (isFree) {
      if (this.phase !== 'road_building') throw new Error('街道建設カードの効果中ではありません');
    } else {
      if (this.phase !== 'main') throw new Error('メインフェーズでのみ建造できます');
    }
    const p = this.currentPlayer();
    if (p.shipsLeft <= 0) throw new Error('船コマが残っていません（上限15隻）');
    const valid = this.getValidShips(p.id);
    if (!valid.includes(edgeId)) throw new Error('そこには船を建造できません（海賊の近くや未接続の海は不可）');

    if (!isFree) {
      if (!hasResources(p.resources, BUILD_COSTS.ship)) throw new Error('資源が足りません（木1＋羊1）');
      this._pushUndo(p.id, '船建造');
      this.payToBank(p, BUILD_COSTS.ship);
    } else {
      this._pushUndo(p.id, '無料船建造');
    }
    const edge = this.board.edges[edgeId];
    edge.owner = p.id;
    edge.type = 'ship';
    edge.builtTurn = this.turnNumber;
    p.shipsLeft -= 1;
    this.addLog(`⛵ ${p.name} が船を建造しました！`);
    this.updateLongestRoad();
    this._recordProbHistory(p.name, '⛵ 船建造', p.id);
    this._revealAdjacentFog(edge, p);

    if (isFree) {
      this.freeRoadsToPlace -= 1;
      const canMore = this.getValidRoads(p.id).length > 0 || this.getValidShips(p.id).length > 0;
      if (this.freeRoadsToPlace <= 0 || !canMore) {
        this.freeRoadsToPlace = 0;
        this.phase = this.postRobberPhase;
      }
    }
    this.checkVictory();
  }

  moveShip(playerId, fromEdgeId, toEdgeId) {
    this.assertTurn(playerId);
    if (!this.isSeafarers || this.phase !== 'main') throw new Error('今は船を移動できません');
    if (this.sf.shipMovedThisTurn) throw new Error('船の移動は1ターンに1隻までです');
    const movable = this.getValidMovableShips(playerId);
    if (!movable.includes(fromEdgeId)) throw new Error('その船は移動できません（開いた先端・前ターン以前建造・海賊非隣接のみ）');
    const validTargets = this.getValidShips(playerId, fromEdgeId);
    if (!validTargets.includes(toEdgeId)) throw new Error('その場所には船を移動できません');

    const p = this.currentPlayer();
    this._pushUndo(p.id, '船移動');
    const src = this.board.edges[fromEdgeId];
    const dst = this.board.edges[toEdgeId];
    src.owner = null;
    src.type = null;
    src.builtTurn = -1;
    dst.owner = p.id;
    dst.type = 'ship';
    dst.builtTurn = this.turnNumber;
    this.sf.shipMovedThisTurn = true;
    this.updateLongestRoad();
    this.addLog(`⛵ ${p.name} が船を移動しました！`);
    this._recordProbHistory(p.name, '⛵ 船移動', p.id);
    this._revealAdjacentFog(dst, p);
    this.checkVictory();
  }

  _revealAdjacentFog(edge, player) {
    if (!this.isSeafarers || !edge) return;
    const adjHexIds = new Set();
    for (const vid of [edge.v1, edge.v2]) {
      const v = this.board.vertices[vid];
      if (!v) continue;
      for (const hid of v.hexIds) adjHexIds.add(hid);
    }
    let goldCount = 0;
    for (const hid of adjHexIds) {
      const h = this.board.hexes[hid];
      if (!h || !h.fog || h.terrain !== 'fog') continue;
      this._clearUndo();
      h.terrain = h.hiddenTerrain || 'sea';
      h.number = h.hiddenNumber || null;
      h.fog = false;
      h.hiddenTerrain = null;
      h.hiddenNumber = null;
      // 隣接頂点・辺の陸海フラグを更新
      for (const vid of h.vertexIds) {
        const vv = this.board.vertices[vid];
        const ts = vv.hexIds.map((id) => this.board.hexes[id]);
        vv.isLand = ts.some((hx) => hx.terrain !== 'sea' && hx.terrain !== 'fog');
        vv.islandIds = [...new Set(ts.filter((hx) => hx.terrain !== 'sea' && hx.terrain !== 'fog' && hx.islandId >= 0).map((hx) => hx.islandId))];
      }
      for (const eid of h.edgeIds) {
        const ee = this.board.edges[eid];
        const ts = ee.hexIds.map((id) => this.board.hexes[id].terrain);
        ee.isLand = ts.some((t) => t !== 'sea' && t !== 'fog');
        ee.isSea = ts.some((t) => t === 'sea' || t === 'fog') || ee.hexIds.length === 1;
        ee.isCoast = ee.isLand && ee.isSea;
      }
      if (h.terrain === 'sea') {
        this.addLog(`🌫️ ${player.name} が霧を晴らした → 🌊 海でした！`);
      } else if (h.terrain === 'gold') {
        this.addLog(`🌫️✨ ${player.name} が霧の中から【🪙 黄金の川(${h.number})】を発見！`);
        this._emitEvent('fog_reveal', '🌫️🪙', '黄金の川を発見！', `${player.name} が霧を晴らし黄金の川(${h.number})を発見！`, 'gold');
        goldCount += 1;
      } else if (RESOURCES.includes(h.terrain)) {
        const meta = RESOURCE_META[h.terrain];
        const got = this.giveFromBank(player, h.terrain, 1);
        this.addLog(`🌫️✨ ${player.name} が霧の中から【${meta.icon}${meta.name}(${h.number})】を発見！${got > 0 ? `（探検ボーナス ${meta.icon}+1）` : ''}`);
        this._emitEvent('fog_reveal', `🌫️${meta.icon}`, '霧の島を発見！', `${player.name} が ${meta.name}(${h.number}) を発見！`, 'emerald');
      }
    }
    if (goldCount > 0) {
      if (player.isBot) {
        for (let k = 0; k < goldCount; k++) {
          const pick = [...RESOURCES].filter((r) => (this.bank[r] || 0) > 0).sort((a, b) => player.resources[a] - player.resources[b])[0];
          if (pick) this.giveFromBank(player, pick, 1);
        }
      } else {
        this.sf.pendingGold[player.id] = (this.sf.pendingGold[player.id] || 0) + goldCount;
        this.sf.postGoldPhase = this.phase === 'sf_gold' ? (this.sf.postGoldPhase || 'main') : this.phase;
        this.phase = 'sf_gold';
      }
    }
  }

  buildSettlement(playerId, vertexId) {
    this.assertTurn(playerId);
    if (this.phase !== 'main') throw new Error('メインフェーズでのみ建設できます');

    const p = this.currentPlayer();
    if (p.settlementsLeft <= 0) throw new Error('開拓地コマが残っていません（上限5個）');
    const valid = this.getValidSettlements(p.id);
    if (!valid.includes(vertexId)) throw new Error('そこには開拓地を建設できません');
    if (!hasResources(p.resources, BUILD_COSTS.settlement)) throw new Error('資源が足りません');

    this._recordReviewMoment(p, 'main', `build_settlement:${vertexId}`, `🏠 開拓地 ${vertexSummary(this.board, vertexId)}`, { vertexId });
    this._pushUndo(p.id, '開拓地建設');
    this.payToBank(p, BUILD_COSTS.settlement);
    const v = this.board.vertices[vertexId];
    v.owner = p.id;
    v.building = 'settlement';
    p.settlementsLeft -= 1;
    this.addLog(`🏠 ${p.name} が開拓地を建設しました！`);

    // 航海者版：初期配置した島以外の新しい島に初めて上陸したら +2 VP ボーナス！
    if (this.isSeafarers && Array.isArray(v.islandIds)) {
      if (!Array.isArray(p.discoveredIslands)) p.discoveredIslands = [];
      for (const islId of v.islandIds) {
        if (islId >= 0 && !p.discoveredIslands.includes(islId)) {
          p.discoveredIslands.push(islId);
          p.islandBonusVP = (p.islandBonusVP || 0) + SF_NEW_ISLAND_VP;
          this.addLog(`🏝️✨ ${p.name} が新島(#${islId})を初開拓！ボーナス ＋${SF_NEW_ISLAND_VP} VP 獲得！`);
          this._emitEvent('new_island', '🏝️✨', '新島開拓ボーナス！', `${p.name} が未知の島に上陸（＋${SF_NEW_ISLAND_VP} 勝利点）`, 'gold');
        }
      }
    }

    // 相手の街道を分断した可能性があるため最長交易路を再計算
    this.updateLongestRoad();
    this._recordProbHistory(p.name, '🏠 開拓地建設', p.id);
    this.checkVictory();
  }

  _upgradeVertexToCity(p, v) {
    if (v.pillagedCity) {
      // 横倒し都市を立て直す（都市コマはすでに盤面上にあるため在庫変動なし・開拓地コマも戻らない）
      v.building = 'city';
      v.pillagedCity = false;
      return 'rebuilt';
    }
    v.building = 'city';
    p.citiesLeft -= 1;
    // 公式ルール：他に横倒し都市があれば、空いた開拓地コマをそこへ即座に入れ替え、横倒し都市コマを手元へ戻す
    const otherPillaged = this.board.vertices.find((ov) => ov.owner === p.id && ov.building === 'settlement' && ov.pillagedCity);
    if (otherPillaged) {
      otherPillaged.pillagedCity = false;
      p.citiesLeft += 1;
      this.addLog(`🔄 空いた開拓地コマを横倒し都市と入れ替えたため、都市コマが1個手元に戻りました。`);
      return 'swapped';
    }
    p.settlementsLeft += 1; // 通常の開拓地コマが手元に戻る
    return 'normal';
  }

  _downgradeCityByBarbarian(p, v) {
    if (v.cityWall) {
      v.cityWall = false;
      p.cityWalls = Math.max(0, p.cityWalls - 1);
    }
    v.building = 'settlement';
    if (p.settlementsLeft > 0) {
      v.pillagedCity = false;
      p.citiesLeft += 1;
      p.settlementsLeft -= 1;
      return false; // 通常格下げ
    }
    // 公式ルール：開拓地コマ在庫0の状態で都市が陥落した場合、都市コマを横倒しにして開拓地扱いとする（都市コマは戻らない）
    v.pillagedCity = true;
    return true; // 横倒し都市
  }

  buildCity(playerId, vertexId) {
    this.assertTurn(playerId);
    if (this.phase !== 'main') throw new Error('メインフェーズでのみ建設できます');

    const p = this.currentPlayer();
    const valid = this.getValidCities(p.id);
    if (!valid.includes(vertexId)) {
      if (p.citiesLeft <= 0) throw new Error('都市コマが残っていません（上限4個）');
      throw new Error('自分の開拓地を選んで都市にアップグレードしてください');
    }
    if (!hasResources(p.resources, BUILD_COSTS.city)) throw new Error('資源が足りません');

    const v = this.board.vertices[vertexId];
    this._recordReviewMoment(p, 'main', `build_city:${vertexId}`, `🏰 都市化 ${vertexSummary(this.board, vertexId)}`, { vertexId });
    this._pushUndo(p.id, '都市化');
    this.payToBank(p, BUILD_COSTS.city);
    const kind = this._upgradeVertexToCity(p, v);
    if (kind === 'rebuilt') {
      this.addLog(`🏰 ${p.name} が陥落していた横倒し都市を再建しました！`);
      this._emitEvent('city', '🏰', '都市再建！', `${p.name} が陥落都市を都市へ再建（生産力2倍）`, 'gold');
    } else {
      this.addLog(`🏰 ${p.name} が開拓地を都市にアップグレードしました！`);
      this._emitEvent('city', '🏰', '都市建設！', `${p.name} が都市にアップグレード（生産力2倍）`, 'gold');
    }
    this._recordProbHistory(p.name, '🏰 都市建設', p.id);

    this.checkVictory();
  }

  // ---------------------------------------------------------------------------
  // 発展カード（購入＆使用）
  // ---------------------------------------------------------------------------
  buyDevCard(playerId) {
    this.assertTurn(playerId);
    if (this.phase !== 'main') throw new Error('メインフェーズでのみ購入できます');
    if (this.devDeck.length === 0) throw new Error('発展カードの山札が空です');

    const p = this.currentPlayer();
    this._recordReviewMoment(p, 'main', 'buy_dev_card', '🃏 発展カード購入', null);
    const beforeProbs = predictWinProbs(this, VALUE_WEIGHTS);
    this.payToBank(p, BUILD_COSTS.devCard);
    this._clearUndo(); // 山札を引いた後は取り消し不可
    const type = this.devDeck.pop();
    p.devCards.push({
      id: this.devCardSeq++,
      type,
      boughtTurn: this.turnNumber,
      played: false,
    });
    this._recordWpaDelta(beforeProbs, 'dev', (pl, d) =>
      `第${this.turnNumber}T 発展カード引き(${p.name})：${pl.name} 勝率 ${d > 0 ? '+' : ''}${d}%`
    );
    this._recordProbHistory(p.name, '🃏 発展カード購入', p.id);
    this.addLog(`🃏 ${p.name} が発展カードを1枚購入しました（残り山札: ${this.devDeck.length}枚）。`);
    this.checkVictory();
  }

  playDevCard(playerId, cardId, payload = {}) {
    this.assertTurn(playerId);
    if (this.phase !== 'pre_roll' && this.phase !== 'main') {
      throw new Error('今は発展カードを使えません');
    }
    if (this.devCardPlayedThisTurn) {
      throw new Error('発展カードは1ターンに1枚しか使えません');
    }

    const p = this.currentPlayer();
    const card = p.devCards.find((c) => c.id === cardId && !c.played);
    if (!card) throw new Error('その発展カードは使用できません');
    if (card.type === 'vp') throw new Error('勝利点カードは自動で勝利点に加算されます');
    if (card.boughtTurn === this.turnNumber) {
      throw new Error('購入した同じターンには使用できません（次のターンから使えます）');
    }

    const prevPhase = this.phase;

    if (card.type === 'knight') {
      card.played = true;
      this.devCardPlayedThisTurn = true;
      this._clearUndo(); // 騎士は盗賊移動＋ランダム強奪を伴うため取り消し不可
      p.knightsPlayed += 1;
      this.addLog(`⚔️ ${p.name} が【騎士】を使用！（累計 ${p.knightsPlayed} 枚）`);
      this._emitEvent('knight', '⚔️', '騎士発動！', `${p.name} が騎士を出撃（累計 ${p.knightsPlayed} 枚）`, 'red');
      this.updateLargestArmy();
      this._recordProbHistory(p.name, '⚔️ 騎士発動', p.id);
      this.postRobberPhase = prevPhase;
      this.phase = 'robber_move';
      this.checkVictory();
      return;
    }

    if (card.type === 'road_building') {
      const avail = Math.min(2, p.roadsLeft);
      if (avail <= 0 || this.getValidRoads(p.id).length === 0) {
        this._pushUndo(p.id, '街道建設カード');
        card.played = true;
        this.devCardPlayedThisTurn = true;
        this.addLog(`🛤️ ${p.name} が【街道建設】を使用しましたが、建設可能な場所がありません。`);
        return;
      }
      this._pushUndo(p.id, '街道建設カード');
      card.played = true;
      this.devCardPlayedThisTurn = true;
      this.freeRoadsToPlace = avail;
      this.postRobberPhase = prevPhase;
      this.phase = 'road_building';
      this.addLog(`🛤️ ${p.name} が【街道建設】を使用！無料で街道を ${avail} 本建設できます。`);
      this._emitEvent('road_building', '🛤️', '街道建設発動！', `${p.name} が無料で街道を ${avail} 本建設！`, 'blue');
      return;
    }

    if (card.type === 'year_of_plenty') {
      const { r1, r2 } = payload;
      if (!RESOURCES.includes(r1) || !RESOURCES.includes(r2)) {
        throw new Error('獲得する資源を2つ選んでください');
      }
      this._pushUndo(p.id, '収穫カード');
      card.played = true;
      this.devCardPlayedThisTurn = true;
      this.giveFromBank(p, r1, 1);
      this.giveFromBank(p, r2, 1);
      this.addLog(`🎁 ${p.name} が【収穫】を使用！${RESOURCE_META[r1].icon}${RESOURCE_META[r1].name}・${RESOURCE_META[r2].icon}${RESOURCE_META[r2].name}を獲得。`);
      this._emitEvent('year_of_plenty', '🎁', '収穫発動！', `${p.name} が ${RESOURCE_META[r1].icon}${RESOURCE_META[r1].name}・${RESOURCE_META[r2].icon}${RESOURCE_META[r2].name} を獲得！`, 'emerald');
      this._recordProbHistory(p.name, `🎁 収穫(${RESOURCE_META[r1].icon}${RESOURCE_META[r2].icon})`, p.id);
      return;
    }

    if (card.type === 'monopoly') {
      const { resource } = payload;
      if (!RESOURCES.includes(resource)) {
        throw new Error('独占する資源を1つ選んでください');
      }
      this._pushUndo(p.id, '独占カード');
      card.played = true;
      this.devCardPlayedThisTurn = true;
      let totalTaken = 0;
      const victimCounts = {};
      for (const op of this.players) {
        if (op.id === p.id) continue;
        const cnt = op.resources[resource];
        if (cnt > 0) {
          op.resources[resource] = 0;
          p.resources[resource] += cnt;
          op.luck.monopolyLostCards += cnt;
          p.luck.monopolyGainedCards += cnt;
          victimCounts[op.id] = cnt;
          totalTaken += cnt;
        }
      }
      this.addLog(`👑 ${p.name} が【独占】を発動！全員から${RESOURCE_META[resource].icon}${RESOURCE_META[resource].name}を計 ${totalTaken} 枚回収！`);
      this._emitEvent(
        'monopoly',
        '👑',
        '独占発動！！',
        `${p.name} が全員から ${RESOURCE_META[resource].icon}${RESOURCE_META[resource].name} を計 ${totalTaken} 枚回収！`,
        'purple',
        {
          actorName: p.name,
          resLabel: `${RESOURCE_META[resource].icon}${RESOURCE_META[resource].name}`,
          victimCounts,
        }
      );
      this._recordProbHistory(p.name, `👑 独占(${RESOURCE_META[resource].icon}×${totalTaken})`, p.id);
      return;
    }
  }

  // ---------------------------------------------------------------------------
  // 貿易（銀行/港・プレイヤー間交渉）
  // ---------------------------------------------------------------------------
  getTradeRatios(playerId) {
    const ratios = {};
    const keys = this._tradableKeys();
    keys.forEach((k) => { ratios[k] = 4; });
    for (const v of this.board.vertices) {
      if (v.owner !== playerId || !v.harbor) continue;
      if (v.harbor.type === 'any') {
        for (const k of keys) {
          ratios[k] = Math.min(ratios[k], 3);
        }
      } else {
        ratios[v.harbor.type] = Math.min(ratios[v.harbor.type], 2);
      }
    }
    // 騎士カタン：商業Lv3（交易商ギルド）で交易品は2:1、商船団指定カード・商人配置タイル資源も2:1
    if (this.isCk) {
      const p = this.getPlayer(playerId);
      if (p && (p.cityTracks?.trade || 0) >= 3) {
        for (const cm of COMMODITIES) ratios[cm] = Math.min(ratios[cm], 2);
      }
      if (this.currentPlayer()?.id === playerId) {
        const fleetList = Array.isArray(this.ck.merchantFleetCards) ? this.ck.merchantFleetCards : [];
        if (this.ck.merchantFleetCard && !fleetList.includes(this.ck.merchantFleetCard)) {
          fleetList.push(this.ck.merchantFleetCard);
        }
        for (const fc of fleetList) {
          if (ratios[fc] !== undefined) ratios[fc] = Math.min(ratios[fc], 2);
        }
      }
      if (this.ck.merchantOwnerId === playerId && this.ck.merchantHexId !== null && this.ck.merchantHexId !== undefined) {
        const mHex = this.board.hexes[this.ck.merchantHexId];
        if (mHex && ratios[mHex.terrain] !== undefined) {
          ratios[mHex.terrain] = Math.min(ratios[mHex.terrain], 2);
        }
      }
    }
    return ratios;
  }

  bankTrade(playerId, giveResource, wantResource) {
    this.assertTurn(playerId);
    if (this.phase !== 'main') throw new Error('メインフェーズでのみ貿易できます');
    const keys = this._tradableKeys();
    if (!keys.includes(giveResource) || !keys.includes(wantResource)) {
      throw new Error('カードの指定が無効です');
    }
    if (giveResource === wantResource) throw new Error('異なるカードを選んでください');

    const p = this.currentPlayer();
    const ratio = this.getTradeRatios(p.id)[giveResource];
    const gMeta = this._cardMeta(giveResource);
    const wMeta = this._cardMeta(wantResource);
    if (this._getCardCount(p, giveResource) < ratio) {
      throw new Error(`${gMeta.name}が ${ratio} 枚必要です`);
    }
    if ((this.bank[wantResource] || 0) < 1) {
      throw new Error(`銀行に${wMeta.name}が残っていません`);
    }

    this._recordReviewMoment(p, 'main', `bank_trade:${giveResource}:${wantResource}`, `⚓ 貿易(${ratio}:1) ${gMeta.icon}→${wMeta.icon}`, null);
    this._pushUndo(p.id, `銀行/港貿易(${ratio}:1)`);
    this._addCard(p, giveResource, -ratio);
    this.bank[giveResource] = (this.bank[giveResource] || 0) + ratio;
    this.bank[wantResource] -= 1;
    this._addCard(p, wantResource, 1);
    this.addLog(`⚓ ${p.name} が銀行/港貿易（${ratio}:1）：${gMeta.icon}×${ratio} ➔ ${wMeta.icon}×1`);
    this._recordProbHistory(p.name, `⚓ 銀行貿易(${gMeta.icon}→${wMeta.icon})`, p.id);
  }

  proposeTrade(playerId, give, want, targetId = null) {
    if (this.phase === 'finished') throw new Error('ゲームはすでに終了しています');
    if (this.phase !== 'main') throw new Error('メインフェーズでのみ交渉できます');
    if (this.activeTrade) throw new Error('現在進行中の交渉が終わるまで待ってください');
    const p = this.getPlayer(playerId);
    if (!p) throw new Error('プレイヤーが見つかりません');
    const cur = this.currentPlayer();
    const isMyTurn = cur.id === playerId;
    if (isMyTurn) this._clearUndo(); // 自分の番に交渉を始めたら直前までの操作は取り消し不可

    // 相手のターンの場合は、現在の手番プレイヤー宛にのみ交渉を提案できる（公式ルール）
    if (!isMyTurn) {
      targetId = cur.id;
    }

    const keys = this._tradableKeys();
    const cleanGive = {};
    const cleanWant = {};
    let sumGive = 0;
    let sumWant = 0;
    for (const k of keys) {
      cleanGive[k] = Math.max(0, Math.floor(give[k] || 0));
      cleanWant[k] = Math.max(0, Math.floor(want[k] || 0));
      if (cleanGive[k] > this._getCardCount(p, k)) throw new Error('手札にないカードは提示できません');
      sumGive += cleanGive[k];
      sumWant += cleanWant[k];
    }
    if (sumGive === 0 || sumWant === 0) {
      throw new Error('あげるカードとほしいカードをそれぞれ1枚以上指定してください');
    }

    let targetName = null;
    const responses = {};
    if (targetId) {
      const target = this.getPlayer(targetId);
      if (!target || target.id === p.id) throw new Error('指定した相手が無効です');
      targetName = target.name;
      responses[target.id] = 'pending';
    } else {
      for (const op of this.players) {
        if (op.id !== p.id) responses[op.id] = 'pending';
      }
    }

    this.activeTrade = {
      id: this.tradeSeq++,
      fromId: p.id,
      fromName: p.name,
      targetId: targetId || null,
      targetName,
      give: cleanGive,
      want: cleanWant,
      responses,
    };

    const gStr = keys.filter((k) => cleanGive[k] > 0).map((k) => `${this._cardMeta(k).icon}×${cleanGive[k]}`).join(' ');
    const wStr = keys.filter((k) => cleanWant[k] > 0).map((k) => `${this._cardMeta(k).icon}×${cleanWant[k]}`).join(' ');
    const toLabel = targetName ? `（${targetName} 宛）` : '（全員宛）';
    this.addLog(`🤝 ${p.name} が交換を提案${toLabel}：【出す】${gStr} ⇄ 【希望】${wStr}`);
  }

  respondTrade(playerId, accept) {
    if (!this.activeTrade) throw new Error('現在進行中の交渉はありません');
    if (playerId === this.activeTrade.fromId) throw new Error('提案者本人は応答できません');
    if (this.activeTrade.targetId && this.activeTrade.targetId !== playerId) {
      throw new Error('この提案は別のプレイヤー宛です');
    }
    const p = this.getPlayer(playerId);
    if (!p) throw new Error('プレイヤーが見つかりません');

    if (accept) {
      if (!this._hasAllCards(p, this.activeTrade.want)) {
        throw new Error('相手の希望するカードが足りません');
      }
      this.activeTrade.responses[playerId] = 'accepted';
    } else {
      this.activeTrade.responses[playerId] = 'declined';
      // 1人宛の提案（相手ターン中の逆提案など）が辞退されたら即クリア
      if (this.activeTrade.targetId === playerId) {
        this.addLog(`❌ ${p.name} が ${this.activeTrade.fromName} からの交渉を辞退しました。`);
        this.activeTrade = null;
      }
    }
  }

  confirmTrade(playerId, targetId) {
    if (this.phase !== 'main') throw new Error('メインフェーズでのみ交換を確定できます');
    if (!this.activeTrade || this.activeTrade.fromId !== playerId) {
      throw new Error('確定できる交渉がありません');
    }
    if (this.activeTrade.responses[targetId] !== 'accepted') {
      throw new Error('そのプレイヤーはまだ承諾していません');
    }
    const proposer = this.getPlayer(playerId);
    const partner = this.getPlayer(targetId);
    if (!proposer || !partner) throw new Error('プレイヤーが見つかりません');
    if (!this._hasAllCards(proposer, this.activeTrade.give) || !this._hasAllCards(partner, this.activeTrade.want)) {
      throw new Error('カードが不足しているため交換できません');
    }

    for (const k of this._tradableKeys()) {
      const gAmt = this.activeTrade.give[k] || 0;
      const wAmt = this.activeTrade.want[k] || 0;
      if (gAmt > 0) { this._addCard(proposer, k, -gAmt); this._addCard(partner, k, gAmt); }
      if (wAmt > 0) { this._addCard(partner, k, -wAmt); this._addCard(proposer, k, wAmt); }
    }
    this.addLog(`✅ 交換成立！ ${proposer.name} ⇄ ${partner.name}`);
    this._recordProbHistory(proposer.name, `🤝 ${partner.name}と交換成立`, proposer.id);
    this.activeTrade = null;
  }

  cancelTrade(playerId) {
    if (!this.activeTrade || this.activeTrade.fromId !== playerId) return;
    this.activeTrade = null;
  }

  // ---------------------------------------------------------------------------
  // ターン終了
  // ---------------------------------------------------------------------------
  endTurn(playerId) {
    this.assertTurn(playerId);
    if (this.phase !== 'main') throw new Error('サイコロを振ってメインフェーズを完了してからターンを終了してください');
    // 公式ルール：自分のターン中に進歩カードを5枚以上持っている場合、ターン終了前に4枚以下へ選んで捨てる
    if (this.isCk && this.currentPlayer().progressCards.length > 4) {
      this.ck.pendingProgressDiscard = [playerId];
      this.ck.postProgressDiscardPhase = 'end_turn';
      this.phase = 'ck_discard_progress';
      this.addLog(`🃏 ${this.currentPlayer().name} は進歩カードが上限(4枚)を超えているため、山札の底へ戻すカードを選んでください。`);
      return;
    }
    this._recordReviewMoment(this.currentPlayer(), 'main', 'end_turn', '⏭️ 温存してターン終了', null);
    this.activeTrade = null;
    this._clearUndo();
    if (this.isCk) {
      this.ck.merchantFleetCard = null;
      this.ck.merchantFleetCards = [];
      this.ck.bishopActive = false;
      this.ck.freeKnightLevel = 0;
      this.ck.freeKnightActive = false;
      this.ck.deserterTargetId = null;
      this.ck.pendingAqueduct = [];
    }
    if (this.isSeafarers && this.sf) {
      this.sf.shipMovedThisTurn = false;
      this.sf.pendingGold = {};
      this.sf.postGoldPhase = null;
    }
    this.pendingDiscards = {};
    this.postDiscardPhase = null;
    this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;
    if (this.currentPlayerIndex === 0) this.turnNumber += 1;
    this.phase = 'pre_roll';
    this.devCardPlayedThisTurn = false;
    this.addLog(`➡️ ${this.currentPlayer().name} のターンです。`);
    // 公式ルール：他人のターン中に規定勝利点へ到達していた場合、自分のターン開始時に即勝利！
    this.checkVictory();
  }

  // ---------------------------------------------------------------------------
  // 最長交易路（厳密DFS）＆ 最大騎士力 ＆ 勝利判定
  // ---------------------------------------------------------------------------
  computeLongestRoad(playerId) {
    const ownedEdges = this.board.edges.filter((e) => e.owner === playerId);
    if (ownedEdges.length === 0) return 0;

    // 頂点ごとの隣接エッジ（自分が所有する街道のみ）
    const adj = new Map();
    for (const e of ownedEdges) {
      if (!adj.has(e.v1)) adj.set(e.v1, []);
      if (!adj.has(e.v2)) adj.set(e.v2, []);
      adj.get(e.v1).push(e);
      adj.get(e.v2).push(e);
    }

    let best = 0;
    const used = new Set();

    const dfs = (vid, length, prevEdgeType) => {
      if (length > best) best = length;
      const list = adj.get(vid) || [];
      const curVObj = this.board.vertices[vid];
      for (const e of list) {
        if (used.has(e.id)) continue;
        const curType = e.type === 'ship' ? 'ship' : 'road';
        // 公式ルール：街道と船は自分の開拓地/都市を介したときのみ接続
        if (prevEdgeType && prevEdgeType !== curType && curVObj.owner !== playerId) continue;
        const nextV = e.v1 === vid ? e.v2 : e.v1;
        used.add(e.id);
        const nextVObj = this.board.vertices[nextV];
        const blockedByEnemy =
          (nextVObj.owner !== null && nextVObj.owner !== playerId) ||
          (nextVObj.knight && nextVObj.knight.owner !== playerId);
        if (blockedByEnemy) {
          // 相手の開拓地・都市・騎士で街道が分断される（この辺まではカウント可、先へは進めない）
          if (length + 1 > best) best = length + 1;
        } else {
          dfs(nextV, length + 1, curType);
        }
        used.delete(e.id);
      }
    };

    for (const vid of adj.keys()) {
      // 相手の建物がある頂点からも「端点として」スタートできる
      dfs(vid, 0, null);
    }
    return best;
  }

  updateLongestRoad(silent = false) {
    for (const p of this.players) {
      p.longestRoadLength = this.computeLongestRoad(p.id);
    }

    // 現在の保持者が5未満になった、または誰かに上回られた場合の公式ルール処理
    let maxLen = 0;
    for (const p of this.players) {
      if (p.longestRoadLength > maxLen) maxLen = p.longestRoadLength;
    }

    if (maxLen < 5) {
      this.longestRoadHolder = null;
      this.longestRoadBest = 4;
      return;
    }

    const currentHolderObj = this.longestRoadHolder ? this.getPlayer(this.longestRoadHolder) : null;
    if (currentHolderObj && currentHolderObj.longestRoadLength >= 5 && currentHolderObj.longestRoadLength >= maxLen) {
      this.longestRoadBest = currentHolderObj.longestRoadLength;
      return;
    }

    const topPlayers = this.players.filter((p) => p.longestRoadLength === maxLen);
    if (topPlayers.length === 1) {
      const winner = topPlayers[0];
      if (this.longestRoadHolder !== winner.id) {
        this.longestRoadHolder = winner.id;
        if (!silent) {
          this.addLog(`🛣️ ${winner.name} が【最長交易路】を獲得！（${maxLen}本 / +2 VP）`);
          this._emitEvent('longest_road', '🛣️', '最長交易路 獲得！', `${winner.name}（${maxLen}本 / +2 勝利点）`, 'gold');
        }
      }
      this.longestRoadBest = maxLen;
    } else {
      // 分断による同率1位の場合は保持者なし
      this.longestRoadHolder = null;
      this.longestRoadBest = 4;
    }
  }

  updateLargestArmy(silent = false) {
    const p = this.currentPlayer();
    if (p.knightsPlayed >= 3 && p.knightsPlayed > this.largestArmyBest) {
      if (this.largestArmyHolder !== p.id) {
        this.largestArmyHolder = p.id;
        if (!silent) {
          this.addLog(`⚔️ ${p.name} が【最大騎士力】を獲得！（騎士 ${p.knightsPlayed} 枚 / +2 VP）`);
          this._emitEvent('largest_army', '🏆⚔️', '最大騎士力 獲得！', `${p.name}（騎士 ${p.knightsPlayed} 枚 / +2 勝利点）`, 'gold');
        }
      }
      this.largestArmyBest = p.knightsPlayed;
    }
  }

  getVPBreakdown(playerId, includeHiddenVP = false) {
    let settlements = 0;
    let cities = 0;
    for (const v of this.board.vertices) {
      if (v.owner === playerId) {
        if (v.building === 'city') cities += 1;
        else if (v.building === 'settlement') settlements += 1;
      }
    }
    const longestRoad = this.longestRoadHolder === playerId ? 2 : 0;
    const largestArmy = this.isCk ? 0 : (this.largestArmyHolder === playerId ? 2 : 0);
    const p = this.getPlayer(playerId);
    const vpCards = includeHiddenVP && p ? p.devCards.filter((c) => c.type === 'vp').length : 0;
    let metropolisVP = 0;
    if (this.isCk) {
      for (const tk of ['trade', 'science', 'politics']) {
        if (this.ck.metropolis[tk]?.ownerId === playerId) metropolisVP += 2;
      }
    }
    const defenderVP = this.isCk && p ? (p.defenderVP || 0) : 0;
    const progressVP = this.isCk && p ? (p.progressVP || 0) : 0;
    const merchantVP = this.isCk && this.ck.merchantOwnerId === playerId ? 1 : 0;
    const islandBonusVP = this.isSeafarers && p ? (p.islandBonusVP || 0) : 0;
    return {
      settlements,      // 個数（×1点）
      cities,           // 個数（×2点）
      longestRoad,      // 0 or 2
      largestArmy,      // 0 or 2
      vpCards,          // 0+
      metropolisVP,     // 0, 2, 4, 6
      defenderVP,       // 0+
      progressVP,       // 0+
      merchantVP,       // 0 or 1（商人駒所有）
      islandBonusVP,    // 0, 2, 4, 6（新島初開拓ボーナス）
      total: settlements + cities * 2 + longestRoad + largestArmy + vpCards + metropolisVP + defenderVP + progressVP + merchantVP + islandBonusVP,
    };
  }

  calcVP(playerId, includeHiddenVP = false) {
    return this.getVPBreakdown(playerId, includeHiddenVP).total;
  }

  checkVictory() {
    const p = this.currentPlayer();
    const totalVP = this.calcVP(p.id, true);
    if (totalVP >= this.winningVP) {
      this.phase = 'finished';
      this.winnerId = p.id;
      this.activeTrade = null;
      this._clearUndo();
      this.addLog(`🏆🎉 ${p.name} が勝利点 ${totalVP} 点（目標${this.winningVP}点）に到達し、カタン島を制覇しました！！`);
      this._recordProbHistory(p.name, '🏆 優勝！');
    }
  }

  // ===========================================================================
  // ⚔️ 騎士カタン（都市と騎士 / Cities & Knights）専用ロジック
  // ===========================================================================
  _getActiveKnightStrength(playerId) {
    let sum = 0;
    for (const v of this.board.vertices) {
      if (v.knight && v.knight.owner === playerId && v.knight.active) {
        sum += v.knight.level;
      }
    }
    return sum;
  }

  _drawProgressCard(player, track) {
    const deck = this.ck.progressDecks[track];
    if (!deck || deck.length === 0) return null;
    const type = deck.pop();
    const meta = CK_PROGRESS_META[type];
    if (!meta) return null;

    if (meta.isVP) {
      player.progressVP += 1;
      this.addLog(`🏆 ${player.name} が【${meta.icon}${meta.name}】を獲得（即時 +1 VP！）`);
      this._emitEvent('progress_vp', meta.icon, `${meta.name} 獲得！`, `${player.name} が勝利点 +1 VP を獲得！`, 'gold');
      if (this.currentPlayer()?.id === player.id) this.checkVictory();
      return { type, meta };
    }
    const card = { id: this.devCardSeq++, type, track, meta };
    player.progressCards.push(card);
    this.addLog(`${CK_TRACKS[track].icon} ${player.name} が${CK_TRACKS[track].name}の進歩カードを獲得！`);
    // 公式ルール：手札上限は4枚。他人のターンに5枚目を引いたら即座に1枚選んで山札の底へ戻す
    if (player.progressCards.length > 4 && this.currentPlayer()?.id !== player.id) {
      if (!Array.isArray(this.ck.pendingProgressDiscard)) this.ck.pendingProgressDiscard = [];
      if (!this.ck.pendingProgressDiscard.includes(player.id)) {
        this.ck.pendingProgressDiscard.push(player.id);
      }
      this.addLog(`🃏 ${player.name} は進歩カードが5枚になったため、1枚選んで山札の底へ戻します。`);
    }
    return card;
  }

  _setPhaseOrProgressDiscard(nextPhase) {
    if (this.isCk && Array.isArray(this.ck.pendingBarbarianCity) && this.ck.pendingBarbarianCity.length > 0) {
      this.ck.postBarbarianCityPhase = nextPhase;
      this.phase = 'ck_barbarian_city';
    } else if (this.isCk && Array.isArray(this.ck.pendingProgressDiscard) && this.ck.pendingProgressDiscard.length > 0) {
      this.ck.postProgressDiscardPhase = nextPhase;
      this.phase = 'ck_discard_progress';
    } else {
      this.phase = nextPhase;
    }
  }

  chooseBarbarianCity(playerId, vertexId) {
    if (!this.isCk || this.phase !== 'ck_barbarian_city') {
      throw new Error('今は蛮族に破壊される都市を選ぶフェーズではありません');
    }
    if (!Array.isArray(this.ck.pendingBarbarianCity) || !this.ck.pendingBarbarianCity.includes(playerId)) {
      throw new Error('あなたは都市を選ぶ必要がありません');
    }
    const p = this.getPlayer(playerId);
    const v = this.board.vertices[Number(vertexId)];
    if (!p || !v || v.owner !== playerId || v.building !== 'city' || v.metropolis) {
      throw new Error('格下げできる自分の都市（メトロポリス以外）を選んでください');
    }
    const isPillaged = this._downgradeCityByBarbarian(p, v);
    this.addLog(isPillaged
      ? `🔥 ${p.name} の都市が陥落！（開拓地コマ残り0のため横倒し都市＝開拓地扱い・都市コマは戻りません）`
      : `🔥 ${p.name} の都市が開拓地へ格下げされました。`);
    this.ck.pendingBarbarianCity = this.ck.pendingBarbarianCity.filter((id) => id !== playerId);
    if (this.ck.pendingBarbarianCity.length === 0) {
      const nextP = this.ck.postBarbarianCityPhase || 'main';
      this.ck.postBarbarianCityPhase = null;
      this._setPhaseOrProgressDiscard(nextP);
    }
  }

  discardProgressCard(playerId, cardId) {
    if (!this.isCk || this.phase !== 'ck_discard_progress') {
      throw new Error('今は進歩カードの破棄フェーズではありません');
    }
    if (!Array.isArray(this.ck.pendingProgressDiscard) || !this.ck.pendingProgressDiscard.includes(playerId)) {
      throw new Error('あなたは進歩カードを捨てる必要がありません');
    }
    const p = this.getPlayer(playerId);
    if (!p) throw new Error('プレイヤーが見つかりません');
    const idx = p.progressCards.findIndex((c) => c.id === Number(cardId));
    if (idx < 0) throw new Error('その進歩カードを持っていません');
    const removed = this._consumeProgressCard(p, idx);
    this.addLog(`🃏 ${p.name} が上限超過のため進歩カード1枚を山札の底へ戻しました。`);
    if (p.progressCards.length <= 4) {
      this.ck.pendingProgressDiscard = this.ck.pendingProgressDiscard.filter((id) => id !== playerId);
    }
    if (this.ck.pendingProgressDiscard.length === 0) {
      const nextP = this.ck.postProgressDiscardPhase || 'main';
      this.ck.postProgressDiscardPhase = null;
      if (nextP === 'end_turn') {
        this.phase = 'main';
        this.endTurn(this.currentPlayer().id);
      } else {
        this.phase = nextP;
      }
    }
    return removed;
  }

  _consumeProgressCard(player, idx) {
    const [card] = player.progressCards.splice(idx, 1);
    if (card && !card.meta?.isVP && this.ck.progressDecks[card.track]) {
      // 公式ルール：使用済み進歩カードは山札の底へ戻す
      this.ck.progressDecks[card.track].unshift(card.type);
    }
    return card;
  }

  _resolveBarbarianAttack() {
    this.ck.barbarianPos = 0;
    this.ck.barbarianFirstAttackDone = true;

    let totalCities = 0;
    for (const v of this.board.vertices) {
      if (v.owner && v.building === 'city') totalCities += 1;
    }
    let totalKnights = 0;
    const strByPid = {};
    for (const pl of this.players) {
      const s = this._getActiveKnightStrength(pl.id);
      strByPid[pl.id] = s;
      totalKnights += s;
    }

    if (totalKnights >= totalCities) {
      // 防衛成功！
      const maxStr = Math.max(...Object.values(strByPid));
      const topDefenders = this.players.filter((pl) => strByPid[pl.id] === maxStr && maxStr > 0);
      if (topDefenders.length === 1) {
        const hero = topDefenders[0];
        hero.defenderVP += 1;
        this.addLog(`🛡️ 蛮族撃退！（騎士力 ${totalKnights} ≧ 都市 ${totalCities}）${hero.name} が【カタンの守護者】(+1 VP)を獲得！`);
        this._emitEvent('barbarian_win', '🛡️', '蛮族撃退！！', `騎士力 ${totalKnights} vs 蛮族 ${totalCities}｜${hero.name} が守護者(+1VP)！`, 'emerald');
      } else {
        for (const pl of topDefenders) {
          this._drawProgressCard(pl, ['trade', 'science', 'politics'][Math.floor(Math.random() * 3)]);
        }
        this.addLog(`🛡️ 蛮族撃退！（騎士力 ${totalKnights} ≧ 都市 ${totalCities}）同率最多の防衛者に進歩カード授与！`);
        this._emitEvent('barbarian_win', '🛡️', '蛮族撃退！', `騎士力 ${totalKnights} vs 蛮族 ${totalCities}｜防衛成功！`, 'emerald');
      }
    } else {
      // 防衛失敗：メトロポリス以外の都市を持つプレイヤーのうち、最小騎士戦力の全員が都市1つを格下げ！
      const vulnerable = this.players.filter((pl) =>
        this.board.vertices.some((v) => v.owner === pl.id && v.building === 'city' && !v.metropolis)
      );
      if (vulnerable.length > 0) {
        const minStr = Math.min(...vulnerable.map((pl) => strByPid[pl.id]));
        const victims = vulnerable.filter((pl) => strByPid[pl.id] === minStr);
        const autoNames = [];
        const chooseNames = [];
        for (const vic of victims) {
          const cities = this.board.vertices.filter((v) => v.owner === vic.id && v.building === 'city' && !v.metropolis);
          if (cities.length === 0) continue;
          if (!vic.isBot && cities.length >= 2) {
            if (!Array.isArray(this.ck.pendingBarbarianCity)) this.ck.pendingBarbarianCity = [];
            if (!this.ck.pendingBarbarianCity.includes(vic.id)) this.ck.pendingBarbarianCity.push(vic.id);
            chooseNames.push(vic.name);
          } else {
            cities.sort((a, b) => {
              const pa = a.hexIds.reduce((s, hid) => s + (DICE_PIPS[this.board.hexes[hid]?.number] || 0), 0);
              const pb = b.hexIds.reduce((s, hid) => s + (DICE_PIPS[this.board.hexes[hid]?.number] || 0), 0);
              return pa - pb;
            });
            const cityV = cities[0];
            const isPillaged = this._downgradeCityByBarbarian(vic, cityV);
            if (isPillaged) {
              this.addLog(`🔥 ${vic.name} は開拓地コマ残り0のため、陥落都市が横倒し（開拓地扱い・都市コマ戻らず）になりました。`);
            }
            autoNames.push(vic.name);
          }
        }
        const allNames = [...autoNames, ...chooseNames];
        this.addLog(`🔥 蛮族襲来・防衛失敗！（騎士力 ${totalKnights} < 都市 ${totalCities}）${allNames.join('・')} の都市が破壊！${chooseNames.length > 0 ? `（${chooseNames.join('・')} は破壊する都市を選択してください）` : ''}`);
        this._emitEvent('barbarian_lose', '🔥⛵', '蛮族襲来・都市破壊！', `騎士力 ${totalKnights} < 蛮族 ${totalCities}｜${allNames.join('・')} の都市が陥落…`, 'red');
      }
    }

    // 襲来後、全騎士は非活性に戻る
    for (const v of this.board.vertices) {
      if (v.knight) v.knight.active = false;
    }
    this.checkVictory();
  }

  getValidKnightSpots(playerId) {
    if (!this.isCk) return [];
    const p = this.getPlayer(playerId);
    if (!p || (p.knightsLeft[1] || 0) <= 0 || !hasResources(p.resources, CK_COSTS.knight)) return [];
    const spots = [];
    for (const v of this.board.vertices) {
      if (v.owner !== null || v.knight !== null) continue;
      const touchesOwnRoad = v.edgeIds.some((eid) => this.board.edges[eid].owner === playerId);
      if (touchesOwnRoad) spots.push(v.id);
    }
    return spots;
  }

  getValidActivateKnights(playerId) {
    if (!this.isCk) return [];
    const p = this.getPlayer(playerId);
    if (!p || !hasResources(p.resources, CK_COSTS.activate)) return [];
    return this.board.vertices
      .filter((v) => v.knight && v.knight.owner === playerId && !v.knight.active)
      .map((v) => v.id);
  }

  getValidPromoteKnights(playerId) {
    if (!this.isCk) return [];
    const p = this.getPlayer(playerId);
    if (!p || !hasResources(p.resources, CK_COSTS.promote)) return [];
    return this.board.vertices
      .filter((v) => {
        if (!v.knight || v.knight.owner !== playerId) return false;
        if (v.knight.level >= 3) return false;
        if (v.knight.level === 2 && (p.cityTracks.politics || 0) < 3) return false; // 強騎士は政治Lv3必須
        const nextLv = v.knight.level + 1;
        return (p.knightsLeft[nextLv] || 0) > 0 && v.knight.promotedTurn !== this.turnNumber;
      })
      .map((v) => v.id);
  }

  getValidChaseRobberKnights(playerId) {
    if (!this.isCk || !this.ck.barbarianFirstAttackDone) return [];
    const targetVids = new Set();
    const robberHex = this.board.hexes[this.board.robberHexId];
    if (robberHex) robberHex.vertexIds.forEach((vid) => targetVids.add(vid));
    // 騎士×航海者公式ルール：海賊に隣接する活性騎士も海賊を追い払える！
    if (this.isSeafarers && this.board.pirateHexId !== null && this.board.pirateHexId !== undefined) {
      const pirateHex = this.board.hexes[this.board.pirateHexId];
      if (pirateHex) pirateHex.vertexIds.forEach((vid) => targetVids.add(vid));
    }
    return [...targetVids].filter((vid) => {
      const k = this.board.vertices[vid].knight;
      return k && k.owner === playerId && k.active && k.placedTurn < this.turnNumber && (k.activatedTurn ?? -1) < this.turnNumber;
    });
  }

  getValidCityWalls(playerId, ignoreCost = false) {
    if (!this.isCk) return [];
    const p = this.getPlayer(playerId);
    if (!p || p.cityWalls >= 3 || (!ignoreCost && !hasResources(p.resources, CK_COSTS.cityWall))) return [];
    return this.board.vertices
      .filter((v) => v.owner === playerId && v.building === 'city' && !v.cityWall)
      .map((v) => v.id);
  }

  buildKnight(playerId, vertexId) {
    this.assertTurn(playerId);
    if (!this.isCk || this.phase !== 'main') throw new Error('騎士カタンのメインフェーズのみ騎士を雇用できます');
    if (!this.getValidKnightSpots(playerId).includes(vertexId)) throw new Error('そこには騎士を配置できません');
    const p = this.currentPlayer();
    this._pushUndo(p.id, '騎士雇用(Lv1)');
    this.payToBank(p, CK_COSTS.knight);
    p.knightsLeft[1] -= 1;
    this.board.vertices[vertexId].knight = {
      owner: playerId,
      level: 1,
      active: false,
      placedTurn: this.turnNumber,
      activatedTurn: -1,
      promotedTurn: -1,
    };
    this.updateLongestRoad();
    this.addLog(`🛡️ ${p.name} が弱騎士(Lv1)を配置しました！`);
    this._recordProbHistory(p.name, '🛡️ 騎士雇用(Lv1)', p.id);
  }

  activateKnight(playerId, vertexId) {
    this.assertTurn(playerId);
    if (!this.isCk || this.phase !== 'main') throw new Error('今は騎士を活性化できません');
    const v = this.board.vertices[vertexId];
    if (!v?.knight || v.knight.owner !== playerId || v.knight.active) throw new Error('活性化できる自分の騎士を選んでください');
    const p = this.currentPlayer();
    this._pushUndo(p.id, `騎士活性化(Lv${v.knight.level})`);
    this.payToBank(p, CK_COSTS.activate);
    v.knight.active = true;
    v.knight.activatedTurn = this.turnNumber;
    this.addLog(`⚔️ ${p.name} が騎士(Lv${v.knight.level})を活性化！`);
    this._recordProbHistory(p.name, `⚔️ 騎士活性化(Lv${v.knight.level})`, p.id);
  }

  promoteKnight(playerId, vertexId) {
    this.assertTurn(playerId);
    if (!this.isCk || this.phase !== 'main') throw new Error('今は騎士を昇格できません');
    if (!this.getValidPromoteKnights(playerId).includes(vertexId)) throw new Error('昇格条件を満たしていません（強騎士には政治Lv3が必要）');
    const p = this.currentPlayer();
    const k = this.board.vertices[vertexId].knight;
    this._pushUndo(p.id, `騎士昇格(Lv${k.level + 1})`);
    this.payToBank(p, CK_COSTS.promote);
    p.knightsLeft[k.level] += 1;
    k.level += 1;
    p.knightsLeft[k.level] -= 1;
    k.promotedTurn = this.turnNumber;
    this.addLog(`⬆️ ${p.name} が騎士を Lv${k.level} へ昇格しました！`);
    this._recordProbHistory(p.name, `⬆️ 騎士昇格(Lv${k.level})`, p.id);
  }

  // 活性騎士が自分の街道を辿って移動できる頂点一覧（空き頂点 or 相手のより弱い騎士）
  getValidKnightMoveTargets(playerId, fromVertexId) {
    if (!this.isCk) return [];
    const srcV = this.board.vertices[fromVertexId];
    if (!srcV?.knight || srcV.knight.owner !== playerId || !srcV.knight.active) return [];
    // 公式ルール：配置したターン・活性化した同じターンには移動できない
    if (srcV.knight.placedTurn >= this.turnNumber || (srcV.knight.activatedTurn ?? -1) >= this.turnNumber) return [];
    const myLv = srcV.knight.level;

    const visited = new Set([fromVertexId]);
    const queue = [fromVertexId];
    const targets = [];

    while (queue.length > 0) {
      const curId = queue.shift();
      const curV = this.board.vertices[curId];
      for (const eid of curV.edgeIds) {
        const e = this.board.edges[eid];
        if (e.owner !== playerId) continue;
        const nextId = e.v1 === curId ? e.v2 : e.v1;
        if (visited.has(nextId)) continue;
        visited.add(nextId);
        const nv = this.board.vertices[nextId];
        if (nv.owner !== null) {
          // 自分の建物なら通過可（配置不可）、相手の建物なら通過不可
          if (nv.owner === playerId) queue.push(nextId);
        } else if (nv.knight !== null) {
          if (nv.knight.owner === playerId) {
            queue.push(nextId);
          } else if (nv.knight.level < myLv) {
            // 相手のより弱い騎士なら追い出して移動可能！
            targets.push(nextId);
          }
        } else {
          targets.push(nextId);
          queue.push(nextId);
        }
      }
    }
    return targets;
  }

  getValidMoveKnights(playerId) {
    if (!this.isCk) return [];
    return this.board.vertices
      .filter((v) => v.knight && v.knight.owner === playerId && v.knight.active && this.getValidKnightMoveTargets(playerId, v.id).length > 0)
      .map((v) => v.id);
  }

  moveKnight(playerId, fromVertexId, toVertexId) {
    this.assertTurn(playerId);
    if (!this.isCk || this.phase !== 'main') throw new Error('今は騎士を移動できません');
    const targets = this.getValidKnightMoveTargets(playerId, fromVertexId);
    if (!targets.includes(toVertexId)) throw new Error('その場所には騎士を移動できません');
    const p = this.currentPlayer();
    const srcV = this.board.vertices[fromVertexId];
    const dstV = this.board.vertices[toVertexId];
    const movingK = srcV.knight;

    this._pushUndo(p.id, `騎士移動(Lv${movingK.level})`);
    let displacedMsg = '';
    if (dstV.knight && dstV.knight.owner !== playerId) {
      // 相手の弱い騎士を追い出す！
      const enemyK = dstV.knight;
      const enemyP = this.getPlayer(enemyK.owner);
      // 相手の街道沿いに逃げ先があれば自動退避、なければ盤面から除去
      const escapeVisited = new Set([toVertexId]);
      const eq = [toVertexId];
      let escapeSpot = null;
      while (eq.length > 0 && escapeSpot === null) {
        const cid = eq.shift();
        for (const eid of this.board.vertices[cid].edgeIds) {
          const e = this.board.edges[eid];
          if (e.owner !== enemyK.owner) continue;
          const nid = e.v1 === cid ? e.v2 : e.v1;
          if (escapeVisited.has(nid)) continue;
          escapeVisited.add(nid);
          const nv = this.board.vertices[nid];
          if (nv.owner === null && nv.knight === null) {
            escapeSpot = nid;
            break;
          } else if (nv.owner === enemyK.owner || (nv.knight && nv.knight.owner === enemyK.owner)) {
            eq.push(nid);
          }
        }
      }
      if (escapeSpot !== null) {
        this.board.vertices[escapeSpot].knight = enemyK;
        displacedMsg = `（${enemyP?.name || ''}のLv${enemyK.level}騎士を退避させた！）`;
      } else {
        if (enemyP) enemyP.knightsLeft[enemyK.level] = (enemyP.knightsLeft[enemyK.level] || 0) + 1;
        displacedMsg = `（${enemyP?.name || ''}のLv${enemyK.level}騎士を撃破！）`;
      }
    }

    srcV.knight = null;
    movingK.active = false;
    dstV.knight = movingK;
    this.updateLongestRoad();
    this.addLog(`🏃 ${p.name} が活性騎士(Lv${movingK.level})を移動しました！${displacedMsg}`);
    this._recordProbHistory(p.name, `🏃 騎士移動(Lv${movingK.level})`, p.id);
  }

  chooseAqueductResource(playerId, resource) {
    if (!this.isCk || this.phase !== 'ck_aqueduct') throw new Error('今は水道橋の選択フェーズではありません');
    if (!this.ck.pendingAqueduct.includes(playerId)) throw new Error('あなたは水道橋の対象ではありません');
    if (!RESOURCES.includes(resource)) throw new Error('無効な資源です');
    const p = this.getPlayer(playerId);
    const got = this.giveFromBank(p, resource, 1);
    this.ck.pendingAqueduct = this.ck.pendingAqueduct.filter((id) => id !== playerId);
    this.addLog(`💧 ${p.name} が水道橋（科学Lv3）で ${RESOURCE_META[resource].icon}${RESOURCE_META[resource].name} を${got}枚獲得！`);
    if (this.ck.pendingAqueduct.length === 0) {
      this.phase = 'main';
    }
  }

  knightChaseRobber(playerId, vertexId) {
    this.assertTurn(playerId);
    if (!this.isCk || this.phase !== 'main') throw new Error('今は盗賊を追放できません');
    if (!this.getValidChaseRobberKnights(playerId).includes(vertexId)) throw new Error('盗賊に隣接する活性騎士を選んでください');
    const p = this.currentPlayer();
    this.board.vertices[vertexId].knight.active = false;
    this._clearUndo();
    this.postRobberPhase = 'main';
    this.phase = 'robber_move';
    this.addLog(`⚔️ ${p.name} が活性騎士で盗賊を追放！移動先を選んでください。`);
  }

  buildCityWall(playerId, vertexId) {
    this.assertTurn(playerId);
    if (!this.isCk || this.phase !== 'main') throw new Error('今は城壁を建設できません');
    if (!this.getValidCityWalls(playerId).includes(vertexId)) throw new Error('城壁を建てられる都市を選んでください');
    const p = this.currentPlayer();
    this._pushUndo(p.id, '城壁建設');
    this.payToBank(p, CK_COSTS.cityWall);
    this.board.vertices[vertexId].cityWall = true;
    p.cityWalls += 1;
    this.addLog(`🧱 ${p.name} が都市に城壁を建設！（手札上限 ${7 + p.cityWalls * 2}枚）`);
    this._recordProbHistory(p.name, '🧱 城壁建設', p.id);
  }

  upgradeCityTrack(playerId, track, discount = 0) {
    this.assertTurn(playerId);
    if (!this.isCk || this.phase !== 'main') throw new Error('騎士カタンのメインフェーズのみ開発できます');
    const meta = CK_TRACKS[track];
    if (!meta) throw new Error('無効な開発分野です');
    const p = this.currentPlayer();
    const hasCity = this.board.vertices.some((v) => v.owner === playerId && v.building === 'city');
    if (!hasCity) throw new Error('都市を1つ以上所有していないと都市開発できません');
    const curLv = p.cityTracks[track] || 0;
    if (curLv >= 5) throw new Error('すでに最大レベル(Lv5)です');
    const disc = discount === true ? curLv + 1 : Math.max(0, Number(discount) || 0);
    const need = Math.max(0, (curLv + 1) - disc);
    const comm = meta.commodity;
    if (need > 0) {
      if ((p.commodities[comm] || 0) < need) throw new Error(`${COMMODITY_META[comm].name}が ${need} 枚必要です`);
    }
    // 通常開発はここでUndo記録（クレーン経由の場合はplayProgressCard側でカード消費前に記録済み）
    if (disc === 0) {
      this._pushUndo(p.id, `${meta.name}開発(Lv${curLv + 1})`);
    }
    if (need > 0) {
      p.commodities[comm] -= need;
      this.bank[comm] = (this.bank[comm] || 0) + need;
    }
    p.cityTracks[track] = curLv + 1;
    const newLv = p.cityTracks[track];
    this.addLog(`${meta.icon} ${p.name} が【${meta.name}】を Lv${newLv} に開発！`);

    // メトロポリス判定（Lv4に最初到達、または既存保持者をLv5で上回った場合）
    const curMetro = this.ck.metropolis[track];
    if (newLv >= 4 && (!curMetro || (curMetro.ownerId !== playerId && newLv > curMetro.level))) {
      const candidates = this.board.vertices.filter((v) => v.owner === playerId && v.building === 'city' && !v.metropolis);
      if (candidates.length === 1 || (candidates.length > 1 && p.isBot)) {
        const targetCity = candidates[0];
        if (curMetro && this.board.vertices[curMetro.vertexId]) {
          this.board.vertices[curMetro.vertexId].metropolis = null;
        }
        targetCity.metropolis = track;
        this.ck.metropolis[track] = { ownerId: playerId, vertexId: targetCity.id, level: newLv };
        this.addLog(`🏛️ ${p.name} が【${meta.name}のメトロポリス】(+2 VP)を獲得！`);
        this._emitEvent('metropolis', '🏛️🏰', `${meta.name}メトロポリス！`, `${p.name} が大都市(+2 VP)を建設！`, 'gold');
      } else if (candidates.length >= 2) {
        // 人間プレイヤーで候補都市が2つ以上ある場合は、盤面上で好きな都市を選べる！
        this.ck.pendingMetropolis = { track, level: newLv };
        this.phase = 'ck_place_metropolis';
        this.addLog(`🏛️ ${p.name} は【${meta.name}のメトロポリス】にする都市を盤面から選んでください！`);
        return;
      }
    } else if (curMetro && curMetro.ownerId === playerId) {
      curMetro.level = newLv;
    }

    this._recordProbHistory(p.name, `${meta.icon} ${meta.name}Lv${newLv}`, p.id);
    this.checkVictory();
  }

  chooseMetropolisCity(playerId, vertexId) {
    this.assertTurn(playerId);
    if (!this.isCk || this.phase !== 'ck_place_metropolis' || !this.ck.pendingMetropolis) {
      throw new Error('今はメトロポリスの都市選択フェーズではありません');
    }
    const v = this.board.vertices[vertexId];
    if (!v || v.owner !== playerId || v.building !== 'city' || v.metropolis) {
      throw new Error('メトロポリスになっていない自分の都市を選んでください');
    }
    const p = this.currentPlayer();
    const { track, level } = this.ck.pendingMetropolis;
    const meta = CK_TRACKS[track];
    this._pushUndo(p.id, `${meta.name}メトロポリス配置`);
    const curMetro = this.ck.metropolis[track];
    if (curMetro && this.board.vertices[curMetro.vertexId]) {
      this.board.vertices[curMetro.vertexId].metropolis = null;
    }
    v.metropolis = track;
    this.ck.metropolis[track] = { ownerId: playerId, vertexId: v.id, level };
    this.ck.pendingMetropolis = null;
    this.phase = 'main';
    this.addLog(`🏛️ ${p.name} が【${meta.name}のメトロポリス】(+2 VP)を建設！`);
    this._emitEvent('metropolis', '🏛️🏰', `${meta.name}メトロポリス！`, `${p.name} が大都市(+2 VP)を建設！`, 'gold');
    this._recordProbHistory(p.name, `${meta.icon} ${meta.name}Lv${level}メトロポリス`, p.id);
    this.checkVictory();
  }

  // 外交官（Diplomat）で除去可能な「開いた端を持つ街道」一覧
  getOpenRoads() {
    if (!this.isCk) return [];
    const openIds = [];
    for (const e of this.board.edges) {
      if (!e.owner) continue;
      const owner = e.owner;
      const isEndOpen = (vid) => {
        const v = this.board.vertices[vid];
        if (v.owner === owner) return false;
        if (v.knight && v.knight.owner === owner) return false;
        const otherOwnRoad = v.edgeIds.some((oeid) => oeid !== e.id && this.board.edges[oeid].owner === owner);
        return !otherOwnRoad;
      };
      if (isEndOpen(e.v1) || isEndOpen(e.v2)) {
        openIds.push(e.id);
      }
    }
    return openIds;
  }

  // 投降兵で除去した後に自分の騎士を無料配置できる頂点一覧
  getValidFreeKnightSpots(playerId) {
    if (!this.isCk) return [];
    const spots = [];
    for (const v of this.board.vertices) {
      if (v.owner !== null || v.knight !== null) continue;
      if (v.edgeIds.some((eid) => this.board.edges[eid].owner === playerId)) {
        spots.push(v.id);
      }
    }
    return spots;
  }

  placeFreeKnight(playerId, vertexId) {
    this.assertTurn(playerId);
    if (!this.isCk || this.phase !== 'ck_place_knight') throw new Error('今は無料騎士の配置フェーズではありません');
    const spots = this.getValidFreeKnightSpots(playerId);
    if (!spots.includes(vertexId)) throw new Error('自分の街道に隣接する空き頂点を選んでください');
    const p = this.currentPlayer();
    let lv = this.ck.freeKnightLevel || 1;
    while (lv > 1 && (p.knightsLeft[lv] || 0) <= 0) lv -= 1;
    if ((p.knightsLeft[lv] || 0) <= 0) {
      this.ck.freeKnightLevel = 0;
      this.phase = 'main';
      return;
    }
    this._pushUndo(p.id, `無料騎士配置(Lv${lv})`);
    p.knightsLeft[lv] -= 1;
    const isAct = !!this.ck.freeKnightActive;
    this.board.vertices[vertexId].knight = {
      owner: playerId,
      level: lv,
      active: isAct,
      placedTurn: this.turnNumber,
      activatedTurn: isAct ? this.turnNumber : -1,
      promotedTurn: -1,
    };
    this.ck.freeKnightLevel = 0;
    this.ck.freeKnightActive = false;
    this.phase = 'main';
    this.addLog(`🏳️ ${p.name} が投降兵により Lv${lv} の騎士（${isAct ? '活性' : '非活性'}）を無料配置しました！`);
  }

  getValidMerchantHexes(playerId) {
    if (!this.isCk) return [];
    const hexIds = new Set();
    for (const v of this.board.vertices) {
      if (v.owner !== playerId || !v.building) continue;
      for (const hid of v.hexIds) {
        const h = this.board.hexes[hid];
        // 公式ルール：商人コマは海・砂漠・黄金の川には置けない（5資源タイルのみ）
        if (h && h.terrain && RESOURCES.includes(h.terrain)) hexIds.add(hid);
      }
    }
    return [...hexIds];
  }

  _findKnightEscapeVertex(ownerId, fromVertexId) {
    // 相手の街道ネットワークで到達可能な空き頂点をBFS探索
    const visited = new Set([fromVertexId]);
    const queue = [fromVertexId];
    while (queue.length > 0) {
      const cur = queue.shift();
      for (const eid of this.board.vertices[cur].edgeIds) {
        const edge = this.board.edges[eid];
        if (edge.owner !== ownerId) continue;
        const nxt = edge.v1 === cur ? edge.v2 : edge.v1;
        if (visited.has(nxt)) continue;
        visited.add(nxt);
        const nv = this.board.vertices[nxt];
        if (!nv.owner && !nv.knight) return nxt;
        if (nv.owner === ownerId || (nv.knight && nv.knight.owner === ownerId)) {
          queue.push(nxt);
        }
      }
    }
    return null;
  }

  getValidIntrigueTargets(playerId) {
    if (!this.isCk) return [];
    const res = [];
    for (const v of this.board.vertices) {
      if (!v.knight || v.knight.owner === playerId) continue;
      // 自分の街道に接している相手の騎士が対象（公式ルール）
      const touchesMyRoad = v.edgeIds.some((eid) => this.board.edges[eid].owner === playerId);
      if (touchesMyRoad) res.push(v.id);
    }
    return res;
  }

  getValidSmithKnights(playerId) {
    if (!this.isCk) return [];
    const p = this.getPlayer(playerId);
    if (!p) return [];
    const maxLv = (p.cityTracks?.politics || 0) >= 3 ? 3 : 2;
    // Lv2→Lv3へ昇格できる騎士がいれば、昇格後にLv2コマが1個空くためLv1騎士も同時昇格の候補になる
    const hasPromotableLv2 = maxLv >= 3
      && (p.knightsLeft[3] || 0) > 0
      && this.board.vertices.some((v) => v.knight && v.knight.owner === playerId && v.knight.level === 2);
    return this.board.vertices
      .filter((v) => {
        if (!v.knight || v.knight.owner !== playerId || v.knight.level >= maxLv) return false;
        if ((p.knightsLeft[v.knight.level + 1] || 0) > 0) return true;
        if (v.knight.level === 1 && hasPromotableLv2) return true;
        return false;
      })
      .map((v) => v.id);
  }

  playProgressCard(playerId, cardId, payload = {}) {
    this.assertTurn(playerId);
    if (!this.isCk) throw new Error('騎士カタンモード専用です');
    const p = this.currentPlayer();
    const idx = p.progressCards.findIndex((c) => c.id === cardId);
    if (idx < 0) throw new Error('その進歩カードを持っていません');
    const card = p.progressCards[idx];

    // 錬金術師はサイコロを振る前（pre_roll）専用、その他は main フェーズ専用
    if (card.type === 'alchemist') {
      if (this.phase !== 'pre_roll') throw new Error('錬金術師はサイコロを振る前（ロール前）にのみ使用できます');
      const d1 = Math.max(1, Math.min(6, Math.floor(Number(payload.d1) || 4)));
      const d2 = Math.max(1, Math.min(6, Math.floor(Number(payload.d2) || 4)));
      this._consumeProgressCard(p, idx);
      this._clearUndo();
      this.addLog(`⚗️ ${p.name} が【錬金術師】を発動！サイコロを 赤${d1}＋黄${d2}（合計${d1 + d2}）に指定！`);
      this._emitEvent('progress', '⚗️', '錬金術師 発動！', `${p.name} がサイコロの出目を ${d1 + d2} に固定！`, 'emerald');
      this.rollDice(playerId, { d1, d2 });
      return;
    }

    if (this.phase !== 'main') throw new Error('メインフェーズでのみ進歩カードを使用できます');

    const meta = CK_PROGRESS_META[card.type] || card.meta;
    // 事前バリデーション（エラー時にカードを消費しないよう先に検証）
    if (card.type === 'merchant') {
      const validHexes = this.getValidMerchantHexes(p.id);
      if (validHexes.length === 0) throw new Error('商人を配置できる隣接資源タイルがありません');
      const hexId = validHexes.includes(Number(payload.hexId)) ? Number(payload.hexId) : validHexes[0];
      // 商人は他者との取引・ランダム要素を伴わないため、取引前なら取り消し（Undo）可能！
      this._pushUndo(p.id, '商人配置');
      this._consumeProgressCard(p, idx);
      const prevOwnerId = this.ck.merchantOwnerId;
      this.ck.merchantHexId = hexId;
      this.ck.merchantOwnerId = p.id;
      const hex = this.board.hexes[hexId];
      const rm = RESOURCE_META[hex.terrain];
      const stealNote = prevOwnerId && prevOwnerId !== p.id
        ? `（${this.getPlayer(prevOwnerId)?.name || ''}から商人駒を奪取！）`
        : '';
      this.addLog(`🧳 ${p.name} が【商人】を ${rm.icon}${rm.name}(${hex.number}) に配置！＋1VP ＆ ${rm.name}を2:1で交換可能${stealNote}`);
      this._emitEvent('progress', '🧳', '商人 配置！', `${p.name} が ${rm.icon}${rm.name}(${hex.number}) に商人を配置（＋1VP＆2:1貿易）`, 'gold');
      this._recordProbHistory(p.name, `🧳 商人配置(${rm.icon})`, p.id);
      this.checkVictory();
      return;
    } else if (card.type === 'merchant_fleet') {
      const chosen = this._tradableKeys().includes(payload.card) ? payload.card : RESOURCES[0];
      this._pushUndo(p.id, meta.name);
      this._consumeProgressCard(p, idx);
      this.ck.merchantFleetCard = chosen;
      if (!Array.isArray(this.ck.merchantFleetCards)) this.ck.merchantFleetCards = [];
      if (!this.ck.merchantFleetCards.includes(chosen)) this.ck.merchantFleetCards.push(chosen);
      const cm = this._cardMeta(chosen);
      this.addLog(`⛵ ${p.name} が【交易船団】を発動！このターン中 ${cm.icon}${cm.name} を銀行と 2:1 で交換可能！`);
      this._emitEvent('progress', '⛵', '交易船団 発動！', `${p.name} はこのターン ${cm.icon}${cm.name} を 2:1 で交換可能！`, 'gold');
    } else if (card.type === 'resource_monopoly') {
      const r = RESOURCES.includes(payload.resource) ? payload.resource : RESOURCES[0];
      this._pushUndo(p.id, meta.name);
      this._consumeProgressCard(p, idx);
      let got = 0;
      for (const op of this.players) {
        if (op.id === p.id) continue;
        const take = Math.min(2, op.resources[r] || 0);
        if (take > 0) { op.resources[r] -= take; p.resources[r] += take; got += take; }
      }
      this.addLog(`👑 ${p.name} が【資源の独占】で ${RESOURCE_META[r].icon}${RESOURCE_META[r].name} を他全員から計 ${got}枚 奪取！`);
      this._emitEvent('progress', '👑', '資源の独占 発動！', `${p.name} が ${RESOURCE_META[r].icon}${RESOURCE_META[r].name} を ${got}枚 奪取！`, 'purple');
    } else if (card.type === 'trade_monopoly') {
      const cm = COMMODITIES.includes(payload.commodity) ? payload.commodity : COMMODITIES[0];
      this._pushUndo(p.id, meta.name);
      this._consumeProgressCard(p, idx);
      let got = 0;
      for (const op of this.players) {
        if (op.id === p.id) continue;
        const take = Math.min(1, op.commodities[cm] || 0);
        if (take > 0) { op.commodities[cm] -= take; p.commodities[cm] += take; got += take; }
      }
      this.addLog(`💰 ${p.name} が【交易の独占】で ${COMMODITY_META[cm].icon}${COMMODITY_META[cm].name} を他全員から計 ${got}枚 奪取！`);
      this._emitEvent('progress', '💰', '交易の独占 発動！', `${p.name} が ${COMMODITY_META[cm].icon}${COMMODITY_META[cm].name} を ${got}枚 奪取！`, 'purple');
    } else if (card.type === 'master_merchant') {
      const myVP = this.calcVP(p.id, false);
      const eligible = this.players.filter((op) => op.id !== p.id && this.calcVP(op.id, false) > myVP && this.getPlayerHandCount(op) > 0);
      if (eligible.length === 0) throw new Error('自分より勝利点が高く手札を持つ相手がいません');
      const target = eligible.find((op) => op.id === payload.targetId) || eligible[0];
      const requested = Array.isArray(payload.cards) ? payload.cards.slice(0, 2) : [];
      this._pushUndo(p.id, meta.name);
      this._consumeProgressCard(p, idx);
      const takenIcons = [];
      for (const ck of requested) {
        if (this._tradableKeys().includes(ck) && this._getCardCount(target, ck) > 0) {
          this._addCard(target, ck, -1);
          this._addCard(p, ck, 1);
          takenIcons.push(this._cardMeta(ck).icon);
        }
      }
      while (takenIcons.length < 2 && this.getPlayerHandCount(target) > 0) {
        const avail = this._tradableKeys().find((k) => this._getCardCount(target, k) > 0);
        if (!avail) break;
        this._addCard(target, avail, -1);
        this._addCard(p, avail, 1);
        takenIcons.push(this._cardMeta(avail).icon);
      }
      this.addLog(`⚖️ ${p.name} が【大商人】を発動！${target.name} から ${takenIcons.join('')}（${takenIcons.length}枚）を奪取！`);
      this._emitEvent('progress', '⚖️', '大商人 発動！', `${p.name} が ${target.name} から ${takenIcons.length}枚 を選択奪取！`, 'gold');
    } else if (card.type === 'commercial_harbor') {
      const myResAvail = RESOURCES.filter((r) => (p.resources[r] || 0) > 0);
      if (myResAvail.length === 0) throw new Error('相手に渡せる資源カードが手札にありません');
      const eligibleOps = this.players.filter((op) => op.id !== p.id && COMMODITIES.some((cm) => (op.commodities[cm] || 0) > 0));
      if (eligibleOps.length === 0) throw new Error('交易品を持っている他プレイヤーがいません');
      const target = eligibleOps.find((op) => op.id === payload.targetId) || eligibleOps[0];
      const giveRes = myResAvail.includes(payload.giveResource) ? payload.giveResource : myResAvail[0];
      const opComms = COMMODITIES.filter((cm) => (target.commodities[cm] || 0) > 0);
      const wantComm = opComms.includes(payload.wantCommodity) ? payload.wantCommodity : opComms[0];
      this._pushUndo(p.id, meta.name);
      this._consumeProgressCard(p, idx);
      p.resources[giveRes] -= 1;
      target.resources[giveRes] += 1;
      target.commodities[wantComm] -= 1;
      p.commodities[wantComm] += 1;
      const gM = RESOURCE_META[giveRes];
      const wM = COMMODITY_META[wantComm];
      this.addLog(`⚓ ${p.name} が【商業港】を発動！${target.name} に ${gM.icon}${gM.name} を渡し ${wM.icon}${wM.name} と強制交換！`);
      this._emitEvent('progress', '⚓', '商業港 発動！', `${p.name} が ${target.name} と ${gM.icon}⇄${wM.icon} を強制交換！`, 'gold');
    } else if (card.type === 'crane') {
      const hasCity = this.board.vertices.some((v) => v.owner === playerId && v.building === 'city');
      if (!hasCity) throw new Error('都市を所有していないためクレーンを使用できません');
      const tracks = ['trade', 'science', 'politics'].filter((tk) => {
        const lv = p.cityTracks[tk] || 0;
        if (lv >= 5) return false;
        const need = Math.max(0, lv); // クレーンで1枚軽減 (nextLv - 1 = lv)
        return (p.commodities[CK_TRACKS[tk].commodity] || 0) >= need;
      });
      const bestTk = tracks.includes(payload.track) ? payload.track : tracks[0];
      if (!bestTk) throw new Error('クレーン（コスト-1枚）で開発できる分野がありません');
      this._pushUndo(p.id, meta.name);
      this._consumeProgressCard(p, idx);
      this.upgradeCityTrack(playerId, bestTk, 1);
      this.addLog(`🏗️ ${p.name} が【クレーン】でコスト1枚軽減して都市開発！`);
    } else if (card.type === 'engineer') {
      const wallSpots = this.getValidCityWalls(playerId, true);
      if (wallSpots.length === 0) throw new Error('無料で城壁を建てられる都市がありません（上限3・未建設の都市が必要）');
      const vid = wallSpots.includes(Number(payload.vertexId)) ? Number(payload.vertexId) : wallSpots[0];
      this._pushUndo(p.id, meta.name);
      this._consumeProgressCard(p, idx);
      this.board.vertices[vid].cityWall = true;
      p.cityWalls += 1;
      this.addLog(`🧱 ${p.name} が【技術者】で都市に城壁を無料建設！（手札上限 ${7 + p.cityWalls * 2}枚）`);
      this._emitEvent('progress', '🧱', '技術者 発動！', `${p.name} が無料で城壁を建設！（上限${7 + p.cityWalls * 2}枚）`, 'emerald');
    } else if (card.type === 'medicine') {
      const validCities = this.getValidCities(playerId);
      if (validCities.length === 0) throw new Error('都市化できる開拓地がありません（または都市コマ上限）');
      if ((p.resources.ore || 0) < 2 || (p.resources.wheat || 0) < 1) {
        throw new Error('薬学での都市化には鉄鉱石2枚＋小麦1枚が必要です');
      }
      const vid = validCities.includes(Number(payload.vertexId)) ? Number(payload.vertexId) : validCities[0];
      this._pushUndo(p.id, meta.name);
      this._consumeProgressCard(p, idx);
      this.payToBank(p, { ore: 2, wheat: 1 });
      this._upgradeVertexToCity(p, this.board.vertices[vid]);
      this.addLog(`💊 ${p.name} が【薬学】を発動！鉄2＋麦1の割引コストで開拓地を都市化！`);
      this._emitEvent('progress', '💊', '薬学 発動！', `${p.name} が割引コストで都市を建設！`, 'emerald');
      this._recordProbHistory(p.name, '💊 薬学で都市化', p.id);
    } else if (card.type === 'smith') {
      const validIds = this.getValidSmithKnights(playerId);
      if (validIds.length === 0) throw new Error('昇格できる自分の騎士がいません');
      const requested = Array.isArray(payload.vertexIds)
        ? payload.vertexIds.map(Number).filter((v) => validIds.includes(v))
        : [];
      const uniqueReq = [...new Set(requested)].slice(0, 2);
      const targets = (uniqueReq.length > 0 ? uniqueReq : validIds.slice(0, 2))
        // 高レベル(Lv2→Lv3)から先に昇格させてLv2コマを解放し、続けてLv1→Lv2も確実に昇格できるようにする
        .sort((a, b) => (this.board.vertices[b]?.knight?.level || 0) - (this.board.vertices[a]?.knight?.level || 0));
      this._pushUndo(p.id, meta.name);
      this._consumeProgressCard(p, idx);
      let promoted = 0;
      const maxLv = (p.cityTracks?.politics || 0) >= 3 ? 3 : 2;
      for (const vid of targets) {
        const kn = this.board.vertices[vid]?.knight;
        if (!kn || kn.owner !== playerId || kn.level >= maxLv) continue;
        const nextLv = kn.level + 1;
        if ((p.knightsLeft[nextLv] || 0) <= 0) continue;
        p.knightsLeft[kn.level] += 1;
        p.knightsLeft[nextLv] -= 1;
        kn.level = nextLv;
        kn.promotedTurn = this.turnNumber;
        promoted += 1;
      }
      this.addLog(`🔨 ${p.name} が【鍛冶屋】を発動！騎士 ${promoted}体 を無料で1段階昇格！`);
      this._emitEvent('progress', '🔨', '鍛冶屋 発動！', `${p.name} が騎士 ${promoted}体 を無料昇格！`, 'emerald');
    } else if (card.type === 'road_network') {
      const avail = Math.min(2, p.roadsLeft);
      if (avail <= 0 || this.getValidRoads(playerId).length === 0) throw new Error('建設できる街道がありません');
      this._pushUndo(p.id, meta.name);
      this._consumeProgressCard(p, idx);
      this.freeRoadsToPlace = avail;
      this.postDiscardPhase = null;
      this.postRobberPhase = 'main';
      this.phase = 'road_building';
      this.addLog(`🛤️ ${p.name} が【街道建設】を発動！（無料街道 ${avail}本）`);
      this._emitEvent('progress', '🛤️', '街道建設 発動！', `${p.name} が無料街道 ${avail}本を獲得！`, 'emerald');
    } else if (card.type === 'inventor') {
      const swappable = this.board.hexes.filter((h) => h.number && ![2, 6, 8, 12].includes(h.number));
      const h1 = swappable.find((h) => h.id === Number(payload.hex1)) || swappable[0];
      const h2 = swappable.find((h) => h.id === Number(payload.hex2) && h.id !== h1?.id) || swappable.find((h) => h.id !== h1?.id);
      if (!h1 || !h2) throw new Error('入れ替え可能な数字チップが2つありません');
      this._pushUndo(p.id, meta.name);
      this._consumeProgressCard(p, idx);
      const tmp = h1.number;
      h1.number = h2.number;
      h2.number = tmp;
      this.addLog(`💡 ${p.name} が【発明家】を発動！数字チップ【${h2.number}】と【${h1.number}】を入れ替えました！`);
      this._emitEvent('progress', '💡', '発明家 発動！', `${p.name} が数字チップ ${h2.number} ⇄ ${h1.number} を交換！`, 'emerald');
    } else if (card.type === 'irrigation' || card.type === 'mining') {
      const targetTerrain = card.type === 'irrigation' ? 'wheat' : 'ore';
      let hexCount = 0;
      for (const h of this.board.hexes) {
        if (h.terrain !== targetTerrain) continue;
        if (h.vertexIds.some((vid) => this.board.vertices[vid].owner === playerId)) hexCount += 1;
      }
      if (hexCount === 0) throw new Error(`${RESOURCE_META[targetTerrain].name}ヘクスに隣接する自分の建物がありません`);
      this._pushUndo(p.id, meta.name);
      this._consumeProgressCard(p, idx);
      const got = this.giveFromBank(p, targetTerrain, hexCount * 2);
      this.addLog(`${meta.icon} ${p.name} が【${meta.name}】を発動！${RESOURCE_META[targetTerrain].icon}×${got} を獲得！`);
      this._emitEvent('progress', meta.icon, `${meta.name} 発動！`, `${p.name} が ${RESOURCE_META[targetTerrain].icon}×${got} を獲得！`, 'emerald');
    } else if (card.type === 'bishop') {
      this._consumeProgressCard(p, idx);
      this._clearUndo();
      this.ck.bishopActive = true;
      this.postDiscardPhase = null;
      this.postRobberPhase = 'main';
      this.phase = 'robber_move';
      this.addLog(`⛪ ${p.name} が【司教】を発動！盗賊を移動すると隣接する他プレイヤー全員から1枚ずつ奪えます。`);
    } else if (card.type === 'diplomat') {
      const openRoads = this.getOpenRoads();
      if (openRoads.length === 0) throw new Error('除去できる端の街道がありません');
      const eid = openRoads.includes(Number(payload.edgeId)) ? Number(payload.edgeId) : openRoads[0];
      const edge = this.board.edges[eid];
      const roadOwner = this.getPlayer(edge.owner);
      const wasShip = edge.type === 'ship';
      this._pushUndo(p.id, meta.name);
      this._consumeProgressCard(p, idx);
      edge.owner = null;
      edge.type = null;
      edge.builtTurn = -1;
      if (roadOwner) {
        if (wasShip) roadOwner.shipsLeft += 1;
        else roadOwner.roadsLeft += 1;
      }
      this.updateLongestRoad();
      const canReplace = this.getValidRoads(p.id).length > 0 || (this.isSeafarers && this.getValidShips(p.id).length > 0);
      if (roadOwner && roadOwner.id === p.id && canReplace) {
        this.freeRoadsToPlace = 1;
        this.postDiscardPhase = null;
      this.postRobberPhase = 'main';
        this.phase = 'road_building';
        this.addLog(`🤝 ${p.name} が【外交官】で自分の${wasShip ? '船' : '街道'}を回収！好きな場所に無料で1本置き直せます。`);
        this._emitEvent('progress', '🤝', '外交官 発動！', `${p.name} が自分の${wasShip ? '船' : '街道'}を付け替え！`, 'blue');
      } else {
        this.addLog(`🤝 ${p.name} が【外交官】で ${roadOwner?.name || ''} の端の${wasShip ? '船' : '街道'}を1本除去しました！`);
        this._emitEvent('progress', '🤝', '外交官 発動！', `${p.name} が ${roadOwner?.name || ''} の${wasShip ? '船' : '街道'}を除去！`, 'blue');
      }
    } else if (card.type === 'intrigue') {
      const targets = this.getValidIntrigueTargets(playerId);
      if (targets.length === 0) throw new Error('自分の街道に接している相手の騎士がいません');
      const vid = targets.includes(Number(payload.vertexId)) ? Number(payload.vertexId) : targets[0];
      const v = this.board.vertices[vid];
      const kn = v.knight;
      const op = this.getPlayer(kn.owner);
      this._pushUndo(p.id, meta.name);
      this._consumeProgressCard(p, idx);
      // 相手の街道ネットワーク上の空き頂点へ退避、なければ盤面から除去
      const escape = this._findKnightEscapeVertex(op.id, vid);
      v.knight = null;
      if (escape !== null) {
        this.board.vertices[escape].knight = kn;
        this.addLog(`🗡️ ${p.name} が【陰謀】で ${op?.name || ''} の Lv${kn.level}騎士を強制移動させた！`);
        this._emitEvent('progress', '🗡️', '陰謀 発動！', `${op?.name || ''} の騎士を強制移動！`, 'blue');
      } else {
        if (op) op.knightsLeft[kn.level] = (op.knightsLeft[kn.level] || 0) + 1;
        this.addLog(`🗡️ ${p.name} が【陰謀】で ${op?.name || ''} の Lv${kn.level}騎士を盤面から排除！`);
        this._emitEvent('progress', '🗡️', '陰謀 発動！', `${op?.name || ''} の騎士を排除！`, 'red');
      }
    } else if (card.type === 'saboteur') {
      const myVP = this.calcVP(p.id, false);
      const targets = this.players.filter((op) => op.id !== p.id && this.calcVP(op.id, false) >= myVP && this.getPlayerHandCount(op) >= 2);
      if (targets.length === 0) throw new Error('自分よりVPが同点以上で手札2枚以上の相手がいません');
      this._consumeProgressCard(p, idx);
      this._clearUndo();
      this.pendingDiscards = {};
      for (const op of targets) {
        const drop = Math.floor(this.getPlayerHandCount(op) / 2);
        if (drop > 0) this.pendingDiscards[op.id] = drop;
      }
      if (Object.keys(this.pendingDiscards).length > 0) {
        this.postDiscardPhase = 'main';
        this.phase = 'discard';
      }
      const names = targets.map((t) => t.name).join('・');
      this.addLog(`💣 ${p.name} が【妨害】を発動！${names} は手札の半分を破棄！`);
      this._emitEvent('progress', '💣', '妨害 発動！', `${names} の手札が半減！`, 'red');
      return;
    } else if (card.type === 'wedding') {
      const myVP = this.calcVP(p.id, false);
      const targets = this.players.filter((op) => op.id !== p.id && this.calcVP(op.id, false) > myVP && this.getPlayerHandCount(op) > 0);
      if (targets.length === 0) throw new Error('自分より勝利点が高く手札を持つ相手がいません');
      this._pushUndo(p.id, meta.name);
      this._consumeProgressCard(p, idx);
      let totalGot = 0;
      for (const op of targets) {
        // 相手の手札から資源・交易品を最大2枚受け取る（相手が余剰カードから2枚渡す挙動）
        for (let k = 0; k < 2; k++) {
          const avail = this._tradableKeys().filter((key) => this._getCardCount(op, key) > 0);
          if (avail.length === 0) break;
          // 資源を優先し、枚数が多いカードから渡す
          avail.sort((a, b) => {
            const isCommA = COMMODITIES.includes(a) ? 1 : 0;
            const isCommB = COMMODITIES.includes(b) ? 1 : 0;
            if (isCommA !== isCommB) return isCommA - isCommB;
            return this._getCardCount(op, b) - this._getCardCount(op, a);
          });
          const giveKey = avail[0];
          this._addCard(op, giveKey, -1);
          this._addCard(p, giveKey, 1);
          totalGot += 1;
        }
      }
      this.addLog(`💍 ${p.name} が【結婚式】を発動！上位プレイヤーから計 ${totalGot}枚 のお祝いを受け取った！`);
      this._emitEvent('progress', '💍', '結婚式 発動！', `${p.name} が上位プレイヤーから計 ${totalGot}枚 を獲得！`, 'blue');
    } else if (card.type === 'spy') {
      const others = this.players.filter((op) => op.id !== p.id && op.progressCards.length > 0);
      if (others.length === 0) throw new Error('進歩カードを持っている相手がいません');
      const target = others.find((op) => op.id === payload.targetId) || others[0];
      if (payload.targetCardId === undefined && !p.isBot) {
        // 公式2ステップ：まず対象プレイヤーを指定してスパイ消費 → その1人の手札だけを見て選ぶ
        this._consumeProgressCard(p, idx);
        this._clearUndo();
        this.ck.spyTargetId = target.id;
        this.phase = 'ck_spy_steal';
        this.addLog(`🕵️ ${p.name} が【スパイ】を発動！${target.name} の進歩カードを覗き見ています…`);
        return;
      }
      const cIdx = payload.targetCardId !== undefined
        ? target.progressCards.findIndex((c) => c.id === Number(payload.targetCardId))
        : 0;
      const stolen = target.progressCards.splice(cIdx >= 0 ? cIdx : 0, 1)[0];
      this._consumeProgressCard(p, idx);
      this._clearUndo();
      if (stolen) {
        p.progressCards.push(stolen);
        this.addLog(`🕵️ ${p.name} が【スパイ】で ${target.name} から進歩カードを1枚奪取！`);
        this._emitEvent('progress', '🕵️', 'スパイ 発動！', `${p.name} が ${target.name} の進歩カードを奪った！`, 'blue');
      }
    } else if (card.type === 'deserter') {
      const enemyKnights = this.board.vertices.filter((v) => v.knight && v.knight.owner !== p.id);
      if (enemyKnights.length === 0) throw new Error('盤面に他プレイヤーの騎士がいません');
      // 公式ルール：カード使用者は「相手プレイヤー」を選び、選ばれた相手自身が取り除く騎士を選ぶ
      let targetId = payload.targetId || null;
      if (!targetId && payload.vertexId !== undefined) {
        const tv = enemyKnights.find((v) => v.id === Number(payload.vertexId));
        if (tv) targetId = tv.knight.owner;
      }
      const target = this.players.find((op) => op.id === targetId && op.id !== p.id && enemyKnights.some((v) => v.knight.owner === op.id))
        || this.getPlayer(enemyKnights[0].knight.owner);
      const targetKnights = enemyKnights.filter((v) => v.knight.owner === target.id);
      this._consumeProgressCard(p, idx);
      this._clearUndo();

      if (targetKnights.length === 1) {
        this._resolveDeserterKnight(p, target, targetKnights[0]);
      } else if (target.isBot) {
        // 奪われる側（Bot）は一番弱い・非活性の騎士を優先して差し出す
        targetKnights.sort((a, b) => (a.knight.level - b.knight.level) || (Number(a.knight.active) - Number(b.knight.active)));
        this._resolveDeserterKnight(p, target, targetKnights[0]);
      } else {
        // 奪われる側（人間）が2体以上持っている場合は、奪われる側が自分で騎士を選択！
        this.ck.deserterTargetId = target.id;
        this.phase = 'ck_deserter_choose';
        this.addLog(`🏳️ ${p.name} が ${target.name} に【投降兵】を発動！${target.name} は投降させる自分の騎士を選んでください。`);
        this._emitEvent('progress', '🏳️', '投降兵 発動！', `${target.name} が差し出す騎士を選択中…`, 'red');
      }
    } else if (card.type === 'warlord') {
      const inactive = this.board.vertices.filter((v) => v.knight && v.knight.owner === p.id && !v.knight.active);
      if (inactive.length === 0) throw new Error('活性化できる非活性の騎士がいません');
      this._pushUndo(p.id, meta.name);
      this._consumeProgressCard(p, idx);
      for (const v of inactive) {
        v.knight.active = true;
        v.knight.activatedTurn = this.turnNumber;
      }
      this.addLog(`⚔️ ${p.name} が【将軍】を発動！自分の騎士 ${inactive.length}体 すべてを無料活性化！`);
      this._emitEvent('progress', '⚔️', '将軍 発動！', `${p.name} の騎士 ${inactive.length}体 が一斉活性化！`, 'blue');
    }
    this.checkVictory();
  }

  _resolveDeserterKnight(actor, victim, targetV) {
    const kLv = targetV.knight.level;
    const kAct = !!targetV.knight.active;
    if (victim) victim.knightsLeft[kLv] = (victim.knightsLeft[kLv] || 0) + 1;
    targetV.knight = null;
    this.addLog(`🏳️ ${victim?.name || ''} の Lv${kLv} 騎士（${kAct ? '活性' : '非活性'}）が ${actor.name} へ投降！`);
    this._emitEvent('progress', '🏳️', '投降兵 発動！', `${victim?.name || ''} の Lv${kLv} 騎士が投降！`, 'red');

    // 公式ルール：同じ強さ・同じ活性状態の自分の騎士を無料配置（同Lvのコマが在庫0なら1段階下）
    const spots = this.getValidFreeKnightSpots(actor.id);
    let availLv = kLv;
    while (availLv > 1 && (actor.knightsLeft[availLv] || 0) <= 0) availLv -= 1;
    if (spots.length > 0 && (actor.knightsLeft[availLv] || 0) > 0) {
      this.ck.freeKnightLevel = availLv;
      this.ck.freeKnightActive = kAct;
      this.phase = 'ck_place_knight';
      const fallbackNote = availLv < kLv ? `（※Lv${kLv}コマ残り0のためLv${availLv}で配置）` : '';
      this.addLog(`⚔️ ${actor.name} は投降兵で得た Lv${availLv} 騎士（${kAct ? '活性' : '非活性'}）を盤面に無料配置してください${fallbackNote}。`);
    } else {
      this.phase = 'main';
      this.addLog(`⚠️ ${actor.name} は配置可能な空き頂点または騎士コマがないため無料配置をスキップしました。`);
    }
  }

  chooseDeserterKnight(playerId, vertexId) {
    if (!this.isCk || this.phase !== 'ck_deserter_choose') {
      throw new Error('今は投降兵の騎士選択フェーズではありません');
    }
    if (this.ck.deserterTargetId !== playerId) {
      throw new Error('対象プレイヤーのみ選択できます');
    }
    const v = this.board.vertices[Number(vertexId)];
    if (!v || !v.knight || v.knight.owner !== playerId) {
      throw new Error('盤面にある自分の騎士を選んでください');
    }
    const victim = this.getPlayer(playerId);
    const actor = this.currentPlayer();
    this.ck.deserterTargetId = null;
    this._resolveDeserterKnight(actor, victim, v);
    this.checkVictory();
  }

  stealSpyCard(playerId, targetCardId) {
    this.assertTurn(playerId);
    if (!this.isCk || this.phase !== 'ck_spy_steal') {
      throw new Error('今はスパイのカード選択フェーズではありません');
    }
    const p = this.currentPlayer();
    const target = this.getPlayer(this.ck.spyTargetId);
    if (!target || target.progressCards.length === 0) {
      this.ck.spyTargetId = null;
      this.phase = 'main';
      return;
    }
    const cIdx = target.progressCards.findIndex((c) => c.id === Number(targetCardId));
    const stolen = target.progressCards.splice(cIdx >= 0 ? cIdx : 0, 1)[0];
    if (stolen) {
      p.progressCards.push(stolen);
      this.addLog(`🕵️ ${p.name} が【スパイ】で ${target.name} から進歩カードを1枚奪取！`);
      this._emitEvent('progress', '🕵️', 'スパイ 発動！', `${p.name} が ${target.name} の進歩カードを奪った！`, 'blue');
    }
    this.ck.spyTargetId = null;
    this.phase = 'main';
    this.checkVictory();
  }

  // ---------------------------------------------------------------------------
  // プレイヤーごとの公開ステート生成（他人の手札・秘密VPは隠す）
  // ---------------------------------------------------------------------------
  getPublicState(viewerId) {
    const cur = this.currentPlayer();
    const isViewerTurn = cur && cur.id === viewerId;
    const isFinished = this.phase === 'finished';

    let validActions = {
      setupSettlements: [],
      setupRoads: [],
      roads: [],
      ships: [],
      movableShips: [],
      shipMoveMap: {},
      settlements: [],
      cities: [],
      robberHexes: [],
      knights: [],
      activateKnights: [],
      promoteKnights: [],
      chaseRobberKnights: [],
      moveKnights: [],
      knightMoveMap: {},
      cityWalls: [],
      freeKnightSpots: [],
      openRoads: [],
      metropolisCities: [],
    };

    if (isViewerTurn && !isFinished) {
      if (this.phase === 'setup_settlement') {
        validActions.setupSettlements = this.getValidSetupSettlements();
      } else if (this.phase === 'setup_road') {
        validActions.setupRoads = this.getValidSetupRoads(this.lastSetupSettlementId);
      } else if (this.phase === 'road_building') {
        validActions.roads = this.getValidRoads(viewerId);
        if (this.isSeafarers) validActions.ships = this.getValidShips(viewerId);
      } else if (this.phase === 'ck_place_knight') {
        validActions.freeKnightSpots = this.getValidFreeKnightSpots(viewerId);
      } else if (this.phase === 'ck_place_metropolis') {
        validActions.metropolisCities = this.board.vertices
          .filter((v) => v.owner === viewerId && v.building === 'city' && !v.metropolis)
          .map((v) => v.id);
      } else if (this.phase === 'robber_move') {
        validActions.robberHexes = this.board.hexes
          .filter((h) => {
            if (h.terrain === 'sea') return this.isSeafarers && h.id !== this.board.pirateHexId;
            return h.id !== this.board.robberHexId;
          })
          .map((h) => h.id);
      } else if (this.phase === 'main') {
        if (hasResources(cur.resources, BUILD_COSTS.road)) {
          validActions.roads = this.getValidRoads(viewerId);
        }
        if (this.isSeafarers) {
          if (hasResources(cur.resources, BUILD_COSTS.ship)) {
            validActions.ships = this.getValidShips(viewerId);
          }
          validActions.movableShips = this.getValidMovableShips(viewerId);
          for (const msId of validActions.movableShips) {
            validActions.shipMoveMap[msId] = this.getValidShips(viewerId, msId);
          }
        }
        if (hasResources(cur.resources, BUILD_COSTS.settlement)) {
          validActions.settlements = this.getValidSettlements(viewerId);
        }
        if (hasResources(cur.resources, BUILD_COSTS.city)) {
          validActions.cities = this.getValidCities(viewerId);
        }
        if (this.isCk) {
          validActions.knights = this.getValidKnightSpots(viewerId);
          validActions.activateKnights = this.getValidActivateKnights(viewerId);
          validActions.promoteKnights = this.getValidPromoteKnights(viewerId);
          validActions.chaseRobberKnights = this.getValidChaseRobberKnights(viewerId);
          validActions.moveKnights = this.getValidMoveKnights(viewerId);
          for (const mkId of validActions.moveKnights) {
            validActions.knightMoveMap[mkId] = this.getValidKnightMoveTargets(viewerId, mkId);
          }
          validActions.cityWalls = this.getValidCityWalls(viewerId);
          validActions.openRoads = this.getOpenRoads();
        }
      }
    }

    const totalCitiesOnBoard = this.board.vertices.filter((v) => v.owner && v.building === 'city').length;
    const totalActiveKnightsOnBoard = this.players.reduce((s, pl) => s + this._getActiveKnightStrength(pl.id), 0);

    return {
      mode: this.mode,
      isCk: this.isCk,
      isSeafarers: this.isSeafarers,
      winningVP: this.winningVP,
      sf: this.isSeafarers ? {
        shipMovedThisTurn: !!this.sf.shipMovedThisTurn,
        pendingGold: this.sf.pendingGold || {},
      } : null,
      ck: this.isCk ? {
        barbarianPos: this.ck.barbarianPos,
        barbarianMax: this.ck.barbarianMax,
        barbarianFirstAttackDone: this.ck.barbarianFirstAttackDone,
        lastEventDie: this.ck.lastEventDie,
        merchantFleetCard: this.ck.merchantFleetCard,
        merchantFleetCards: this.ck.merchantFleetCards || [],
        merchantHexId: this.ck.merchantHexId,
        merchantOwnerId: this.ck.merchantOwnerId,
        validMerchantHexes: isViewerTurn ? this.getValidMerchantHexes(viewerId) : [],
        validIntrigueTargets: isViewerTurn ? this.getValidIntrigueTargets(viewerId) : [],
        validSmithKnights: isViewerTurn ? this.getValidSmithKnights(viewerId) : [],
        bishopActive: this.ck.bishopActive,
        freeKnightLevel: this.ck.freeKnightLevel,
        freeKnightActive: !!this.ck.freeKnightActive,
        pendingAqueduct: this.ck.pendingAqueduct || [],
        pendingProgressDiscard: this.ck.pendingProgressDiscard || [],
        pendingBarbarianCity: this.ck.pendingBarbarianCity || [],
        spyTargetId: this.ck.spyTargetId || null,
        deserterTargetId: this.ck.deserterTargetId || null,
        metropolis: this.ck.metropolis,
        totalCities: totalCitiesOnBoard,
        totalActiveKnights: totalActiveKnightsOnBoard,
      } : null,
      board: {
        ...this.board,
        hexes: this.board.hexes.map((h) => (h.fog ? { ...h, hiddenTerrain: undefined, hiddenNumber: undefined } : h)),
      },
      seafarersScenario: this.seafarersScenario,
      bank: this.bank,
      devDeckCount: this.devDeck.length,
      turnNumber: this.turnNumber,
      phase: this.phase,
      orderRolls: this.orderRolls,
      orderRollCandidates: this.orderRollCandidates,
      orderRollRound: this.orderRollRound,
      currentPlayerId: cur.id,
      currentPlayerName: cur.name,
      lastDice: this.lastDice,
      lastEvent: this.lastEvent,
      devCardPlayedThisTurn: this.devCardPlayedThisTurn,
      freeRoadsToPlace: this.freeRoadsToPlace,
      pendingDiscards: this.pendingDiscards,
      discardReason: this.postDiscardPhase === 'main' ? 'saboteur' : 'seven',
      stealTargets: isViewerTurn ? this.stealTargets : [],
      canCancelRobber: isViewerTurn && this.phase === 'robber_steal' && (this.prevRobberHexId !== null || (this.sf && this.sf.prevPirateHexId !== null)),
      longestRoadHolder: this.longestRoadHolder,
      largestArmyHolder: this.largestArmyHolder,
      activeTrade: this.activeTrade,
      winnerId: this.winnerId,
      showWinProbInGame: this.showWinProbInGame,
      showLuckInGame: this.showLuckInGame,
      allowAiAssist: this.allowAiAssist,
      allowActionEval: this.allowActionEval,
      lastMyActionEval: (this.lastPlayerActionEval && this.lastPlayerActionEval[viewerId]) || null,
      canUndo: isViewerTurn && this._isUndoablePhase() && this.undoStack.length > 0 && this.undoStack[this.undoStack.length - 1].playerId === viewerId,
      lastUndoLabel: this.undoStack.length > 0 ? this.undoStack[this.undoStack.length - 1].label : null,
      validActions,
      myTradeRatios: this.getPlayer(viewerId) ? this.getTradeRatios(viewerId) : null,
      // 運カウンター用データ（勝利期待値差分 WPA + サイコロ出目分布 + 名場面 + 勝率推移）
      luckStats: {
        totalRolls: this.totalRolls,
        diceCounts: this.diceCounts,
        rollHistory: this.rollHistory.slice(-15),
        turningPoints: [...this.turningPoints]
          .sort((a, b) => Math.abs(b.deltaPct) - Math.abs(a.deltaPct))
          .slice(0, 8),
        winProbHistory: (() => {
          if (!isFinished && !this.showWinProbInGame) return [];
          const src = this.winProbHistory || [];
          // 通信パケット肥大化によるリアルタイム欠落を防ぐため、60点超は間引き（先頭・末尾は必ず保持）
          if (src.length <= 60) return src;
          const out = [src[0]];
          const step = (src.length - 1) / 58;
          for (let i = 1; i < 58; i++) out.push(src[Math.round(i * step)]);
          out.push(src[src.length - 1]);
          return out;
        })(),
      },
      reviewMoments: isFinished ? this.reviewMoments : [],
      learnedValueWeights: VALUE_WEIGHTS,
      liveAssist: (
        (this.phase === 'discard' && this.pendingDiscards[viewerId] > 0) ||
        (isViewerTurn && ['pre_roll', 'main', 'setup_settlement', 'setup_road', 'road_building', 'robber_move', 'robber_steal'].includes(this.phase))
      )
        ? computeLiveAssist(this, viewerId, VALUE_WEIGHTS)
        : null,
      players: (() => {
        // 試合中は observerId = viewerId（相手の秘密発展カードを見ない不完全情報で勝率算出）
        const winProbs = (isFinished || this.showWinProbInGame)
          ? predictWinProbs(this, VALUE_WEIGHTS, isFinished ? null : viewerId)
          : null;
        return this.players.map((p) => {
          const isSelf = p.id === viewerId;
          const publicVP = this.calcVP(p.id, isFinished);
          const selfVP = isSelf || isFinished ? this.calcVP(p.id, true) : publicVP;
          return {
            id: p.id,
            name: p.name,
            isBot: p.isBot,
            seatIndex: p.seatIndex,
            color: p.color,
            resourceCount: this.getPlayerHandCount(p),
            handLimit: this.isCk ? 7 + (p.cityWalls || 0) * 2 : 7,
            resources: p.resources, // 全員の所持資源を公開表示
            commodities: this.isCk ? p.commodities : null,
            cityTracks: this.isCk ? p.cityTracks : null,
            cityWalls: this.isCk ? p.cityWalls : 0,
            defenderVP: this.isCk ? p.defenderVP : 0,
            progressVP: this.isCk ? p.progressVP : 0,
            activeKnightStrength: this.isCk ? this._getActiveKnightStrength(p.id) : 0,
            progressCardCount: this.isCk ? p.progressCards.length : 0,
            progressCardsByTrack: this.isCk ? {
              trade: p.progressCards.filter((c) => c.track === 'trade').length,
              science: p.progressCards.filter((c) => c.track === 'science').length,
              politics: p.progressCards.filter((c) => c.track === 'politics').length,
            } : null,
            progressCards: this.isCk && (
              isSelf || isFinished || (isViewerTurn && this.phase === 'ck_spy_steal' && this.ck.spyTargetId === p.id)
            ) ? p.progressCards : null,
            devCardCount: p.devCards.filter((c) => !c.played).length,
            devCards: isSelf || isFinished
              ? p.devCards.map((c) => ({
                  ...c,
                  meta: DEV_CARD_META[c.type],
                  canPlay: !c.played && c.type !== 'vp' && c.boughtTurn < this.turnNumber && !this.devCardPlayedThisTurn,
                }))
              : null,
            knightsPlayed: p.knightsPlayed,
            longestRoadLength: p.longestRoadLength,
            roadsLeft: p.roadsLeft,
            shipsLeft: p.shipsLeft ?? PIECE_LIMITS.ship,
            islandBonusVP: p.islandBonusVP || 0,
            settlementsLeft: p.settlementsLeft,
            citiesLeft: p.citiesLeft,
            publicVP,
            totalVP: selfVP,
            vpBreakdown: this.getVPBreakdown(p.id, isSelf || isFinished),
            winProbPct: winProbs ? Math.round((winProbs[p.id] || 0) * 1000) / 10 : null,
            hasLongestRoad: this.longestRoadHolder === p.id,
            hasLargestArmy: this.largestArmyHolder === p.id,
            luck: p.luck,
            aiStats: (() => {
              const st = p.aiStats || { decisions: 0, bestMatches: 0, totalRegret: 0 };
              const avgRegret = st.decisions > 0 ? Math.round((st.totalRegret / st.decisions) * 10) / 10 : 0;
              const matchRate = st.decisions > 0 ? Math.round((st.bestMatches / st.decisions) * 100) : 100;
              const score = Math.max(0, Math.min(100, Math.round(100 - avgRegret * 12)));
              return { ...st, avgRegret, matchRate, score };
            })(),
          };
        });
      })(),
      logs: this.logs.slice(-60),
    };
  }
}

module.exports = { CatanGame, totalCards, hasResources, emptyHand, setValueWeights };
