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
  // 初期配置・生産バリエーション特徴量（全5資源網羅・出目分散・最低資源バランス）
  'prodResTypes',       // 自力生産できる資源の種類数 (0〜5)
  'hasAll5Res',         // 全5種類の資源を自力生産できるか (0/1)
  'prodNumDiversity',   // 生産できるダイス出目の種類数 (0〜10：出目の分散・安定度)
  'prodMinResPips',     // 5資源のうち最小の生産ピップ数（全5種揃った時の底力）
];

// 騎士カタン（都市と騎士）専用の追加9特徴量（計31特徴量）
const CK_EXTRA_FEATURES = [
  'ckScienceLv',        // 科学レベル (0〜5)
  'ckTradeLv',          // 商業レベル (0〜5)
  'ckPoliticsLv',       // 政治レベル (0〜5)
  'ckAqueduct',         // 科学Lv3 水道橋取得済み (0/1)
  'ckActiveKnightStr',  // 活性騎士の総戦力
  'ckTotalKnightStr',   // 盤面上の全騎士の総戦力（雇用・昇格を正当評価）
  'ckCityWalls',        // 城壁の数 (0〜3)
  'ckCommProd',         // 都市による交易品生産ピップ（森/羊/山の都市価値）
  'ckBarbarianRisk',    // 蛮族襲来による都市陥落リスク (0〜2)
  // 明示的クロス特徴量（騎士カタン特有の強い掛け合わせ）
  'ckWallHandSynergy',  // 城壁 × 手札枚数（手札が多いほど城壁のバースト防御価値が高い）
  'ckAqueductLowProd',  // 水道橋 × 低生産度（生産が低いほど水道橋の救済価値が高い）
  'ckMetroRaceLead',    // 自分の最大開発Lv − 他家最大開発Lv（メトロポリス争奪リード）
  'ckDefenderRaceLead', // 自分の活性騎士力 − 他家最大活性騎士力（守護者+1VP争奪リード）
  'ckCommHandTotal',    // 手札の交易品合計枚数（都市開発の近さ）
  'ckHasMerchant',      // 商人駒所有フラグ（+1VP＆該当資源2:1）
  'ckMerchantSynergy',  // 商人所有 × 該当資源の生産ピップ数（2:1貿易の実力）
  'ckTrackMax',         // 最大開発トラックLv（メトロポリス到達距離）
  'ckTrackFocus',       // 開発集中の2乗和（Lv4で頭打ち：Lv3/Lv4到達の強さ、不要なLv5を過大評価しない）
  'ckMetroCount',       // 所有メトロポリス数（0〜3）
  'ckProgCardValue',    // 手札進歩カードの種別価値合計（錬金術師・クレーン・薬学・商人等）
  'ckDefenderVP',       // 獲得済みカタンの守護者VP
  'ckTradeLv3Synergy',  // 商業Lv3 × (手札交易品 + 交易品生産力)
  'harborProdSynergy',  // 2:1専門港 × 該当資源の生産ピップ数（港コンボの破壊力）
  'ckCityCommSynergy',  // 都市数 × 交易品生産力（交易品エンジンの加速力）
  'ckKnightDeficit',    // 蛮族の脅威度 × 全体防衛不足度
  'vpLeadSquared',      // トップとのVP差の非線形2乗項（独走・追い上げ圧力）
  // 開発トラックの非線形価値（0→1の2倍ジャンプ・政治Lv3・不要なLv5の抑制）
  'ckProgDrawProb',     // 3分野の進歩カード実獲得確率合計（Lv0=0, Lv1=2/6, Lv2=3/6... 0→1が2倍！）
  'ckUnlockedTracks',   // Lv1以上に解放済みの分野数（0〜3：0→1の解放価値）
  'ckPoliticsLv3',      // 政治Lv3到達フラグ（強騎士Lv3解放：0/1）
  'ckUsefulLv5',        // メトロポリス奪取/防衛に有効なLv5数（不要なLv5を評価しない）
  'ckDeadCommHand',     // 開発Lv5達成済み・競合なしLv4の不要な交易品所持数（バースト要員）
];
const CK_FEATURE_NAMES = [...FEATURE_NAMES, ...CK_EXTRA_FEATURES];

