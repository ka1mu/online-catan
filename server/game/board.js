// 19ヘクス・54頂点・72辺・9港のカタン盤面ジェネレーター
const { TERRAIN_DISTRIBUTION, NUMBER_TOKENS, HARBOR_TYPES } = require('./constants');

const HEX_SIZE = 58;
const SQRT3 = Math.sqrt(3);

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function axialToPixel(q, r, size = HEX_SIZE) {
  const x = size * SQRT3 * (q + r / 2);
  const y = size * 1.5 * r;
  return { x, y };
}

function hexKey(q, r) {
  return `${q},${r}`;
}

function pointKey(x, y) {
  return `${Math.round(x * 10)},${Math.round(y * 10)}`;
}

const AXIAL_DIRS = [
  [1, 0], [1, -1], [0, -1],
  [-1, 0], [-1, 1], [0, 1],
];

function generateBoard(options = {}) {
  if (options?.seafarers) {
    return generateSeafarersBoard(options);
  }
  const centerDesert = !!options?.centerDesert;
  // 1. 19枚のヘクス座標（半径2の六角形）
  const coords = [];
  for (let r = -2; r <= 2; r++) {
    const q1 = Math.max(-2, -r - 2);
    const q2 = Math.min(2, -r + 2);
    for (let q = q1; q <= q2; q++) {
      coords.push({ q, r });
    }
  }

  // 2. 地形配置（centerDesert === true のときは中央 (q=0, r=0) に砂漠を固定）
  let terrains;
  if (centerDesert) {
    const others = [];
    let removedDesert = false;
    for (const t of TERRAIN_DISTRIBUTION) {
      if (t === 'desert' && !removedDesert) {
        removedDesert = true;
      } else {
        others.push(t);
      }
    }
    const shuffledOthers = shuffle(others);
    let oi = 0;
    terrains = coords.map((c) => (c.q === 0 && c.r === 0 ? 'desert' : shuffledOthers[oi++]));
  } else {
    terrains = shuffle(TERRAIN_DISTRIBUTION);
  }
  const hexes = coords.map((c, idx) => {
    const { x, y } = axialToPixel(c.q, c.r);
    return {
      id: idx,
      q: c.q,
      r: c.r,
      x: Math.round(x * 100) / 100,
      y: Math.round(y * 100) / 100,
      terrain: terrains[idx],
      number: null,
      vertexIds: [],
      edgeIds: [],
    };
  });

  const coordToHex = new Map(hexes.map((h) => [hexKey(h.q, h.r), h]));

  // 3. 数字チップ配置（6と8が隣接しないように配置）
  const nonDesertHexes = hexes.filter((h) => h.terrain !== 'desert');
  let validNumbers = false;
  for (let attempt = 0; attempt < 500; attempt++) {
    const nums = shuffle(NUMBER_TOKENS);
    nonDesertHexes.forEach((h, i) => {
      h.number = nums[i];
    });
    let conflict = false;
    for (const h of nonDesertHexes) {
      if (h.number === 6 || h.number === 8) {
        for (const [dq, dr] of AXIAL_DIRS) {
          const nb = coordToHex.get(hexKey(h.q + dq, h.r + dr));
          if (nb && (nb.number === 6 || nb.number === 8)) {
            conflict = true;
            break;
          }
        }
      }
      if (conflict) break;
    }
    if (!conflict) {
      validNumbers = true;
      break;
    }
  }
  if (!validNumbers) {
    // フォールバック（確率的にほぼ到達しない）
    nonDesertHexes.forEach((h, i) => {
      h.number = NUMBER_TOKENS[i];
    });
  }

  // 4. 頂点(54)と辺(72)の生成
  const vertexMap = new Map();
  const vertices = [];
  const edgeMap = new Map();
  const edges = [];

  for (const hex of hexes) {
    const corners = [];
    for (let i = 0; i < 6; i++) {
      // pointy-top: angles 30, 90, 150, 210, 270, 330 deg
      const angle = (Math.PI / 180) * (60 * i - 30);
      const vx = hex.x + HEX_SIZE * Math.cos(angle);
      const vy = hex.y + HEX_SIZE * Math.sin(angle);
      const key = pointKey(vx, vy);
      let v = vertexMap.get(key);
      if (!v) {
        v = {
          id: vertices.length,
          x: Math.round(vx * 100) / 100,
          y: Math.round(vy * 100) / 100,
          hexIds: [],
          edgeIds: [],
          adjVertices: [],
          harbor: null,
          owner: null,
          building: null, // 'settlement' | 'city'
        };
        vertexMap.set(key, v);
        vertices.push(v);
      }
      if (!v.hexIds.includes(hex.id)) v.hexIds.push(hex.id);
      corners.push(v);
    }
    hex.vertexIds = corners.map((v) => v.id);

    for (let i = 0; i < 6; i++) {
      const v1 = corners[i];
      const v2 = corners[(i + 1) % 6];
      const a = Math.min(v1.id, v2.id);
      const b = Math.max(v1.id, v2.id);
      const eKey = `${a}-${b}`;
      let e = edgeMap.get(eKey);
      if (!e) {
        e = {
          id: edges.length,
          v1: a,
          v2: b,
          x1: vertices[a].x,
          y1: vertices[a].y,
          x2: vertices[b].x,
          y2: vertices[b].y,
          hexIds: [],
          owner: null,
        };
        edgeMap.set(eKey, e);
        edges.push(e);

        vertices[a].edgeIds.push(e.id);
        vertices[b].edgeIds.push(e.id);
        if (!vertices[a].adjVertices.includes(b)) vertices[a].adjVertices.push(b);
        if (!vertices[b].adjVertices.includes(a)) vertices[b].adjVertices.push(a);
      }
      if (!e.hexIds.includes(hex.id)) e.hexIds.push(hex.id);
      if (!hex.edgeIds.includes(e.id)) hex.edgeIds.push(e.id);
    }
  }

  // 5. 9つの港（沿岸の辺30本を時計回りに並べ、均等間隔で9本に配置）
  const coastalEdges = edges
    .filter((e) => e.hexIds.length === 1)
    .map((e) => {
      const mx = (e.x1 + e.x2) / 2;
      const my = (e.y1 + e.y2) / 2;
      return { edge: e, angle: Math.atan2(my, mx), mx, my };
    })
    .sort((a, b) => a.angle - b.angle);

  // 30本の沿岸辺から間隔を空けて9本を選択（頂点が被らないように）
  const harborIndices = [0, 3, 7, 10, 13, 17, 20, 23, 27];
  const harborTypes = shuffle(HARBOR_TYPES);
  const harbors = [];

  harborIndices.forEach((cIdx, hIdx) => {
    const item = coastalEdges[cIdx % coastalEdges.length];
    const e = item.edge;
    const type = harborTypes[hIdx];
    const ratio = type === 'any' ? 3 : 2;
    // 外側（海側）にオフセットした港アイコン位置（接続線が丸に隠れない距離）
    const dist = Math.hypot(item.mx, item.my) || 1;
    const ox = item.mx + (item.mx / dist) * 48;
    const oy = item.my + (item.my / dist) * 48;

    const harbor = {
      id: hIdx,
      type, // 'any' | 'wood' | 'brick' | 'sheep' | 'wheat' | 'ore'
      ratio,
      edgeId: e.id,
      v1: e.v1,
      v2: e.v2,
      x: Math.round(ox * 100) / 100,
      y: Math.round(oy * 100) / 100,
    };
    harbors.push(harbor);
    vertices[e.v1].harbor = { type, ratio };
    vertices[e.v2].harbor = { type, ratio };
  });

  // 標準マップでも航海者版互換プロパティを付与
  for (const h of hexes) h.islandId = 0;
  for (const v of vertices) {
    v.isLand = true;
    v.islandIds = [0];
  }
  for (const e of edges) {
    e.isLand = true;
    e.isSea = false;
    e.isCoast = false;
    e.type = null; // 'road' | 'ship'
    e.builtTurn = -1;
  }

  const desertHex = hexes.find((h) => h.terrain === 'desert');

  return {
    hexSize: HEX_SIZE,
    isSeafarers: false,
    hexes,
    vertices,
    edges,
    harbors,
    robberHexId: desertHex ? desertHex.id : 0,
    pirateHexId: null,
  };
}

