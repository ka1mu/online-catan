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
const CK_WINNING_VP = 13;
const BANK_INITIAL_COUNT = 19;

// ========== 騎士カタン（都市と騎士 / Cities & Knights）定数 ==========
const COMMODITIES = ['cloth', 'paper', 'coin'];
const ALL_CARDS_CK = [...RESOURCES, ...COMMODITIES];

const COMMODITY_META = {
  cloth: { name: '布', short: '布', icon: '🧣', color: '#ca8a04', track: 'trade',    fromTerrain: 'sheep' },
  paper: { name: '紙', short: '紙', icon: '📜', color: '#15803d', track: 'science',  fromTerrain: 'wood' },
  coin:  { name: '貨幣', short: '貨', icon: '🪙', color: '#1d4ed8', track: 'politics', fromTerrain: 'ore' },
};

const CK_TRACKS = {
  trade:    { id: 'trade',    name: '商業', icon: '🟡', commodity: 'cloth', color: '#eab308', lv3Desc: '商品の銀行貿易が2:1' },
  science:  { id: 'science',  name: '科学', icon: '🟢', commodity: 'paper', color: '#22c55e', lv3Desc: '生産0のターンに好きな資源+1' },
  politics: { id: 'politics', name: '政治', icon: '🔵', commodity: 'coin',  color: '#3b82f6', lv3Desc: '強騎士(Lv3)への昇格解放' },
};

const CK_COSTS = {
  knight:   { sheep: 1, ore: 1 },
  activate: { wheat: 1 },
  promote:  { sheep: 1, ore: 1 },
  cityWall: { brick: 2 },
};

const CK_EVENT_DIE_FACES = ['barbarian', 'barbarian', 'barbarian', 'trade', 'science', 'politics'];
const CK_BARBARIAN_MAX = 7; // 7歩目でカタン島に襲来

const CK_PROGRESS_META = {
  // 商業（黄）
  merchant:          { track: 'trade',    name: '商人',     icon: '🧳', desc: '自分の建物に隣接する資源タイルに商人駒を置く。所有中は＋1VP＆その資源を2:1で銀行交換できる' },
  merchant_fleet:    { track: 'trade',    name: '商船団',   icon: '⛵', desc: '選んだ資源または交易品1種を、このターン中2:1で銀行と交換できる' },
  resource_monopoly: { track: 'trade',    name: '資源独占', icon: '👑', desc: '選んだ資源1種を、他プレイヤー全員から最大2枚ずつ奪う' },
  trade_monopoly:    { track: 'trade',    name: '交易独占', icon: '💰', desc: '選んだ交易品1種を、他プレイヤー全員から最大1枚ずつ奪う' },
  master_merchant:   { track: 'trade',    name: '豪商',     icon: '⚖️', desc: '自分よりVPが高い相手1人の手札を見て、好きなカードを2枚奪う' },
  // 科学（緑）
  alchemist:         { track: 'science',  name: '錬金術',   icon: '⚗️', desc: 'サイコロを振る前に使用。赤・黄ダイスの出目を自由に決める' },
  crane:             { track: 'science',  name: 'クレーン', icon: '🏗️', desc: '都市開発1回の交易品コストを1枚軽減して開発する（Lv1は無料）' },
  road_network:      { track: 'science',  name: '道路網',   icon: '🛤️', desc: '無料で街道を2本建設する' },
  printer:           { track: 'science',  name: '印刷機',   icon: '🖨️', desc: '即時＋1勝利点（自動加算）', isVP: true },
  inventor:          { track: 'science',  name: '発明家',   icon: '💡', desc: '2・12・6・8以外の数字チップ2つを選んで入れ替える' },
  irrigation:        { track: 'science',  name: '灌漑',     icon: '🌾', desc: '自分の建物が隣接する小麦ヘクス1つにつき小麦を2枚獲得' },
  mining:            { track: 'science',  name: '鉱山',     icon: '⛏️', desc: '自分の建物が隣接する鉄鉱石ヘクス1つにつき鉄鉱石を2枚獲得' },
  // 政治（青）
  bishop:            { track: 'politics', name: '司教',     icon: '⛪', desc: '盗賊を移動し、隣接する他プレイヤー全員から1枚ずつ奪う' },
  constitution:      { track: 'politics', name: '憲法',     icon: '🏛️', desc: '即時＋1勝利点（自動加算）', isVP: true },
  diplomat:          { track: 'politics', name: '外交官',   icon: '🤝', desc: '端の街道を1本除去（自分の街道なら無料で別の場所に置き直し可能）' },
  spy:               { track: 'politics', name: 'スパイ',   icon: '🕵️', desc: '他プレイヤー1人の進歩カードを見て、1枚選んで奪う' },
  deserter:          { track: 'politics', name: '脱走兵',   icon: '🏳️', desc: '他プレイヤー1人の騎士1体を除去し、同じ強さの自分の騎士を無料配置' },
  warlord:           { track: 'politics', name: '軍神',     icon: '⚔️', desc: '盤面上の自分の騎士すべてを無料で活性化する' },
};

const CK_PROGRESS_DECKS = {
  trade:    ['merchant', 'merchant', 'merchant', 'merchant', 'merchant', 'merchant', 'merchant_fleet', 'merchant_fleet', 'resource_monopoly', 'resource_monopoly', 'trade_monopoly', 'trade_monopoly', 'master_merchant', 'master_merchant'],
  science:  ['alchemist', 'alchemist', 'crane', 'crane', 'road_network', 'road_network', 'printer', 'inventor', 'inventor', 'irrigation', 'irrigation', 'mining', 'mining'],
  politics: ['bishop', 'bishop', 'constitution', 'diplomat', 'diplomat', 'spy', 'spy', 'deserter', 'deserter', 'warlord', 'warlord'],
};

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
  CK_WINNING_VP,
  BANK_INITIAL_COUNT,
  COMMODITIES,
  ALL_CARDS_CK,
  COMMODITY_META,
  CK_TRACKS,
  CK_COSTS,
  CK_EVENT_DIE_FACES,
  CK_BARBARIAN_MAX,
  CK_PROGRESS_META,
  CK_PROGRESS_DECKS,
};