const DEFAULT_CK_VALUE_WEIGHTS = {
  ...{
    vp: 0.95, vpDiff: 0.45, cities: 0.55, settlements: 0.15,
    longestRoad: 0.35, largestArmy: 0.55, knights: 0.10,
    prodTotal: 0.08, prodWheatOre: 0.09, prodWoodBrick: 0.05,
    handTotal: 0.07, handWheatOre: 0.10, burstRisk: -0.22,
    unplayedDevs: 0.22, harborCount: 0.15, blockedPips: -0.10,
    earlyHandTotal: 0.14, earlyProdTotal: 0.05, lateVpUrgency: 0.50,
    maxOppUnplayedDevs: -0.10, resDiversity: 0.10, roadLength: 0.05,
    prodResTypes: 0.22, hasAll5Res: 0.45, prodNumDiversity: 0.10, prodMinResPips: 0.12,
  },
  ckScienceLv: 0.32,
  ckTradeLv: 0.20,
  ckPoliticsLv: 0.18,
  ckAqueduct: 0.65,
  ckActiveKnightStr: 0.28,
  ckTotalKnightStr: 0.22,
  ckCityWalls: 0.45,
  ckCommProd: 0.07,
  ckBarbarianRisk: -0.75,
  ckWallHandSynergy: 0.06,
  ckAqueductLowProd: 0.04,
  ckMetroRaceLead: 0.25,
  ckDefenderRaceLead: 0.18,
  ckCommHandTotal: 0.14,
  ckHasMerchant: 0.45,
  ckMerchantSynergy: 0.08,
  ckTrackMax: 0.22,
  ckTrackFocus: 0.12,
  ckMetroCount: 0.65,
  ckProgCardValue: 0.18,
  ckDefenderVP: 0.35,
  ckTradeLv3Synergy: 0.08,
  harborProdSynergy: 0.06,
  ckCityCommSynergy: 0.04,
  ckKnightDeficit: -0.15,
  vpLeadSquared: 0.08,
  ckProgDrawProb: 0.35,
  ckUnlockedTracks: 0.25,
  ckPoliticsLv3: 0.30,
  ckUsefulLv5: 0.20,
  ckDeadCommHand: -0.06,
};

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
  prodResTypes: 0.22,
  hasAll5Res: 0.45,
  prodNumDiversity: 0.10,
  prodMinResPips: 0.12,
};

