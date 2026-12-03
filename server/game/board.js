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

  const desertHex = hexes.find((h) => h.terrain === 'desert');

  return {
    hexSize: HEX_SIZE,
    hexes,
    vertices,
    edges,
    harbors,
    robberHexId: desertHex ? desertHex.id : 0,
  };
}

module.exports = { generateBoard, HEX_SIZE };
