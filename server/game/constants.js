// カタン公式ルール定数（https://catan.jp/guide/ 準拠）

const RESOURCES = ['wood', 'brick', 'sheep', 'wheat', 'ore'];

const RESOURCE_META = {
  wood:  { name: '木材', icon: '🌲', color: '#2d6a4f' },
  brick: { name: 'レンガ', icon: '🧱', color: '#bc4749' },
  sheep: { name: '羊毛', icon: '🐑', color: '#74c69d' },
  wheat: { name: '小麦', icon: '🌾', color: '#e9c46a' },
  ore:   { name: '鉄鉱石', icon: '⛰️', color: '#6c757d' },
};

const TERRAIN_DISTRIBUTION = [
  'wood', 'wood', 'wood', 'wood',
  'brick', 'brick', 'brick',
  'sheep', 'sheep', 'sheep', 'sheep',
  'wheat', 'wheat', 'wheat', 'wheat',
  'ore', 'ore', 'ore',
  'desert',
];

const NUMBER_TOKENS = [
  2, 3, 3, 4, 4, 5, 5, 6, 6, 8, 8, 9, 9, 10, 10, 11, 11, 12,
];

// 2d6 の出目の組み合わせ数（全36通り）
const DICE_PIPS = {
  2: 1, 3: 2, 4: 3, 5: 4, 6: 5,
  7: 6,
  8: 5, 9: 4, 10: 3, 11: 2, 12: 1,
};

const HARBOR_TYPES = [
  'any', 'any', 'any', 'any',
  'wood', 'brick', 'sheep', 'wheat', 'ore',
];

const BUILD_COSTS = {
  road:       { wood: 1, brick: 1, sheep: 0, wheat: 0, ore: 0 },
  settlement: { wood: 1, brick: 1, sheep: 1, wheat: 1, ore: 0 },
  city:       { wood: 0, brick: 0, sheep: 0, wheat: 2, ore: 3 },
  devCard:    { wood: 0, brick: 0, sheep: 1, wheat: 1, ore: 1 },
};

const PIECE_LIMITS = {
  road: 15,
  settlement: 5,
  city: 4,
};

const DEV_CARD_DECK = [
  ...Array(14).fill('knight'),
  ...Array(5).fill('vp'),
  ...Array(2).fill('road_building'),
  ...Array(2).fill('year_of_plenty'),
  ...Array(2).fill('monopoly'),
];

const DEV_CARD_META = {
  knight:         { name: '騎士', icon: '⚔️', desc: '盗賊を移動させ、隣接する相手から資源を1枚奪う（3枚以上で最大騎士力＋2点）' },
  vp:             { name: '勝利点', icon: '🏆', desc: '秘密の勝利点＋1点（10点到達時に公開）' },
  road_building:  { name: '街道建設', icon: '🛤️', desc: '無料で街道を2本建設できる' },
  year_of_plenty: { name: '収穫', icon: '🎁', desc: '銀行から好きな資源を2枚獲得する' },
  monopoly:       { name: '独占', icon: '👑', desc: '指定した資源1種類を全プレイヤーからすべて奪う' },
};

const PLAYER_COLORS = [
  { id: 'red',    name: '赤', hex: '#dc2626', light: '#fee2e2', stroke: '#ffffff' },
  { id: 'blue',   name: '青', hex: '#1d4ed8', light: '#dbeafe', stroke: '#ffffff' },
  { id: 'orange', name: '黄橙', hex: '#f59e0b', light: '#fef3c7', stroke: '#1e293b' },
  { id: 'white',  name: '白', hex: '#f8fafc', light: '#e2e8f0', stroke: '#0f172a' },
];

const WINNING_VP = 10;
const BANK_INITIAL_COUNT = 19;

module.exports = {
  RESOURCES,
  RESOURCE_META,
  TERRAIN_DISTRIBUTION,
  NUMBER_TOKENS,
  DICE_PIPS,
  HARBOR_TYPES,
  BUILD_COSTS,
  PIECE_LIMITS,
  DEV_CARD_DECK,
  DEV_CARD_META,
  PLAYER_COLORS,
  WINNING_VP,
  BANK_INITIAL_COUNT,
};