const SEAFARERS_SCENARIOS = [
  { id: 'new_shores', icon: '🏝️', name: '新天地へ' },
  { id: 'four_islands', icon: '⛵', name: '四つの島' },
  { id: 'through_desert', icon: '🏜️', name: '砂漠を越えて' },
  { id: 'fog_islands', icon: '🌫️', name: '霧の島' },
  { id: 'forgotten_tribe', icon: '🗿', name: '忘却の部族' },
  { id: 'cloth_for_catan', icon: '🧵', name: 'カタンの布' },
  { id: 'pirate_islands', icon: '☠️', name: '海賊の島' },
  { id: 'new_world', icon: '🌍', name: '新世界（ランダム）' },
];

function assignNumbersNo68Adj(hexes, coordToHex, tokens) {
  let valid = false;
  const pool = tokens.slice(0, hexes.length);
  for (let attempt = 0; attempt < 600; attempt++) {
    const nums = shuffle(pool);
    hexes.forEach((h, i) => { h.number = nums[i]; });
    let conflict = false;
    for (const h of hexes) {
      if (h.number === 6 || h.number === 8) {
        for (const [dq, dr] of AXIAL_DIRS) {
          const nb = coordToHex.get(hexKey(h.q + dq, h.r + dr));
          if (nb && (nb.number === 6 || nb.number === 8)) {
            conflict = true;
            break;
          }
        }
      }
      if (conflict) break;
    }
    if (!conflict) { valid = true; break; }
  }
  if (!valid) {
    hexes.forEach((h, i) => { h.number = pool[i]; });
  }
}