function extractPlayerFeatures(game, player, observerId = null) {
  // observerId が指定されている場合は不完全情報モード：他プレイヤーの秘密VP・発展カード中身は見ない
  const canSeeSecret = (pid) => !observerId || pid === observerId || game.phase === 'finished';

  const isCk = (game.isCk || game.mode === 'ck' || game.mode === 'ck_seafarers');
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
  let ckCommProd = 0;
  const harborSet = new Set();
  const prodPipsByRes = { wood: 0, brick: 0, sheep: 0, wheat: 0, ore: 0 };
  const prodNumberSet = new Set();
  let goldWildCount = 0;

  const ckScienceLv = isCk ? (player.cityTracks?.science || 0) : 0;
  const ckTradeLv = isCk ? (player.cityTracks?.trade || 0) : 0;
  const ckPoliticsLv = isCk ? (player.cityTracks?.politics || 0) : 0;
  const oppMaxByTrack = { science: 0, trade: 0, politics: 0 };
  if (isCk) {
    for (const op of game.players) {
      if (op.id === player.id) continue;
      for (const tk of ['science', 'trade', 'politics']) {
        const olv = op.cityTracks?.[tk] || 0;
        if (olv > oppMaxByTrack[tk]) oppMaxByTrack[tk] = olv;
      }
    }
  }
  // 開発Lvに応じた交易品の有効度（Lv0〜3=1.0、Lv4は競合あり0.4/なし0.1、Lv5=0.0。商業Lv3なら2:1素材として最低0.25）
  const commUsefulness = (tk) => {
    if (!isCk) return 0;
    const lv = tk === 'science' ? ckScienceLv : (tk === 'trade' ? ckTradeLv : ckPoliticsLv);
    let base = 1.0;
    if (lv >= 5) base = 0.0;
    else if (lv === 4) base = oppMaxByTrack[tk] >= 3 ? 0.4 : 0.1;
    if (ckTradeLv >= 3) base = Math.max(base, 0.25);
    return base;
  };
  const useSci = commUsefulness('science');
  const useTrd = commUsefulness('trade');
  const usePol = commUsefulness('politics');

  // 航海者版（Seafarers）専用特徴量6種
  let sfGoldPips = 0;
  let sfCoastSettlements = 0;
  let sfShipCount = 0;
  let sfNewIslandReach = 0;
  let sfFogReach = 0;
  const sfIslandBonusVP = game.isSeafarers ? (player.islandBonusVP || 0) : 0;

  for (const v of game.board.vertices) {
    if (v.owner !== player.id) continue;
    const mult = v.building === 'city' ? 2 : 1;
    if (v.harbor) harborSet.add(`${v.harbor.type}:${v.harbor.ratio}`);
    if (game.isSeafarers && v.edgeIds.some((eid) => game.board.edges[eid]?.isSea)) {
      sfCoastSettlements += 1;
    }
    for (const hid of v.hexIds) {
      const h = game.board.hexes[hid];
      if (!h || h.terrain === 'desert' || h.terrain === 'sea' || h.terrain === 'fog' || !h.number) continue;
      const p = (DICE_PIPS[h.number] || 0) * mult;
      prodNumberSet.add(h.number);
      if (h.terrain === 'gold') {
        goldWildCount += 1;
      } else if (prodPipsByRes[h.terrain] !== undefined) {
        prodPipsByRes[h.terrain] += p;
      }
      if (hid === game.board.robberHexId) {
        blockedPips += p;
      } else {
        prodTotal += p;
        if (h.terrain === 'gold') {
          sfGoldPips += p;
          prodWheatOre += p * 0.7;
          prodWoodBrick += p * 0.5;
        } else {
          if (h.terrain === 'wheat' || h.terrain === 'ore') prodWheatOre += p;
          if (h.terrain === 'wood' || h.terrain === 'brick') prodWoodBrick += p;
        }
        if (isCk && v.building === 'city') {
          if (h.terrain === 'wood') ckCommProd += (DICE_PIPS[h.number] || 0) * 1.25 * useSci;
          else if (h.terrain === 'sheep') ckCommProd += (DICE_PIPS[h.number] || 0) * 1.0 * useTrd;
          else if (h.terrain === 'ore') ckCommProd += (DICE_PIPS[h.number] || 0) * 1.0 * usePol;
        }
      }
    }
  }
  if (game.isSeafarers) {
    const discovered = new Set(player.discoveredIslands || []);
    const reachedNewVerts = new Set();
    const reachedFogHexes = new Set();
    for (const e of game.board.edges) {
      if (e.owner !== player.id) continue;
      if (e.type === 'ship') sfShipCount += 1;
      for (const vid of [e.v1, e.v2]) {
        const vv = game.board.vertices[vid];
        if (!vv) continue;
        if (vv.isLand && vv.owner === null && (vv.islandIds || []).some((id) => id >= 0 && !discovered.has(id))) {
          reachedNewVerts.add(vid);
        }
        for (const hid of vv.hexIds) {
          if (game.board.hexes[hid]?.fog) reachedFogHexes.add(hid);
        }
      }
    }
    sfNewIslandReach = Math.min(3, reachedNewVerts.size);
    sfFogReach = Math.min(4, reachedFogHexes.size);
  }

  const resTotal = RESOURCES.reduce((s, r) => s + (player.resources[r] || 0), 0);
  const paperCnt = isCk ? (player.commodities?.paper || 0) : 0;
  const clothCnt = isCk ? (player.commodities?.cloth || 0) : 0;
  const coinCnt = isCk ? (player.commodities?.coin || 0) : 0;
  const commTotal = paperCnt + clothCnt + coinCnt;
  const usefulCommTotal = paperCnt * useSci + clothCnt * useTrd + coinCnt * usePol;
  const ckDeadCommHand = Math.round(Math.max(0, commTotal - usefulCommTotal) * 100) / 100;
  const handTotal = resTotal + commTotal;
  const handWheatOre = Math.round(((player.resources.wheat || 0) + (player.resources.ore || 0) + usefulCommTotal) * 100) / 100;
  const resDiversity = RESOURCES.filter((r) => (player.resources[r] || 0) > 0).length;
  const handLimit = isCk ? 7 + (player.cityWalls || 0) * 2 : 7;
  const burstRisk = handTotal > handLimit ? (handTotal - handLimit) : 0;
  // 相手の発展カード中身を見ない場合、未使用の総枚数だけを使う
  const unplayedDevs = isCk
    ? (player.progressCards ? player.progressCards.length : 0)
    : (canSeeSecret(player.id)
        ? player.devCards.filter((c) => !c.played && c.type !== 'vp').length
        : player.devCards.filter((c) => !c.played).length);

  const ckAqueduct = ckScienceLv >= 3 ? 1 : 0;
  let ckActiveKnightStr = 0;
  let ckTotalKnightStr = 0;
  if (isCk) {
    for (const v of game.board.vertices) {
      if (v.knight && v.knight.owner === player.id) {
        ckTotalKnightStr += v.knight.level;
        if (v.knight.active) ckActiveKnightStr += v.knight.level;
      }
    }
  }
  const ckCityWalls = isCk ? (player.cityWalls || 0) : 0;
  let ckBarbarianRisk = 0;
  if (isCk && game.ck && (game.ck.barbarianPos || 0) >= 3) {
    const hasVulnCity = game.board.vertices.some((v) => v.owner === player.id && v.building === 'city' && !v.metropolis);
    if (hasVulnCity) {
      const totalCities = game.board.vertices.filter((v) => v.owner && v.building === 'city').length;
      const totalActive = game.players.reduce((s, pl) => s + (typeof game._getActiveKnightStrength === 'function' ? game._getActiveKnightStrength(pl.id) : 0), 0);
      if (totalActive < totalCities) {
        const minStr = Math.min(...game.players
          .filter((pl) => game.board.vertices.some((v) => v.owner === pl.id && v.building === 'city' && !v.metropolis))
          .map((pl) => (typeof game._getActiveKnightStrength === 'function' ? game._getActiveKnightStrength(pl.id) : 0)));
        if (ckActiveKnightStr <= minStr) {
          ckBarbarianRisk = (game.ck.barbarianPos - 2) / 3; // 0.33〜1.67
        }
      }
    }
  }
  const trackSum = ckScienceLv + ckTradeLv + ckPoliticsLv;
  const knightsMetric = isCk ? (ckActiveKnightStr + trackSum * 0.5) : player.knightsPlayed;

  // 騎士カタン明示的クロス特徴量5種
  const ckWallHandSynergy = isCk ? ckCityWalls * Math.min(handTotal, 11) : 0;
  const ckAqueductLowProd = isCk ? ckAqueduct * Math.max(0, 18 - prodTotal) : 0;
  let ckMetroRaceLead = 0;
  let ckDefenderRaceLead = 0;
  if (isCk) {
    const myMaxTrack = Math.max(ckScienceLv, ckTradeLv, ckPoliticsLv);
    let oppMaxTrack = 0;
    let oppMaxKnight = 0;
    for (const op of game.players) {
      if (op.id === player.id) continue;
      const ot = Math.max(op.cityTracks?.science || 0, op.cityTracks?.trade || 0, op.cityTracks?.politics || 0);
      if (ot > oppMaxTrack) oppMaxTrack = ot;
      const ok = typeof game._getActiveKnightStrength === 'function' ? game._getActiveKnightStrength(op.id) : 0;
      if (ok > oppMaxKnight) oppMaxKnight = ok;
    }
    ckMetroRaceLead = myMaxTrack - oppMaxTrack;
    ckDefenderRaceLead = ckActiveKnightStr - oppMaxKnight;
  }
  const ckCommHandTotal = Math.round(usefulCommTotal * 100) / 100;

  // 序盤係数（T1=1.0 -> T9以降=0.0）＆終盤リーチ係数
  const turn = Math.max(1, game.turnNumber || 1);
  const earlyFactor = Math.max(0, 1 - (turn - 1) / 8);
  const lateFactor = Math.min(1, Math.max(0, (maxAllVP - (winTarget - 5)) / 4));
  const earlyHandTotal = Math.round(handTotal * earlyFactor * 100) / 100;
  const earlyProdTotal = Math.round(prodTotal * earlyFactor * 100) / 100;
  const lateVpUrgency = Math.round(Math.max(0, vb.total - (winTarget - 4)) * lateFactor * 100) / 100;

  const ckHasMerchant = isCk && game.ck?.merchantOwnerId === player.id ? 1 : 0;
  let ckMerchantSynergy = 0;
  if (ckHasMerchant && game.ck?.merchantHexId !== null && game.ck?.merchantHexId !== undefined) {
    const mTerr = game.board.hexes[game.ck.merchantHexId]?.terrain;
    if (mTerr) {
      for (const v of game.board.vertices) {
        if (v.owner !== player.id) continue;
        const mult = v.building === 'city' ? 2 : 1;
        for (const hid of v.hexIds) {
          const h = game.board.hexes[hid];
          if (h && h.terrain === mTerr && h.number && hid !== game.board.robberHexId) {
            ckMerchantSynergy += (DICE_PIPS[h.number] || 0) * mult;
          }
        }
      }
    }
  }
  const ckTrackMax = isCk ? Math.max(ckScienceLv, ckTradeLv, ckPoliticsLv) : 0;
  // Lv4で頭打ちにすることで、メトロポリス達成後の不要なLv5（コスト5枚）を過大評価しない
  const cap4 = (lv) => Math.min(lv, 4);
  const ckTrackFocus = isCk ? (cap4(ckScienceLv) ** 2 + cap4(ckTradeLv) ** 2 + cap4(ckPoliticsLv) ** 2) : 0;
  const drawSlots = (lv) => (lv <= 0 ? 0 : Math.min(6, lv + 1)); // Lv0=0, Lv1=2(1・2), Lv2=3, Lv3=4, Lv4=5, Lv5=6
  const ckProgDrawProb = isCk ? (drawSlots(ckScienceLv) + drawSlots(ckTradeLv) + drawSlots(ckPoliticsLv)) / 6 : 0;
  const ckUnlockedTracks = isCk ? ((ckScienceLv >= 1 ? 1 : 0) + (ckTradeLv >= 1 ? 1 : 0) + (ckPoliticsLv >= 1 ? 1 : 0)) : 0;
  const ckPoliticsLv3 = isCk && ckPoliticsLv >= 3 ? 1 : 0;
  let ckUsefulLv5 = 0;
  if (isCk) {
    for (const [tk, myLv] of [['science', ckScienceLv], ['trade', ckTradeLv], ['politics', ckPoliticsLv]]) {
      if (myLv >= 5) {
        const oppMaxSame = Math.max(0, ...game.players.filter((op) => op.id !== player.id).map((op) => op.cityTracks?.[tk] || 0));
        // 他家がLv3以上（メトロポリス競合あり）ならLv5が防衛・奪取として有効
        if (oppMaxSame >= 3) ckUsefulLv5 += 1;
      }
    }
  }
  const ckMetroCount = isCk ? ((vb.metropolisVP || 0) / 2) : 0;
  const PROG_VAL = {
    alchemist: 1.5, crane: 1.4, medicine: 1.4, merchant: 1.3, smith: 1.2,
    road_network: 1.2, merchant_fleet: 1.1, resource_monopoly: 1.1, master_merchant: 1.2,
    engineer: 1.1, bishop: 1.0, spy: 1.0, deserter: 1.0, saboteur: 1.0, wedding: 1.0,
  };
  let ckProgCardValue = 0;
  if (isCk && canSeeSecret(player.id) && Array.isArray(player.progressCards)) {
    for (const pc of player.progressCards) ckProgCardValue += PROG_VAL[pc.type] || 0.8;
  } else if (isCk && Array.isArray(player.progressCards)) {
    ckProgCardValue = player.progressCards.length * 0.95;
  }
  const ckDefenderVP = isCk ? (player.defenderVP || 0) : 0;
  const ckTradeLv3Synergy = isCk && ckTradeLv >= 3 ? (ckCommHandTotal + ckCommProd * 0.5) : 0;

  // 追加4つの高次クロス特徴量（48特徴量体制）
  let harborProdSynergy = 0;
  for (const hType of harborSet) {
    if (hType === 'any') {
      harborProdSynergy += prodTotal * 0.22;
    } else {
      for (const v of game.board.vertices) {
        if (v.owner !== player.id) continue;
        const mult = v.building === 'city' ? 2 : 1;
        for (const hid of v.hexIds) {
          const hex = game.board.hexes[hid];
          if (hex && hex.terrain === hType && hex.number && hid !== game.board.robberHexId) {
            harborProdSynergy += (DICE_PIPS[hex.number] || 0) * mult;
          }
        }
      }
    }
  }
  const ckCityCommSynergy = isCk ? (vb.cities * ckCommProd) : 0;
  let ckKnightDeficit = 0;
  if (isCk) {
    const totalCitiesAll = game.board.vertices.filter((v) => v.owner && v.building === 'city').length;
    const totalActiveAll = game.players.reduce((s, pl) => s + (game._getActiveKnightStrength ? game._getActiveKnightStrength(pl.id) : 0), 0);
    const barbUrg = ((game.ck?.barbarianPos || 0) / (game.ck?.barbarianMax || 7));
    ckKnightDeficit = Math.max(0, totalCitiesAll - totalActiveAll) * barbUrg;
  }
  const rawDiff = vb.total - maxOtherVP;
  const vpLeadSquared = Math.sign(rawDiff) * Math.min(16, rawDiff * rawDiff);

  const rawCoveredRes = RESOURCES.filter((r) => prodPipsByRes[r] > 0).length;
  const prodResTypes = Math.min(5, rawCoveredRes + goldWildCount);
  const hasAll5Res = prodResTypes >= 5 ? 1 : 0;
  const prodNumDiversity = prodNumberSet.size;
  const prodMinResPips = hasAll5Res
    ? (goldWildCount > 0 && rawCoveredRes < 5
        ? Math.min(...RESOURCES.filter((r) => prodPipsByRes[r] > 0).map((r) => prodPipsByRes[r]), Math.max(1, sfGoldPips))
        : Math.min(...RESOURCES.map((r) => prodPipsByRes[r])))
    : 0;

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
    prodResTypes,
    hasAll5Res,
    prodNumDiversity,
    prodMinResPips,
    ckScienceLv,
    ckTradeLv,
    ckPoliticsLv,
    ckAqueduct,
    ckActiveKnightStr,
    ckTotalKnightStr,
    ckCityWalls,
    ckCommProd: Math.round(ckCommProd * 10) / 10,
    ckBarbarianRisk: Math.round(ckBarbarianRisk * 100) / 100,
    ckWallHandSynergy,
    ckAqueductLowProd: Math.round(ckAqueductLowProd * 10) / 10,
    ckMetroRaceLead,
    ckDefenderRaceLead,
    ckCommHandTotal,
    ckHasMerchant,
    ckMerchantSynergy,
    ckTrackMax,
    ckTrackFocus,
    ckMetroCount,
    ckProgCardValue: Math.round(ckProgCardValue * 10) / 10,
    ckDefenderVP,
    ckTradeLv3Synergy: Math.round(ckTradeLv3Synergy * 10) / 10,
    harborProdSynergy: Math.round(harborProdSynergy * 10) / 10,
    ckCityCommSynergy: Math.round(ckCityCommSynergy * 10) / 10,
    ckKnightDeficit: Math.round(ckKnightDeficit * 100) / 100,
    vpLeadSquared: Math.round(vpLeadSquared * 10) / 10,
    ckProgDrawProb: Math.round(ckProgDrawProb * 100) / 100,
    ckUnlockedTracks,
    ckPoliticsLv3,
    ckUsefulLv5,
    ckDeadCommHand,
    sfGoldPips,
    sfIslandBonusVP,
    sfShipCount,
    sfNewIslandReach,
    sfFogReach,
    sfCoastSettlements,
  };
}