// 航海者版（Seafarers）公式シナリオ8マップ（半径3＝37ヘクス）
function generateSeafarersBoard(options = {}) {
  const SF_HEX_SIZE = 44;
  const validScenarios = ['new_shores', 'four_islands', 'through_desert', 'fog_islands', 'forgotten_tribe', 'cloth_for_catan', 'pirate_islands', 'new_world'];
  const scenario = validScenarios.includes(options?.seafarersScenario) ? options.seafarersScenario : 'new_shores';

  const coords = [];
  for (let r = -3; r <= 3; r++) {
    const q1 = Math.max(-3, -r - 3);
    const q2 = Math.min(3, -r + 3);
    for (let q = q1; q <= q2; q++) {
      coords.push({ q, r });
    }
  }

  let hexes;
  let numberTokens;
  let harborIslandFilter = (h) => h.islandId === 0;

  if (scenario === 'four_islands') {
    // ② 四つの島（The Four Islands）：四隅に完全分離された4島（各5ヘクス＝計20ヘクス＋海17ヘクス）
    const isl0 = new Set(['-1,-2', '0,-3', '1,-3', '0,-2', '1,-2']); // 北島
    const isl1 = new Set(['3,-3', '3,-2', '2,-1', '3,-1', '2,0']);   // 東島
    const isl2 = new Set(['-1,3', '0,3', '-1,2', '0,2', '1,2']);     // 南島
    const isl3 = new Set(['-3,1', '-3,2', '-3,3', '-2,1', '-2,0']);  // 西島
    const t0 = shuffle(['wood', 'brick', 'sheep', 'wheat', 'ore']);
    const t1 = shuffle(['wood', 'brick', 'sheep', 'wheat', 'gold']);
    const t2 = shuffle(['wood', 'brick', 'sheep', 'wheat', 'ore']);
    const t3 = shuffle(['wood', 'brick', 'sheep', 'wheat', 'gold']);
    let i0 = 0, i1 = 0, i2 = 0, i3 = 0;
    hexes = coords.map((c, idx) => {
      const k = hexKey(c.q, c.r);
      const { x, y } = axialToPixel(c.q, c.r, SF_HEX_SIZE);
      let terrain = 'sea', islandId = -1;
      if (isl0.has(k)) { islandId = 0; terrain = t0[i0++]; }
      else if (isl1.has(k)) { islandId = 1; terrain = t1[i1++]; }
      else if (isl2.has(k)) { islandId = 2; terrain = t2[i2++]; }
      else if (isl3.has(k)) { islandId = 3; terrain = t3[i3++]; }
      return { id: idx, q: c.q, r: c.r, x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, terrain, islandId, number: null, vertexIds: [], edgeIds: [] };
    });
    numberTokens = [2, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 8, 8, 9, 9, 9, 10, 10, 11, 12];
    harborIslandFilter = (h) => h.islandId >= 0;
  } else if (scenario === 'through_desert') {
    // ③ 砂漠を越えて（Through the Desert）：南西本島(12)＋中央砂漠帯(3)＋北東外地(5,金鉱1)＋南東黄金小島(3,金鉱1)
    const mainKeys = new Set([
      '-3,1', '-3,2', '-3,3',
      '-2,0', '-2,1', '-2,2', '-2,3',
      '-1,0', '-1,1', '-1,2',
      '0,0', '0,1',
    ]);
    const desertBandKeys = new Set(['-1,-1', '0,-1', '1,-1']);
    const northForeignKeys = new Set(['-1,-2', '0,-2', '1,-2', '0,-3', '1,-3']);
    const eastIslandKeys = new Set(['2,1', '3,0', '2,0']);
    const mainT = shuffle(['wood', 'wood', 'wood', 'brick', 'brick', 'sheep', 'sheep', 'sheep', 'wheat', 'wheat', 'ore', 'ore']);
    const northT = shuffle(['gold', 'wood', 'brick', 'wheat', 'ore']);
    const eastT = shuffle(['gold', 'ore', 'sheep']);
    let mi = 0, ni = 0, ei = 0;
    hexes = coords.map((c, idx) => {
      const k = hexKey(c.q, c.r);
      const { x, y } = axialToPixel(c.q, c.r, SF_HEX_SIZE);
      let terrain = 'sea', islandId = -1;
      if (mainKeys.has(k)) { islandId = 0; terrain = mainT[mi++]; }
      else if (desertBandKeys.has(k)) { islandId = 0; terrain = 'desert'; }
      else if (northForeignKeys.has(k)) { islandId = 1; terrain = northT[ni++]; }
      else if (eastIslandKeys.has(k)) { islandId = 2; terrain = eastT[ei++]; }
      return { id: idx, q: c.q, r: c.r, x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, terrain, islandId, number: null, vertexIds: [], edgeIds: [] };
    });
    numberTokens = [2, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 8, 8, 9, 9, 9, 10, 10, 11, 12];
    harborIslandFilter = (h) => h.islandId === 0 || h.islandId === 1;
  } else if (scenario === 'fog_islands') {
    // ④ 霧の島（The Fog Islands）：北西島(7)＋南東島(7)が公開、中央の帯(11)が未開の霧タイル（探索で公開！）
    const nwIsland = new Set(['-3,0', '-2,-1', '-2,0', '-1,-2', '-1,-1', '0,-2', '0,-3']);
    const seIsland = new Set(['3,0', '2,1', '2,0', '1,2', '1,1', '0,2', '0,3']);
    const fogKeys = new Set([
      '-2,2', '-1,1', '-1,2',
      '0,-1', '0,0', '0,1',
      '1,-2', '1,-1', '1,0',
      '2,-2', '2,-1',
    ]);
    const nwT = shuffle(['wood', 'wood', 'brick', 'sheep', 'wheat', 'wheat', 'ore']);
    const seT = shuffle(['wood', 'brick', 'brick', 'sheep', 'sheep', 'wheat', 'ore']);
    const fogHiddenPool = shuffle(['gold', 'gold', 'wood', 'brick', 'sheep', 'wheat', 'ore', 'ore', 'sea', 'sea', 'sea']);
    const fogNums = shuffle([3, 4, 5, 6, 8, 9, 10, 11]);
    let nwi = 0, sei = 0, fi = 0, fni = 0;
    hexes = coords.map((c, idx) => {
      const k = hexKey(c.q, c.r);
      const { x, y } = axialToPixel(c.q, c.r, SF_HEX_SIZE);
      let terrain = 'sea', islandId = -1, fog = false, hiddenTerrain = null, hiddenNumber = null;
      if (nwIsland.has(k)) { islandId = 0; terrain = nwT[nwi++]; }
      else if (seIsland.has(k)) { islandId = 1; terrain = seT[sei++]; }
      else if (fogKeys.has(k)) {
        terrain = 'fog';
        fog = true;
        hiddenTerrain = fogHiddenPool[fi++];
        hiddenNumber = hiddenTerrain === 'sea' ? null : fogNums[fni++];
        islandId = hiddenTerrain === 'sea' ? -1 : 2;
      }
      return {
        id: idx, q: c.q, r: c.r,
        x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100,
        terrain, islandId, number: null,
        fog, hiddenTerrain, hiddenNumber,
        vertexIds: [], edgeIds: [],
      };
    });
    numberTokens = [3, 3, 4, 4, 5, 5, 6, 8, 9, 9, 10, 10, 11, 12];
    harborIslandFilter = (h) => h.islandId === 0 || h.islandId === 1;
  } else if (scenario === 'forgotten_tribe') {
    // ⑤ 忘却の部族（The Forgotten Tribe）：中央を横切る細長い本島(12)＋外周に4つの部族小島(各2＝計8、金鉱2)
    const mainKeys = new Set([
      '-3,1', '-2,1', '-1,1', '0,0', '1,0', '2,-1',
      '-2,0', '-1,0', '0,-1', '1,-1', '-1,2', '0,1',
    ]);
    const t1 = new Set(['0,-3', '1,-3']);   // 北の部族島
    const t2 = new Set(['3,-3', '3,-2']);   // 北東の部族島
    const t3 = new Set(['2,1', '3,0']);     // 南東の部族島
    const t4 = new Set(['-3,3', '-2,3']);   // 南西の部族島
    const mainT = shuffle(['wood', 'wood', 'wood', 'brick', 'brick', 'sheep', 'sheep', 'sheep', 'wheat', 'wheat', 'ore', 'desert']);
    const tr1 = shuffle(['gold', 'ore']);
    const tr2 = shuffle(['wheat', 'sheep']);
    const tr3 = shuffle(['gold', 'wood']);
    const tr4 = shuffle(['ore', 'brick']);
    let mi = 0, a1 = 0, a2 = 0, a3 = 0, a4 = 0;
    hexes = coords.map((c, idx) => {
      const k = hexKey(c.q, c.r);
      const { x, y } = axialToPixel(c.q, c.r, SF_HEX_SIZE);
      let terrain = 'sea', islandId = -1;
      if (mainKeys.has(k)) { islandId = 0; terrain = mainT[mi++]; }
      else if (t1.has(k)) { islandId = 1; terrain = tr1[a1++]; }
      else if (t2.has(k)) { islandId = 2; terrain = tr2[a2++]; }
      else if (t3.has(k)) { islandId = 3; terrain = tr3[a3++]; }
      else if (t4.has(k)) { islandId = 4; terrain = tr4[a4++]; }
      return { id: idx, q: c.q, r: c.r, x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, terrain, islandId, number: null, vertexIds: [], edgeIds: [] };
    });
    numberTokens = [2, 3, 3, 4, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12];
    harborIslandFilter = (h) => h.islandId === 0;
  } else if (scenario === 'cloth_for_catan') {
    // ⑥ カタンの布（Cloth for Catan）：東西の2大本島(各8＝16)＋中央海峡に浮かぶ交易小島2つ(各2＝4、金鉱2)
    const westKeys = new Set(['-3,0', '-3,1', '-3,2', '-3,3', '-2,-1', '-2,0', '-2,1', '-2,2']);
    const eastKeys = new Set(['3,-3', '3,-2', '3,-1', '3,0', '2,-2', '2,-1', '2,0', '2,1']);
    const midNorth = new Set(['0,-3', '0,-2']);
    const midSouth = new Set(['0,2', '0,3']);
    const westT = shuffle(['wood', 'wood', 'brick', 'brick', 'sheep', 'wheat', 'wheat', 'ore']);
    const eastT = shuffle(['wood', 'brick', 'sheep', 'sheep', 'wheat', 'ore', 'ore', 'desert']);
    const mnT = shuffle(['gold', 'sheep']);
    const msT = shuffle(['gold', 'wheat']);
    let wi = 0, ei = 0, mni = 0, msi = 0;
    hexes = coords.map((c, idx) => {
      const k = hexKey(c.q, c.r);
      const { x, y } = axialToPixel(c.q, c.r, SF_HEX_SIZE);
      let terrain = 'sea', islandId = -1;
      if (westKeys.has(k)) { islandId = 0; terrain = westT[wi++]; }
      else if (eastKeys.has(k)) { islandId = 1; terrain = eastT[ei++]; }
      else if (midNorth.has(k)) { islandId = 2; terrain = mnT[mni++]; }
      else if (midSouth.has(k)) { islandId = 3; terrain = msT[msi++]; }
      return { id: idx, q: c.q, r: c.r, x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, terrain, islandId, number: null, vertexIds: [], edgeIds: [] };
    });
    numberTokens = [2, 3, 3, 4, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12];
    harborIslandFilter = (h) => h.islandId === 0 || h.islandId === 1;
  } else if (scenario === 'pirate_islands') {
    // ⑦ 海賊の島（The Pirate Islands）：西の縦長本島(12)＋東の海賊諸島3島(計9、金鉱3・鉄多め)
    const mainKeys = new Set([
      '-3,0', '-3,1', '-3,2', '-3,3',
      '-2,-1', '-2,0', '-2,1', '-2,2',
      '-1,-2', '-1,-1', '-1,0', '-1,1',
    ]);
    const p1 = new Set(['1,-3', '2,-3', '2,-2']);   // 北東海賊島
    const p2 = new Set(['2,0', '3,-1', '3,0']);     // 東海賊島
    const p3 = new Set(['0,2', '1,2', '0,3']);      // 南海賊島
    const mainT = shuffle(['wood', 'wood', 'wood', 'brick', 'brick', 'brick', 'sheep', 'sheep', 'wheat', 'wheat', 'ore', 'desert']);
    const pt1 = shuffle(['gold', 'ore', 'wheat']);
    const pt2 = shuffle(['gold', 'ore', 'sheep']);
    const pt3 = shuffle(['gold', 'wood', 'ore']);
    let mi = 0, b1 = 0, b2 = 0, b3 = 0;
    hexes = coords.map((c, idx) => {
      const k = hexKey(c.q, c.r);
      const { x, y } = axialToPixel(c.q, c.r, SF_HEX_SIZE);
      let terrain = 'sea', islandId = -1;
      if (mainKeys.has(k)) { islandId = 0; terrain = mainT[mi++]; }
      else if (p1.has(k)) { islandId = 1; terrain = pt1[b1++]; }
      else if (p2.has(k)) { islandId = 2; terrain = pt2[b2++]; }
      else if (p3.has(k)) { islandId = 3; terrain = pt3[b3++]; }
      return { id: idx, q: c.q, r: c.r, x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, terrain, islandId, number: null, vertexIds: [], edgeIds: [] };
    });
    numberTokens = [2, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12];
    harborIslandFilter = (h) => h.islandId === 0;
  } else if (scenario === 'new_world') {
    // ⑧ 新世界（New World）：毎回島の形がランダムに生成される可変諸島マップ（陸20＋霧4＋海13、BFSで島ID自動判定）
    const pool = shuffle([
      'wood', 'wood', 'wood', 'wood',
      'brick', 'brick', 'brick',
      'sheep', 'sheep', 'sheep', 'sheep',
      'wheat', 'wheat', 'wheat', 'wheat',
      'ore', 'ore', 'ore',
      'gold', 'gold',
      'fog', 'fog', 'fog', 'fog',
      'sea', 'sea', 'sea', 'sea', 'sea', 'sea', 'sea', 'sea', 'sea', 'sea', 'sea', 'sea', 'sea',
    ]);
    const fogHidden = shuffle(['gold', 'ore', 'wheat', 'sea']);
    const fogNums = shuffle([4, 5, 9, 10]);
    let fi = 0, fni = 0;
    hexes = coords.map((c, idx) => {
      const { x, y } = axialToPixel(c.q, c.r, SF_HEX_SIZE);
      const t = pool[idx];
      let fog = false, hiddenTerrain = null, hiddenNumber = null;
      if (t === 'fog') {
        fog = true;
        hiddenTerrain = fogHidden[fi++];
        hiddenNumber = hiddenTerrain === 'sea' ? null : fogNums[fni++];
      }
      return {
        id: idx, q: c.q, r: c.r,
        x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100,
        terrain: t, islandId: -1, number: null,
        fog, hiddenTerrain, hiddenNumber,
        vertexIds: [], edgeIds: [],
      };
    });
    // BFSで連結した公開陸地に自動で islandId (0, 1, 2, ...) を割り当て
    const cmap = new Map(hexes.map((h) => [hexKey(h.q, h.r), h]));
    let nextIsl = 0;
    for (const h of hexes) {
      if (h.terrain === 'sea' || h.terrain === 'fog' || h.islandId >= 0) continue;
      const q = [h];
      h.islandId = nextIsl;
      while (q.length > 0) {
        const cur = q.shift();
        for (const [dq, dr] of AXIAL_DIRS) {
          const nb = cmap.get(hexKey(cur.q + dq, cur.r + dr));
          if (nb && nb.terrain !== 'sea' && nb.terrain !== 'fog' && nb.islandId < 0) {
            nb.islandId = nextIsl;
            q.push(nb);
          }
        }
      }
      nextIsl++;
    }
    for (const h of hexes) {
      if (h.fog && h.hiddenTerrain !== 'sea') h.islandId = nextIsl;
    }
    numberTokens = [2, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12];
    harborIslandFilter = (h) => h.islandId >= 0 && !h.fog;
  } else {
    // ① 新天地へ（Heading for New Shores）：本島14＋離れ小島3つ計8＋海15（黄金の川×2）
    const mainIslandKeys = new Set([
      '-3,1', '-3,2',
      '-2,-1', '-2,0', '-2,1', '-2,2',
      '-1,-2', '-1,-1', '-1,0', '-1,1',
      '0,-2', '0,-1', '0,0',
      '1,-2',
    ]);
    const island1Keys = new Set(['3,-3', '3,-2', '2,-3']);
    const island2Keys = new Set(['2,1', '3,0', '1,2']);
    const island3Keys = new Set(['-1,3', '0,3']);

    const mainWithDesert = options?.centerDesert
      ? {
          fixedDesert: '0,0',
          rest: shuffle(['wood', 'wood', 'wood', 'brick', 'brick', 'brick', 'sheep', 'sheep', 'sheep', 'wheat', 'wheat', 'ore', 'ore']),
        }
      : {
          fixedDesert: null,
          rest: shuffle(['wood', 'wood', 'wood', 'brick', 'brick', 'brick', 'sheep', 'sheep', 'sheep', 'wheat', 'wheat', 'ore', 'ore', 'desert']),
        };
    const isl1Terrains = shuffle(['gold', 'ore', 'wheat']);
    const isl2Terrains = shuffle(['gold', 'wood', 'sheep']);
    const isl3Terrains = shuffle(['wheat', 'ore']);

    let mi = 0, i1 = 0, i2 = 0, i3 = 0;
    hexes = coords.map((c, idx) => {
      const k = hexKey(c.q, c.r);
      const { x, y } = axialToPixel(c.q, c.r, SF_HEX_SIZE);
      let terrain = 'sea', islandId = -1;
      if (mainIslandKeys.has(k)) {
        islandId = 0;
        terrain = (mainWithDesert.fixedDesert === k) ? 'desert' : mainWithDesert.rest[mi++];
      } else if (island1Keys.has(k)) { islandId = 1; terrain = isl1Terrains[i1++]; }
      else if (island2Keys.has(k)) { islandId = 2; terrain = isl2Terrains[i2++]; }
      else if (island3Keys.has(k)) { islandId = 3; terrain = isl3Terrains[i3++]; }
      return { id: idx, q: c.q, r: c.r, x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, terrain, islandId, number: null, vertexIds: [], edgeIds: [] };
    });
    numberTokens = [2, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 8, 8, 9, 9, 9, 10, 10, 11, 11, 12];
  }

  const coordToHex = new Map(hexes.map((h) => [hexKey(h.q, h.r), h]));

  // 数字チップ（公開されている陸の生産タイル）6・8隣接禁止
  const landProdHexes = hexes.filter((h) => h.terrain !== 'sea' && h.terrain !== 'desert' && h.terrain !== 'fog');
  assignNumbersNo68Adj(landProdHexes, coordToHex, numberTokens);

  // 頂点と辺の生成
  const vertexMap = new Map();
  const vertices = [];
  const edgeMap = new Map();
  const edges = [];

  for (const hex of hexes) {
    const corners = [];
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 180) * (60 * i - 30);
      const vx = hex.x + SF_HEX_SIZE * Math.cos(angle);
      const vy = hex.y + SF_HEX_SIZE * Math.sin(angle);
      const key = pointKey(vx, vy);
      let v = vertexMap.get(key);
      if (!v) {
        v = {
          id: vertices.length,
          x: Math.round(vx * 100) / 100,
          y: Math.round(vy * 100) / 100,
          hexIds: [],
          edgeIds: [],
          adjVertices: [],
          harbor: null,
          owner: null,
          building: null,
          isLand: false,
          islandIds: [],
        };
        vertexMap.set(key, v);
        vertices.push(v);
      }
      if (!v.hexIds.includes(hex.id)) v.hexIds.push(hex.id);
      if (hex.terrain !== 'sea' && hex.terrain !== 'fog') {
        v.isLand = true;
        if (hex.islandId >= 0 && !v.islandIds.includes(hex.islandId)) v.islandIds.push(hex.islandId);
      }
      corners.push(v);
    }
    hex.vertexIds = corners.map((v) => v.id);

    for (let i = 0; i < 6; i++) {
      const v1 = corners[i];
      const v2 = corners[(i + 1) % 6];
      const a = Math.min(v1.id, v2.id);
      const b = Math.max(v1.id, v2.id);
      const eKey = `${a}-${b}`;
      let e = edgeMap.get(eKey);
      if (!e) {
        e = {
          id: edges.length,
          v1: a,
          v2: b,
          x1: vertices[a].x,
          y1: vertices[a].y,
          x2: vertices[b].x,
          y2: vertices[b].y,
          hexIds: [],
          owner: null,
          type: null, // 'road' | 'ship'
          builtTurn: -1,
          isLand: false,
          isSea: false,
          isCoast: false,
        };
        edgeMap.set(eKey, e);
        edges.push(e);
        vertices[a].edgeIds.push(e.id);
        vertices[b].edgeIds.push(e.id);
        if (!vertices[a].adjVertices.includes(b)) vertices[a].adjVertices.push(b);
        if (!vertices[b].adjVertices.includes(a)) vertices[b].adjVertices.push(a);
      }
      if (!e.hexIds.includes(hex.id)) e.hexIds.push(hex.id);
      if (!hex.edgeIds.includes(e.id)) hex.edgeIds.push(e.id);
    }
  }

  for (const e of edges) {
    const adjTerrains = e.hexIds.map((hid) => hexes[hid].terrain);
    const hasLand = adjTerrains.some((t) => t !== 'sea' && t !== 'fog');
    const hasSea = adjTerrains.some((t) => t === 'sea' || t === 'fog') || e.hexIds.length === 1;
    e.isLand = hasLand;
    e.isSea = hasSea;
    e.isCoast = hasLand && hasSea;
  }

  // 港（対象島の海岸辺のうち、港アイコンが海上に収まり陸・霧ヘクスと重ならない辺から最大9個配置）
  const mainCoastEdges = edges
    .filter((e) => e.isCoast && e.hexIds.some((hid) => harborIslandFilter(hexes[hid])))
    .map((e) => {
      const mx = (e.x1 + e.x2) / 2;
      const my = (e.y1 + e.y2) / 2;
      const landHex = hexes[e.hexIds.find((hid) => harborIslandFilter(hexes[hid]))];
      const dx = mx - landHex.x;
      const dy = my - landHex.y;
      const d = Math.hypot(dx, dy) || 1;
      const ox = mx + (dx / d) * 24;
      const oy = my + (dy / d) * 24;
      const overlapsNonSea = hexes.some((hx) => hx.terrain !== 'sea' && Math.hypot(ox - hx.x, oy - hx.y) < 38);
      return { edge: e, angle: Math.atan2(my, mx), ox, oy, overlapsNonSea };
    })
    .filter((item) => !item.overlapsNonSea)
    .sort((a, b) => a.angle - b.angle);

  const harborTypes = shuffle(HARBOR_TYPES);
  const harbors = [];
  const usedV = new Set();
  const step = Math.max(1, Math.floor(mainCoastEdges.length / 9));
  let hIdx = 0;
  for (let i = 0; i < mainCoastEdges.length && hIdx < 9; i += step) {
    const item = mainCoastEdges[i];
    const e = item.edge;
    if (usedV.has(e.v1) || usedV.has(e.v2)) continue;
    usedV.add(e.v1);
    usedV.add(e.v2);
    const type = harborTypes[hIdx];
    const ratio = type === 'any' ? 3 : 2;
    harbors.push({
      id: hIdx,
      type,
      ratio,
      edgeId: e.id,
      v1: e.v1,
      v2: e.v2,
      x: Math.round(item.ox * 100) / 100,
      y: Math.round(item.oy * 100) / 100,
    });
    vertices[e.v1].harbor = { type, ratio };
    vertices[e.v2].harbor = { type, ratio };
    hIdx++;
  }

  const desertHex = hexes.find((h) => h.terrain === 'desert') || landProdHexes[0];
  const centerSea = coordToHex.get('0,0')?.terrain === 'sea'
    ? coordToHex.get('0,0')
    : (coordToHex.get('1,0')?.terrain === 'sea' ? coordToHex.get('1,0') : hexes.find((h) => h.terrain === 'sea'));

  return {
    hexSize: SF_HEX_SIZE,
    isSeafarers: true,
    seafarersScenario: scenario,
    hexes,
    vertices,
    edges,
    harbors,
    robberHexId: desertHex ? desertHex.id : 0,
    pirateHexId: centerSea ? centerSea.id : null,
  };
}

module.exports = { generateBoard, HEX_SIZE, SEAFARERS_SCENARIOS };