function dot(features, weights, featureList = FEATURE_NAMES) {
  let s = 0;
  for (const k of featureList) {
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
  prodResTypes: 5, hasAll5Res: 1, prodNumDiversity: 10, prodMinResPips: 5,
  ckScienceLv: 5, ckTradeLv: 5, ckPoliticsLv: 5,
  ckAqueduct: 1, ckActiveKnightStr: 4, ckTotalKnightStr: 5,
  ckCityWalls: 3, ckCommProd: 12, ckBarbarianRisk: 1.5,
  ckWallHandSynergy: 18, ckAqueductLowProd: 12, ckMetroRaceLead: 3,
  ckDefenderRaceLead: 3, ckCommHandTotal: 5,
  ckHasMerchant: 1, ckMerchantSynergy: 10, ckTrackMax: 5, ckTrackFocus: 30,
  ckMetroCount: 2, ckProgCardValue: 5, ckDefenderVP: 3, ckTradeLv3Synergy: 8,
  harborProdSynergy: 12, ckCityCommSynergy: 36, ckKnightDeficit: 3, vpLeadSquared: 12,
  ckProgDrawProb: 2.5, ckUnlockedTracks: 3, ckPoliticsLv3: 1, ckUsefulLv5: 2, ckDeadCommHand: 4,
};

function featuresToVec(features, featureList = FEATURE_NAMES) {
  return featureList.map((k) => (features[k] || 0) / (FEATURE_SCALES[k] || 1));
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

// 初期配置フェーズ中、未配置の開拓地・都市を平均期待値で補完する
// （先に置いた人だけ勝率が跳ね上がる先行配置バイアスを完全に解消）
function applySetupCompensation(game, rawFeaturesByPid) {
  const isCk = (game.isCk || game.mode === 'ck' || game.mode === 'ck_seafarers');
  const compFeatures = {};
  const virtualVps = {};

  for (const p of game.players) {
    const f = { ...rawFeaturesByPid[p.id] };
    const placedCount = (f.settlements || 0) + (f.cities || 0);
    const missing = Math.max(0, 2 - placedCount);
    if (missing > 0) {
      if (isCk) {
        // 騎士カタン：1つ目=開拓地(1VP, ~10.5pip)、2つ目=都市(2VP, ~21pip)
        if (placedCount === 0) {
          f.settlements += 1;
          f.cities += 1;
          f.vp += 3;
          f.prodTotal += 31.5;
          f.prodWheatOre += 12.6;
          f.prodWoodBrick += 12.6;
          f.ckCommProd = (f.ckCommProd || 0) + 7.5;
          f.handTotal += 3;
        } else {
          // 1つ目の開拓地は配置済み、2つ目の都市が未配置
          f.cities += 1;
          f.vp += 2;
          f.prodTotal += 21.0;
          f.prodWheatOre += 8.4;
          f.prodWoodBrick += 8.4;
          f.ckCommProd = (f.ckCommProd || 0) + 7.5;
          f.handTotal += 3;
        }
      } else {
        // 通常カタン：未配置1開拓地あたり平均 1VP, ~11.5pip + 初期街道1本
        f.settlements += missing;
        f.vp += missing;
        f.prodTotal += missing * 11.5;
        f.prodWheatOre += missing * 4.6;
        f.prodWoodBrick += missing * 4.6;
        f.roadLength = Math.max(f.roadLength || 0, 1);
        if (placedCount < 2) f.handTotal += 3;
      }
      f.earlyProdTotal = f.prodTotal;
      f.earlyHandTotal = f.handTotal;
      // 未配置分の資源種類・出目バリエーションも平均期待値で補完
      if (placedCount === 0) {
        f.prodResTypes = 4.2;
        f.hasAll5Res = 0.35;
        f.prodNumDiversity = 5.0;
        f.prodMinResPips = 0.8;
      } else if (placedCount === 1) {
        f.prodResTypes = Math.min(5, (f.prodResTypes || 0) + 1.8);
        f.hasAll5Res = f.prodResTypes >= 4.9 ? 0.5 : 0.25;
        f.prodNumDiversity = Math.min(10, (f.prodNumDiversity || 0) + 2.5);
      }
    }
    compFeatures[p.id] = f;
    virtualVps[p.id] = f.vp;
  }

  // 補完後の仮想VPで vpDiff を再計算
  for (const p of game.players) {
    let maxOther = 0;
    for (const op of game.players) {
      if (op.id !== p.id && virtualVps[op.id] > maxOther) maxOther = virtualVps[op.id];
    }
    compFeatures[p.id].vpDiff = virtualVps[p.id] - maxOther;
  }
  return compFeatures;
}

// 潜在建設力（ダイスで都市・開拓地・メトロポリス資源が揃った瞬間に勝率へ前倒し反映）
// ＋ 手番順（先手有利）補正 ＋ 盗賊ブロック影響 ＋ 発展/進歩カードの中身別評価
function computeDynamicLogitBonus(game, p, f, observerId = null) {
  const isCk = (game.isCk || game.mode === 'ck' || game.mode === 'ck_seafarers');
  const n = game.players.length || 4;
  const turn = Math.max(1, game.turnNumber || 1);
  const canSeeSecret = !observerId || p.id === observerId || game.phase === 'finished';
  let bonus = 0;

  // 1. 手番順（先手有利）補正：序盤〜中盤で先手ほどやや有利（ターン経過で減衰）
  const seatIdx = typeof p.seatIndex === 'number' ? p.seatIndex : game.players.findIndex((x) => x.id === p.id);
  const centerSeat = (n - 1) / 2;
  const orderDecay = Math.max(0.2, 1 - (turn - 1) / 18);
  bonus += (centerSeat - seatIdx) * 0.095 * orderDecay;

  // 初期配置中は手番順補正のみ
  if (game.phase === 'setup_settlement' || game.phase === 'setup_road') {
    return bonus;
  }

  // 2. 盗賊ブロックの直接インパクト（6/8の都市などを塞がれた瞬間にしっかり勝率が下がる）
  if ((f.blockedPips || 0) > 0) {
    bonus -= f.blockedPips * 0.055;
  }

  // 3. 今すぐ建設できる手札ポテンシャル（ダイスで揃った瞬間に勝率が上がる＆奪われると下がる！）
  const isMyMain = game.currentPlayer && game.currentPlayer()?.id === p.id && game.phase === 'main';
  const handLimit = isCk ? 7 + (p.cityWalls || 0) * 2 : 7;
  const overBurst = f.handTotal > handLimit;
  const actMult = isMyMain ? 1.0 : (overBurst ? 0.45 : 0.68);

  const res = p.resources || {};
  // 都市建設可能（麦2・鉄3 ＋ 開拓地あり ＋ 都市コマ残あり）
  if ((res.wheat || 0) >= 2 && (res.ore || 0) >= 3 && (f.settlements || 0) > 0 && (p.citiesLeft || 0) > 0) {
    bonus += 1.55 * actMult;
  }
  // 開拓地建設可能（木1・煉1・羊1・麦1 ＋ 建設可能頂点あり）
  if ((res.wood || 0) >= 1 && (res.brick || 0) >= 1 && (res.sheep || 0) >= 1 && (res.wheat || 0) >= 1 && (p.settlementsLeft || 0) > 0) {
    const canSettle = typeof game.getValidSettlements === 'function' ? game.getValidSettlements(p.id).length > 0 : true;
    if (canSettle) bonus += 0.95 * actMult;
  }
  // 騎士カタン：都市開発（特にLv3能力・Lv4メトロポリス）が今すぐ可能な交易品手札
  if (isCk && (f.cities || 0) > 0 && p.commodities && p.cityTracks) {
    const trackComm = [['science', 'paper'], ['trade', 'cloth'], ['politics', 'coin']];
    for (const [tk, cm] of trackComm) {
      const lv = p.cityTracks[tk] || 0;
      if (lv < 5 && (p.commodities[cm] || 0) >= lv + 1) {
        if (lv + 1 >= 4) bonus += 0.85 * actMult;      // メトロポリス圏
        else if (lv + 1 === 3) bonus += 0.45 * actMult; // Lv3特殊能力
        else bonus += 0.22 * actMult;
      }
    }
  }

  // 5. 航海者版（Seafarers）専用特徴量ブースト（金鉱・新島リーチ・新島ボーナス・船展開・霧探索）
  if (game.isSeafarers) {
    bonus += (f.sfGoldPips || 0) * 0.14;
    bonus += (f.sfIslandBonusVP || 0) * 0.22;
    bonus += (f.sfNewIslandReach || 0) * 0.55;
    bonus += Math.min(f.sfShipCount || 0, 8) * 0.08;
    bonus += (f.sfFogReach || 0) * 0.12;
    bonus += Math.min(f.sfCoastSettlements || 0, 3) * 0.10;
  }

  // 4. 発展カード・進歩カードの「内容別」評価（中身が見えている本人＆試合終了後のみ詳細評価、他家の伏せカードは平均値）
  if (!isCk && Array.isArray(p.devCards)) {
    const unplayed = p.devCards.filter((c) => !c.played);
    if (canSeeSecret) {
      const armyBest = game.largestArmyBest || 2;
      const roadBest = game.longestRoadBest || 4;
      for (const c of unplayed) {
        if (c.type === 'monopoly') {
          // 他全員が持つ最多資源の総枚数に応じて評価（独占の爆発力！）
          let maxSteal = 0;
          for (const r of RESOURCES) {
            let sumOpp = 0;
            for (const op of game.players) {
              if (op.id !== p.id) sumOpp += (op.resources?.[r] || 0);
            }
            if (sumOpp > maxSteal) maxSteal = sumOpp;
          }
          bonus += Math.min(1.05, 0.30 + maxSteal * 0.11);
        } else if (c.type === 'road_building') {
          const canGrabLR = (p.longestRoadLength || 0) + 2 > roadBest && game.longestRoadHolder !== p.id;
          bonus += canGrabLR ? 0.80 : 0.45;
        } else if (c.type === 'year_of_plenty') {
          bonus += 0.42;
        } else if (c.type === 'knight') {
          const nearArmy = (p.knightsPlayed || 0) + 1 > armyBest && game.largestArmyHolder !== p.id;
          bonus += nearArmy ? 0.55 : 0.20;
        }
        // vp はすでに f.vp に +1 として計上済み
      }
    } else {
      // 相手の伏せカードは秘密を漏らさないよう平均期待値で評価
      bonus += unplayed.length * 0.28;
    }
  } else if (isCk && Array.isArray(p.progressCards)) {
    if (canSeeSecret) {
      const PROG_VAL = {
        alchemist: 0.58, resource_monopoly: 0.62, master_merchant: 0.60,
        road_network: 0.52, crane: 0.50, bishop: 0.42, deserter: 0.45,
        diplomat: 0.38, merchant_fleet: 0.38, irrigation: 0.36, mining: 0.36,
        warlord: 0.35, inventor: 0.28, spy: 0.28, trade_monopoly: 0.28,
      };
      for (const c of p.progressCards) {
        bonus += PROG_VAL[c.type] || 0.25;
      }
    } else {
      bonus += p.progressCards.length * 0.35;
    }
  }

  return bonus;
}

// 全プレイヤーの勝利確率分布 { [playerId]: 0.0 〜 1.0 } を Softmax で算出（合計 = 1.0）
// Linear + 2層MLP の残差ニューラルネットワークで特徴量間の非線形相互作用まで評価する
function predictWinProbs(game, weights = DEFAULT_VALUE_WEIGHTS, observerId = null, mlpOverride = undefined) {
  if (game.phase === 'finished' && game.winnerId) {
    const out = {};
    for (const p of game.players) out[p.id] = p.id === game.winnerId ? 1.0 : 0.0;
    return out;
  }

  // 先手決めサイコロ中は全員完全均等（4人なら25%ずつ）
  if (game.phase === 'order_roll') {
    const eq = 1 / (game.players.length || 4);
    const out = {};
    for (const p of game.players) out[p.id] = eq;
    return out;
  }

  const isCk = (game.isCk || game.mode === 'ck' || game.mode === 'ck_seafarers');
  const winTarget = game.winningVP || (isCk ? 13 : 10);
  const useWeights = (isCk && GLOBAL_CK_WEIGHTS && (weights === DEFAULT_VALUE_WEIGHTS || mlpOverride === undefined))
    ? GLOBAL_CK_WEIGHTS
    : (isCk ? { ...DEFAULT_CK_VALUE_WEIGHTS, ...weights } : weights);
  const mlp = mlpOverride !== undefined ? mlpOverride : (isCk && GLOBAL_CK_MLP ? GLOBAL_CK_MLP : GLOBAL_MLP);
  const useFeatureList = isCk ? CK_FEATURE_NAMES : FEATURE_NAMES;
  const mlpDim = mlp && mlp.W1 && mlp.W1[0] ? mlp.W1[0].length : 0;
  const mlpFeatureList = mlpDim === CK_FEATURE_NAMES.length
    ? CK_FEATURE_NAMES
    : (mlpDim === FEATURE_NAMES.length ? FEATURE_NAMES : null);

  const rawMap = {};
  for (const p of game.players) {
    rawMap[p.id] = extractPlayerFeatures(game, p, observerId);
  }
  const isSetup = game.phase === 'setup_settlement' || game.phase === 'setup_road';
  const featMap = isSetup ? applySetupCompensation(game, rawMap) : rawMap;

  const logits = game.players.map((p) => {
    const f = featMap[p.id];
    if (!isSetup && f.vp >= winTarget) return { id: p.id, z: 30 };
    const zLin = dot(f, useWeights, useFeatureList);
    const zNn = (mlp && mlpFeatureList) ? mlpForward(featuresToVec(f, mlpFeatureList), mlp) : 0;
    const zDyn = computeDynamicLogitBonus(game, p, f, observerId);
    return { id: p.id, z: zLin + zNn + zDyn };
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
  CK_EXTRA_FEATURES,
  CK_FEATURE_NAMES,
  FEATURE_SCALES,
  DEFAULT_VALUE_WEIGHTS,
  DEFAULT_CK_VALUE_WEIGHTS,
  extractPlayerFeatures,
  featuresToVec,
  mlpForward,
  setGlobalMlp,
  setGlobalCkModel,
  predictWinProbs,
};
