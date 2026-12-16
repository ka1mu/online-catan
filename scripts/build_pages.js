// GitHub Pages (docs/) 用 静的ビルドスクリプト
// ブラウザ上でカタン完全エンジン＋1,000試合学習済みBot＋Supabase Realtime 6桁ルーム対戦を動作させる
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DOCS = path.join(ROOT, 'docs');
fs.mkdirSync(DOCS, { recursive: true });

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

// 1. CommonJS モジュールをブラウザ用に1ファイルへバンドル (docs/catan-engine.js)
const weightsJson = read('server/game/bot_weights.json');
const constantsJs = read('server/game/constants.js');
const boardJs = read('server/game/board.js');
const valueModelJs = read('server/game/value_model.js');
const advisorJs = read('server/game/advisor.js');
const engineJs = read('server/game/engine.js');
// bot.js はブラウザ用に fs/path 読み込みを埋め込み重みに置換
const botJs = read('server/game/bot.js')
  .replace("const fs = require('fs');", '')
  .replace("const path = require('path');", '')
  .replace("const WEIGHTS_PATH = path.join(__dirname, 'bot_weights.json');", '')
  .replace(
    /function loadLearnedData\(\) \{[\s\S]*?return \{ weights: \{ \.\.\.DEFAULT_WEIGHTS \}, valueWeights: \{ \.\.\.DEFAULT_VALUE_WEIGHTS \}, insights: null \};\n\}/,
    `function loadLearnedData() {
  const data = require('./bot_weights.json');
  return {
    weights: { ...DEFAULT_WEIGHTS, ...(data.bestWeights || {}) },
    valueWeights: { ...DEFAULT_VALUE_WEIGHTS, ...(data.valueWeights || {}) },
    insights: data.insights || null,
  };
}`
  );

const engineBundle = `// Auto-generated browser bundle for GitHub Pages (Online Catan)
(function(global) {
  const __modules = {};
  const __cache = {};
  function __define(id, fn) { __modules[id] = fn; }
  function __require(id) {
    const norm = id.replace(/^\\.\\//, '');
    if (__cache[norm]) return __cache[norm].exports;
    if (!__modules[norm]) throw new Error('Module not found: ' + norm);
    const mod = { exports: {} };
    __cache[norm] = mod;
    __modules[norm](__require, mod, mod.exports);
    return mod.exports;
  }

  __define('bot_weights.json', function(require, module) {
    module.exports = ${weightsJson};
  });
  __define('constants', function(require, module, exports) {
${constantsJs}
  });
  __define('board', function(require, module, exports) {
${boardJs}
  });
  __define('value_model', function(require, module, exports) {
${valueModelJs}
  });
  __define('advisor', function(require, module, exports) {
${advisorJs}
  });
  __define('engine', function(require, module, exports) {
${engineJs}
  });
  __define('bot', function(require, module, exports) {
${botJs}
  });

  global.CatanEngine = {
    constants: __require('constants'),
    board: __require('board'),
    engine: __require('engine'),
    bot: __require('bot'),
  };
})(window);
`;

fs.writeFileSync(path.join(DOCS, 'catan-engine.js'), engineBundle, 'utf8');

// 2. Supabase Realtime Broadcast ベースの Socket.IO 互換トランスポート (docs/realtime-transport.js)
const realtimeTransport = `// GitHub Pages 用 リアルタイム6桁ルーム対戦アダプター (Supabase Realtime Broadcast + Host-Authoritative Engine)
(function(global) {
  const SUPABASE_URL = 'https://jpggxosenzbbxvtwtgrj.supabase.co';
  const SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpwZ2d4b3NlbnpiYnh2dHd0Z3JqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMzMDk4NDIsImV4cCI6MjEwODg4NTg0Mn0.8xSevsRv0u42rgyY3mKjHpb5khXeoy6RRwQTvURAH0A';
  const BOT_NAMES = ['kozy', '藤川天', 'りっこ28', 'CPU4'];

  function makeId() {
    return 'p_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  }
  function makeCode() {
    return String(100000 + Math.floor(Math.random() * 900000));
  }

  let sbClient = null;
  function getSupabase() {
    if (!sbClient && global.supabase && global.supabase.createClient) {
      sbClient = global.supabase.createClient(SUPABASE_URL, SUPABASE_ANON, {
        realtime: { params: { eventsPerSecond: 20 } },
      });
    }
    return sbClient;
  }

  // 世界対戦ログ（Supabase catan_matches + localStorage バックアップ）
  const LOCAL_HISTORY_KEY = 'catan_match_history_v1';
  function getHostTimezone() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Unknown'; } catch { return 'Unknown'; }
  }
  function getHostLang() {
    try { return (global.CatanI18n && global.CatanI18n.getLang && global.CatanI18n.getLang()) || (navigator.language || 'ja').slice(0, 2); } catch { return 'ja'; }
  }
  function saveLocalMatch(entry) {
    try {
      const list = JSON.parse(localStorage.getItem(LOCAL_HISTORY_KEY) || '[]');
      const idx = list.findIndex((x) => x.localId === entry.localId);
      if (idx >= 0) list[idx] = { ...list[idx], ...entry };
      else list.unshift(entry);
      localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(list.slice(0, 50)));
    } catch {}
  }
  function getLocalMatches() {
    try { return JSON.parse(localStorage.getItem(LOCAL_HISTORY_KEY) || '[]'); } catch { return []; }
  }
  async function recordMatchStart(room) {
    if (!room || !room.game) return;
    const g = room.game;
    const hostP = room.players.find((p) => p.id === room.hostId) || room.players[0];
    const humans = room.players.filter((p) => !p.isBot);
    const localId = 'm_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    room.matchLocalId = localId;
    room.matchRecordId = null;
    room.matchFinishedLogged = false;

    const payload = {
      room_code: String(room.code || ''),
      status: 'started',
      mode: g.mode || 'standard',
      winning_vp: g.winningVP || (g.mode === 'ck' ? 13 : 10),
      host_name: hostP ? hostP.name : 'Host',
      host_lang: getHostLang(),
      host_timezone: getHostTimezone(),
      player_count: room.players.length,
      human_count: humans.length,
      bot_count: room.players.length - humans.length,
      players: room.players.map((p) => ({ name: p.name, isBot: !!p.isBot })),
      started_at: new Date().toISOString(),
    };
    saveLocalMatch({ localId, ...payload });

    try {
      const sb = getSupabase();
      if (!sb) return;
      const { data, error } = await sb.from('catan_matches').insert(payload).select('id').single();
      if (!error && data && data.id) {
        room.matchRecordId = data.id;
      }
    } catch (e) {
      console.warn('[MatchLog] start save skipped:', e?.message || e);
    }
  }
  async function recordMatchFinish(room) {
    if (!room || !room.game || room.game.phase !== 'finished' || room.matchFinishedLogged) return;
    room.matchFinishedLogged = true;
    const g = room.game;
    const winner = g.getPlayer(g.winnerId);
    const playersSummary = g.players.map((p) => {
      const vp = g.calcVP(p.id, true);
      const item = {
        name: p.name,
        isBot: !!p.isBot,
        vp,
        luck: p.luck ? Math.round((p.luck.luckScore || 0) * 10) / 10 : 0,
        isWinner: p.id === g.winnerId,
      };
      if (g.mode === 'ck') {
        item.tracks = p.cityTracks || null;
        item.defenderVP = p.defenderVP || 0;
      }
      return item;
    });
    const updatePayload = {
      status: 'finished',
      players: playersSummary,
      winner_name: winner ? winner.name : null,
      winner_is_bot: winner ? !!winner.isBot : null,
      winner_vp: winner ? g.calcVP(winner.id, true) : null,
      turn_number: g.turnNumber || 0,
      total_rolls: g.totalRolls || 0,
      finished_at: new Date().toISOString(),
    };
    if (room.matchLocalId) {
      saveLocalMatch({ localId: room.matchLocalId, ...updatePayload });
    }
    try {
      const sb = getSupabase();
      if (!sb) return;
      if (room.matchRecordId) {
        await sb.from('catan_matches').update(updatePayload).eq('id', room.matchRecordId);
      } else {
        const hostP = room.players.find((p) => p.id === room.hostId) || room.players[0];
        const humans = room.players.filter((p) => !p.isBot);
        await sb.from('catan_matches').insert({
          room_code: String(room.code || ''),
          mode: g.mode || 'standard',
          winning_vp: g.winningVP || (g.mode === 'ck' ? 13 : 10),
          host_name: hostP ? hostP.name : 'Host',
          host_lang: getHostLang(),
          host_timezone: getHostTimezone(),
          player_count: room.players.length,
          human_count: humans.length,
          bot_count: room.players.length - humans.length,
          started_at: new Date().toISOString(),
          ...updatePayload,
        });
      }
    } catch (e) {
      console.warn('[MatchLog] finish save skipped:', e?.message || e);
    }
  }
  global.CatanMatchLog = {
    getLocalMatches,
    async fetchWorldMatches(limit = 200) {
      try {
        const sb = getSupabase();
        if (!sb) return { source: 'local', rows: getLocalMatches() };
        const { data, error } = await sb
          .from('catan_matches')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(limit);
        if (error) return { source: 'local', error: error.message, rows: getLocalMatches() };
        return { source: 'cloud', rows: data || [] };
      } catch (e) {
        return { source: 'local', error: e?.message || String(e), rows: getLocalMatches() };
      }
    },
    async fetchPlayerStats(limit = 100) {
      try {
        const sb = getSupabase();
        if (!sb) return { source: 'local', rows: [] };
        const { data, error } = await sb
          .from('catan_player_stats')
          .select('*')
          .limit(limit);
        if (error) return { source: 'local', error: error.message, rows: [] };
        return { source: 'cloud', rows: data || [] };
      } catch (e) {
        return { source: 'local', error: e?.message || String(e), rows: [] };
      }
    },
  };

  global.io = function createBrowserCatanSocket() {
    const { CatanGame } = global.CatanEngine.engine;
    const { generateBoard } = global.CatanEngine.board;
    const { stepBot } = global.CatanEngine.bot;

    const listeners = {};
    let channel = null;
    let dirChannel = null;
    let dirSubscribed = false;
    let latestRoomsList = [];
    let isHost = false;
    let myId = null;
    let room = null;
    let suspendedHostRoom = null;
    let guestSyncTimer = null;
    let pendingCbs = new Map();
    let reqSeq = 1;

    function fire(ev, data) {
      (listeners[ev] || []).forEach((fn) => fn(data));
    }

    function buildRoomSummary(r) {
      if (!r) return null;
      const host = r.players.find((p) => p.id === r.hostId) || r.players[0];
      return {
        code: r.code,
        hostName: host ? host.name : 'Host',
        gameMode: r.gameMode || 'standard',
        started: !!r.game,
        finished: r.game?.phase === 'finished',
        turnNumber: r.game?.turnNumber || 0,
        players: r.players.map((p) => ({
          name: p.name,
          isBot: !!p.isBot,
          connected: true,
        })),
      };
    }

    function syncDirRooms() {
      const byCode = new Map();
      if (dirChannel) {
        try {
          const state = dirChannel.presenceState() || {};
          for (const entries of Object.values(state)) {
            for (const item of entries || []) {
              if (item && item.code) byCode.set(item.code, item);
            }
          }
        } catch {}
      }
      const localHostRoom = (isHost && room) ? room : suspendedHostRoom;
      if (localHostRoom) {
        const s = buildRoomSummary(localHostRoom);
        if (s) byCode.set(s.code, s);
      }
      latestRoomsList = [...byCode.values()];
      fire('rooms_list', latestRoomsList);
    }

    function trackHostRoomInDir() {
      if (!dirChannel || !dirSubscribed) return;
      const activeRoom = (isHost && room) ? room : suspendedHostRoom;
      if (activeRoom) {
        const summary = buildRoomSummary(activeRoom);
        if (summary) dirChannel.track(summary).catch(() => {});
      } else {
        dirChannel.untrack().catch(() => {});
      }
    }

    function initDirectoryChannel() {
      const sb = getSupabase();
      if (!sb || dirChannel) return;
      try {
        dirChannel = sb.channel('catan-active-rooms-v1', { config: { presence: { key: 'u_' + Math.random().toString(36).slice(2, 9) } } });
        dirChannel.on('presence', { event: 'sync' }, syncDirRooms);
        dirChannel.subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            dirSubscribed = true;
            syncDirRooms();
            trackHostRoomInDir();
          }
        });
      } catch {}
    }
    initDirectoryChannel();

    function sendBroadcast(event, payload) {
      if (!channel) return;
      channel.send({ type: 'broadcast', event, payload }).catch(() => {});
    }

    function buildPacketForPlayer(r, targetPid) {
      if (!r) return null;
      const p = r.players.find((pl) => pl.id === targetPid);
      if (!p) return null;
      const lobbyPayload = {
        code: r.code,
        hostId: r.hostId,
        started: !!r.game,
        showWinProbInGame: !!r.showWinProbInGame,
        showLuckInGame: r.showLuckInGame !== false,
        allowAiAssist: !!r.allowAiAssist,
        allowActionEval: !!r.allowActionEval,
        centerDesert: !!r.centerDesert,
        gameMode: r.gameMode || 'standard',
        seafarersScenario: r.seafarersScenario || 'new_shores',
        previewBoard: r.game ? null : r.previewBoard,
        pendingRejoins: (r.pendingRejoins || []).map((pr) => ({
          reqId: pr.reqId,
          targetPlayerId: pr.targetPlayerId,
          targetPlayerName: pr.targetPlayerName,
          requesterName: pr.requesterName,
        })),
        players: r.players.map((pl) => ({
          id: pl.id,
          name: pl.name,
          isBot: pl.isBot,
          connected: true,
        })),
      };
      return {
        targetPlayerId: p.id,
        lobby: lobbyPayload,
        me: { id: p.id, name: p.name },
        game: r.game ? r.game.getPublicState(p.id) : null,
      };
    }

    function startGuestSyncLoop() {
      if (guestSyncTimer) clearInterval(guestSyncTimer);
      guestSyncTimer = setInterval(() => {
        if (isHost || !channel || !myId) return;
        sendRpcToHost('sync_state', {}, (res) => {
          if (res?.ok && res.snapshot) {
            try { fire('room_update', res.snapshot); } catch (_) {}
          }
        });
      }, 4000);
    }

    function stopGuestSyncLoop() {
      if (guestSyncTimer) { clearInterval(guestSyncTimer); guestSyncTimer = null; }
    }

    function hostBroadcastState() {
      if (!isHost || !room) return;
      trackHostRoomInDir();
      if (room.game && room.game.phase === 'finished' && !room.matchFinishedLogged) {
        recordMatchFinish(room);
      }
      const lobbyPayload = {
        code: room.code,
        hostId: room.hostId,
        started: !!room.game,
        showWinProbInGame: !!room.showWinProbInGame,
        showLuckInGame: room.showLuckInGame !== false,
        allowAiAssist: !!room.allowAiAssist,
        allowActionEval: !!room.allowActionEval,
        centerDesert: !!room.centerDesert,
        gameMode: room.gameMode || 'standard',
        seafarersScenario: room.seafarersScenario || 'new_shores',
        previewBoard: room.game ? null : room.previewBoard,
        pendingRejoins: (room.pendingRejoins || []).map((pr) => ({
          reqId: pr.reqId,
          targetPlayerId: pr.targetPlayerId,
          targetPlayerName: pr.targetPlayerName,
          requesterName: pr.requesterName,
        })),
        players: room.players.map((p) => ({
          id: p.id,
          name: p.name,
          isBot: p.isBot,
          connected: true,
        })),
      };
      let guestIdx = 0;
      for (const p of room.players) {
        if (p.isBot) continue;
        const packet = {
          targetPlayerId: p.id,
          lobby: lobbyPayload,
          me: { id: p.id, name: p.name },
          game: room.game ? room.game.getPublicState(p.id) : null,
        };
        if (p.id === myId) {
          try { fire('room_update', packet); } catch (e) { console.error('[UI]', e); }
        } else {
          const delay = guestIdx * 45;
          guestIdx += 1;
          if (delay === 0) sendBroadcast('room_update', packet);
          else setTimeout(() => sendBroadcast('room_update', packet), delay);
        }
      }
    }

    function scheduleBot(delayMs = 1200) {
      if (!isHost || !room || !room.game || room.game.phase === 'finished') return;
      if (room.botTimer) return;
      room.botTimer = setTimeout(() => {
        room.botTimer = null;
        if (!room || !room.game || room.game.phase === 'finished') return;
        try {
          const prevRollSeq = room.game.rollSeq;
          if (stepBot(room.game)) {
            hostBroadcastState();
            const rolledNow = room.game.rollSeq !== prevRollSeq;
            scheduleBot(rolledNow ? 1900 : 1200);
          }
        } catch (e) {
          console.error('[Bot]', e);
          try {
            const g = room.game;
            const cur = g && g.currentPlayer();
            if (cur && cur.isBot) {
              if (g.phase === 'order_roll') g.rollForOrder(cur.id);
              else if (g.phase === 'pre_roll') g.rollDice(cur.id);
              else if (g.phase === 'main') g.endTurn(cur.id);
              hostBroadcastState();
              scheduleBot(1200);
            }
          } catch (_) {}
        }
      }, delayMs);
    }

    function executeHostAction(pid, payload) {
      if (!room || !room.game) throw new Error('ゲームが開始されていません');
      const g = room.game;
      let extra = {};
      switch (payload.type) {
        case 'roll_for_order': g.rollForOrder(pid); break;
        case 'place_setup_settlement': g.placeSetupSettlement(pid, payload.vertexId); break;
        case 'place_setup_road': g.placeSetupRoad(pid, payload.edgeId); break;
        case 'roll_dice': g.rollDice(pid); break;
        case 'discard_resources': g.discardResources(pid, payload.discards); break;
        case 'move_robber': g.moveRobber(pid, payload.hexId); break;
        case 'cancel_robber_move': g.cancelRobberMove(pid); break;
        case 'steal_from': extra.stolenResource = g.stealFrom(pid, payload.targetId); break;
        case 'build_road': g.buildRoad(pid, payload.edgeId, g.phase === 'road_building'); break;
        case 'build_ship': g.buildShip(pid, payload.edgeId, g.phase === 'road_building'); break;
        case 'move_ship': g.moveShip(pid, payload.fromEdgeId, payload.toEdgeId); break;
        case 'choose_gold': g.chooseGoldResource(pid, payload.resource); break;
        case 'build_settlement': g.buildSettlement(pid, payload.vertexId); break;
        case 'build_city': g.buildCity(pid, payload.vertexId); break;
        case 'buy_dev_card': g.buyDevCard(pid); break;
        case 'play_dev_card': g.playDevCard(pid, payload.cardId, payload.options || {}); break;
        case 'bank_trade': g.bankTrade(pid, payload.give, payload.want); break;
        case 'propose_trade': g.proposeTrade(pid, payload.give, payload.want, payload.targetId || null); break;
        case 'respond_trade': g.respondTrade(pid, !!payload.accept); break;
        case 'confirm_trade': g.confirmTrade(pid, payload.targetId); break;
        case 'cancel_trade': g.cancelTrade(pid); break;
        case 'end_turn': g.endTurn(pid); break;
        case 'undo': g.undoLastAction(pid); break;
        case 'build_knight': g.buildKnight(pid, payload.vertexId); break;
        case 'activate_knight': g.activateKnight(pid, payload.vertexId); break;
        case 'promote_knight': g.promoteKnight(pid, payload.vertexId); break;
        case 'knight_chase_robber': g.knightChaseRobber(pid, payload.vertexId); break;
        case 'upgrade_city_track': g.upgradeCityTrack(pid, payload.track); break;
        case 'build_city_wall': g.buildCityWall(pid, payload.vertexId); break;
        case 'play_progress_card': g.playProgressCard(pid, payload.cardId, payload.options || payload.payload || {}); break;
        case 'place_free_knight': g.placeFreeKnight(pid, payload.vertexId); break;
        case 'choose_deserter_knight': g.chooseDeserterKnight(pid, payload.vertexId); break;
        case 'move_knight': g.moveKnight(pid, payload.fromVertexId, payload.toVertexId); break;
        case 'choose_aqueduct': g.chooseAqueductResource(pid, payload.resource); break;
        case 'discard_progress_card': g.discardProgressCard(pid, payload.cardId); break;
        case 'choose_barbarian_city': g.chooseBarbarianCity(pid, payload.vertexId); break;
        case 'steal_spy_card': g.stealSpyCard(pid, payload.targetCardId); break;
        case 'choose_metropolis_city': g.chooseMetropolisCity(pid, payload.vertexId); break;
        default: throw new Error('不明なアクションです');
      }
      hostBroadcastState();
      scheduleBot();
      return { ok: true, ...extra };
    }

    async function connectChannel(code, onReady) {
      const sb = getSupabase();
      if (!sb) {
        onReady(false);
        return;
      }
      if (channel) {
        const oldCh = channel;
        channel = null;
        try { await sb.removeChannel(oldCh); } catch {}
      }
      const ch = sb.channel('catan-room-' + code, { config: { broadcast: { self: false } } });
      channel = ch;

      ch.on('broadcast', { event: 'room_update' }, ({ payload }) => {
        if (!isHost && payload && payload.targetPlayerId === myId) {
          fire('room_update', payload);
        }
      });

      ch.on('broadcast', { event: 'rpc_res' }, ({ payload }) => {
        if (!payload || !payload.reqId) return;
        const cb = pendingCbs.get(payload.reqId);
        if (cb) {
          pendingCbs.delete(payload.reqId);
          cb(payload.res);
        }
      });

      ch.on('broadcast', { event: 'rpc_req' }, ({ payload }) => {
        if (!isHost || !room || !payload) return;
        const { reqId, event, data, senderId } = payload;
        let res = { ok: false, error: '不明なリクエスト' };
        try {
          if (event === 'join_room') {
            const cleanName = String(data.name || '').trim().slice(0, 16);
            const byId = data.reconnectPlayerId
              ? room.players.find((p) => p.id === data.reconnectPlayerId && !p.isBot && p.id !== room.hostId)
              : null;
            const byName = cleanName
              ? room.players.find((p) => !p.isBot && p.name === cleanName && p.id !== room.hostId)
              : null;
            const matched = byId || byName;
            if (matched) {
              // リロード自動復帰・ロビー待機中は即時許可、試合中の手動再入室はホスト承諾制！
              if (data.autoReconnect || !room.game) {
                res = { ok: true, code: room.code, playerId: matched.id, rejoined: true };
                sendBroadcast('rpc_res', { reqId, res });
                setTimeout(() => {
                  const pkt = buildPacketForPlayer(room, matched.id);
                  if (pkt) sendBroadcast('room_update', pkt);
                }, 80);
                setTimeout(hostBroadcastState, 420);
                scheduleBot();
                return;
              }
              if (!room.pendingRejoins) room.pendingRejoins = [];
              room.pendingRejoins = room.pendingRejoins.filter((pr) => pr.targetPlayerId !== matched.id);
              const rjTimer = setTimeout(() => {
                const idx = room.pendingRejoins.findIndex((pr) => pr.reqId === reqId);
                if (idx >= 0) {
                  room.pendingRejoins.splice(idx, 1);
                  sendBroadcast('rpc_res', { reqId, res: { ok: false, error: 'ルームマスターの応答がタイムアウトしました' } });
                  hostBroadcastState();
                }
              }, 60000);
              room.pendingRejoins.push({
                reqId,
                targetPlayerId: matched.id,
                targetPlayerName: matched.name,
                requesterName: cleanName || matched.name,
                timer: rjTimer,
              });
              hostBroadcastState();
              return;
            }
            if (!cleanName) throw new Error('名前を入力してください');
            if (room.game) throw new Error('この部屋はすでにゲームが始まっています（以前と同じ名前なら再入室を申請できます）');
            if (room.players.length >= 4) throw new Error('この部屋は満員（4人）です');
            const newId = makeId();
            room.players.push({ id: newId, name: cleanName, isBot: false });
            res = { ok: true, code: room.code, playerId: newId };
            sendBroadcast('rpc_res', { reqId, res });
            setTimeout(hostBroadcastState, 120);
            return;
          } else if (event === 'sync_state') {
            res = { ok: true, snapshot: buildPacketForPlayer(room, senderId) };
            scheduleBot();
          } else if (event === 'leave_room') {
            if (!room.game) {
              room.players = room.players.filter((p) => p.id !== senderId);
              hostBroadcastState();
            }
            res = { ok: true };
          } else if (event === 'game_action') {
            res = executeHostAction(senderId, data);
          } else if (event === 'chat_message') {
            const pl = room.players.find((p) => p.id === senderId);
            const clean = String(data.text || '').trim().slice(0, 120);
            if (pl && clean && room.game) {
              room.game.addLog('💬 ' + pl.name + ': ' + clean);
              hostBroadcastState();
            }
            res = { ok: true };
          }
        } catch (err) {
          res = { ok: false, error: err.message };
        }
        sendBroadcast('rpc_res', { reqId, res });
      });

      let done = false;
      const finish = (ok) => {
        if (done) return;
        done = true;
        clearTimeout(subTimer);
        onReady(ok);
      };
      const subTimer = setTimeout(() => finish(false), 6000);
      ch.subscribe((status) => {
        if (status === 'SUBSCRIBED') finish(true);
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') finish(false);
      });
    }

    function sendRpcToHost(event, data, cb, timeoutMs = 4500) {
      const reqId = 'r_' + (reqSeq++) + '_' + Math.random().toString(36).slice(2, 6);
      const timer = setTimeout(() => {
        if (pendingCbs.has(reqId)) {
          pendingCbs.delete(reqId);
          cb?.({ ok: false, error: '部屋が見つからないか、ホストが応答しません（6桁コードを確認してください）' });
        }
      }, timeoutMs);
      pendingCbs.set(reqId, (res) => {
        clearTimeout(timer);
        cb?.(res);
      });
      sendBroadcast('rpc_req', { reqId, event, data, senderId: myId });
    }

    const sock = {
      on(ev, fn) {
        if (!listeners[ev]) listeners[ev] = [];
        listeners[ev].push(fn);
      },
      emit(ev, data, cb) {
        if (ev === 'create_room') {
          const cleanName = String(data?.name || '').trim().slice(0, 16);
          if (!cleanName) return cb?.({ ok: false, error: '名前を入力してください' });
          stopGuestSyncLoop();
          suspendedHostRoom = null;
          const code = makeCode();
          myId = makeId();
          isHost = true;
          room = {
            code,
            hostId: myId,
            players: [{ id: myId, name: cleanName, isBot: false }],
            previewBoard: generateBoard(),
            centerDesert: false,
            gameMode: 'standard',
            showWinProbInGame: false,
            showLuckInGame: true,
            allowAiAssist: false,
            allowActionEval: false,
            game: null,
            botTimer: null,
            pendingRejoins: [],
          };
          connectChannel(code, () => {});
          cb?.({ ok: true, code, playerId: myId });
          hostBroadcastState();
          return;
        }

        if (ev === 'join_room') {
          const cleanCode = String(data?.code || '').replace(/\\D/g, '').slice(0, 6);
          if (cleanCode.length !== 6) return cb?.({ ok: false, error: '部屋コードは6桁の数字で入力してください' });
          // ホストが一度抜けた直後に自分の部屋へ再入室する場合は、退避していたルームを即復元！
          if (suspendedHostRoom && suspendedHostRoom.code === cleanCode) {
            stopGuestSyncLoop();
            room = suspendedHostRoom;
            suspendedHostRoom = null;
            isHost = true;
            myId = room.hostId;
            connectChannel(cleanCode, () => {});
            cb?.({ ok: true, code: cleanCode, playerId: myId, rejoined: true });
            hostBroadcastState();
            scheduleBot();
            return;
          }
          isHost = false;
          room = null;
          stopGuestSyncLoop();
          connectChannel(cleanCode, (ok) => {
            if (!ok) return cb?.({ ok: false, error: 'リアルタイム通信に接続できませんでした' });
            sendRpcToHost('join_room', data, (res) => {
              if (res?.ok) {
                myId = res.playerId;
                if (res.snapshot) {
                  try { fire('room_update', res.snapshot); } catch (_) {}
                }
                startGuestSyncLoop();
              }
              cb?.(res);
            }, data?.autoReconnect ? 6000 : 65000);
          });
          return;
        }

        if (ev === 'list_rooms') {
          syncDirRooms();
          cb?.({ ok: true, rooms: latestRoomsList });
          return;
        }

        if (ev === 'respond_rejoin') {
          if (!isHost || !room) return cb?.({ ok: false, error: 'ホストのみ操作できます' });
          const list = room.pendingRejoins || [];
          const idx = list.findIndex((pr) => pr.reqId === data?.reqId);
          if (idx < 0) return cb?.({ ok: false, error: '該当する再入室申請がありません' });
          const [req] = list.splice(idx, 1);
          clearTimeout(req.timer);
          if (data?.approve) {
            sendBroadcast('rpc_res', { reqId: req.reqId, res: { ok: true, code: room.code, playerId: req.targetPlayerId, rejoined: true } });
            if (room.game) room.game.addLog('🔑 ' + req.targetPlayerName + ' がルームマスターの承諾を得て再入室しました。');
            setTimeout(() => {
              const pkt = buildPacketForPlayer(room, req.targetPlayerId);
              if (pkt) sendBroadcast('room_update', pkt);
            }, 80);
            setTimeout(hostBroadcastState, 420);
            scheduleBot();
          } else {
            sendBroadcast('rpc_res', { reqId: req.reqId, res: { ok: false, error: 'ルームマスターにより再入室が拒否されました' } });
          }
          cb?.({ ok: true });
          hostBroadcastState();
          return;
        }

        if (ev === 'leave_room') {
          stopGuestSyncLoop();
          if (isHost) {
            if (room && room.botTimer) { clearTimeout(room.botTimer); room.botTimer = null; }
            // 試合中のルームは退避しておき、ホームの開催中一覧からそのまま再入室・やり直しできるようにする
            suspendedHostRoom = (room && room.game) ? room : null;
            isHost = false;
            room = null;
            trackHostRoomInDir();
            syncDirRooms();
          } else if (channel && myId) {
            sendBroadcast('rpc_req', { reqId: 'leave_' + Date.now(), event: 'leave_room', data: {}, senderId: myId });
          }
          const sb = getSupabase();
          if (channel && sb) {
            try { sb.removeChannel(channel); } catch {}
            channel = null;
          }
          myId = null;
          cb?.({ ok: true });
          return;
        }

        if (ev === 'add_bot') {
          if (!isHost || !room || room.game) return cb?.({ ok: false, error: '追加できません' });
          if (room.players.length >= 4) return cb?.({ ok: false, error: '最大4人までです' });
          const used = new Set(room.players.map((p) => p.name));
          const botName = BOT_NAMES.find((n) => !used.has(n)) || ('最強ボット' + (room.players.length + 1));
          room.players.push({ id: makeId(), name: botName, isBot: true });
          cb?.({ ok: true });
          hostBroadcastState();
          return;
        }

        if (ev === 'remove_bot') {
          if (!isHost || !room || room.game) return cb?.({ ok: false, error: '削除できません' });
          room.players = room.players.filter((p) => !(p.id === data.botId && p.isBot));
          cb?.({ ok: true });
          hostBroadcastState();
          return;
        }

        if (ev === 'reroll_map') {
          if (!isHost || !room || room.game) return cb?.({ ok: false, error: 'ホストのみマップを作り直せます' });
          const isSf = room.gameMode === 'seafarers' || room.gameMode === 'ck_seafarers';
          room.previewBoard = generateBoard({ centerDesert: !!room.centerDesert, seafarers: isSf, seafarersScenario: room.seafarersScenario || 'new_shores' });
          cb?.({ ok: true });
          hostBroadcastState();
          return;
        }

        if (ev === 'set_sf_scenario') {
          if (!isHost || !room || room.game) return cb?.({ ok: false, error: 'ホストのみ変更できます' });
          const valid = ['new_shores', 'four_islands', 'through_desert', 'fog_islands', 'forgotten_tribe', 'cloth_for_catan', 'pirate_islands', 'new_world'];
          if (!valid.includes(data?.scenario)) return cb?.({ ok: false, error: '無効なマップです' });
          room.seafarersScenario = data.scenario;
          const isSf = room.gameMode === 'seafarers' || room.gameMode === 'ck_seafarers';
          if (isSf) {
            room.previewBoard = generateBoard({ centerDesert: !!room.centerDesert, seafarers: true, seafarersScenario: room.seafarersScenario });
          }
          cb?.({ ok: true, seafarersScenario: room.seafarersScenario });
          hostBroadcastState();
          return;
        }

        if (ev === 'toggle_center_desert') {
          if (!isHost || !room || room.game) return cb?.({ ok: false, error: 'ホストのみ変更できます' });
          room.centerDesert = !room.centerDesert;
          const isSf = room.gameMode === 'seafarers' || room.gameMode === 'ck_seafarers';
          room.previewBoard = generateBoard({ centerDesert: room.centerDesert, seafarers: isSf, seafarersScenario: room.seafarersScenario || 'new_shores' });
          cb?.({ ok: true, centerDesert: room.centerDesert });
          hostBroadcastState();
          return;
        }

        if (ev === 'return_to_lobby') {
          if (!isHost || !room) return cb?.({ ok: false, error: 'ホストのみ操作できます' });
          if (room.botTimer) { clearTimeout(room.botTimer); room.botTimer = null; }
          room.game = null;
          const isSf = room.gameMode === 'seafarers' || room.gameMode === 'ck_seafarers';
          room.previewBoard = generateBoard({ centerDesert: !!room.centerDesert, seafarers: isSf, seafarersScenario: room.seafarersScenario || 'new_shores' });
          cb?.({ ok: true });
          hostBroadcastState();
          return;
        }

        if (ev === 'toggle_win_prob') {
          if (!isHost || !room) return cb?.({ ok: false, error: 'ホストのみ変更できます' });
          room.showWinProbInGame = !room.showWinProbInGame;
          if (room.game) room.game.showWinProbInGame = room.showWinProbInGame;
          cb?.({ ok: true, showWinProbInGame: room.showWinProbInGame });
          hostBroadcastState();
          return;
        }

        if (ev === 'toggle_luck_display') {
          if (!isHost || !room) return cb?.({ ok: false, error: 'ホストのみ変更できます' });
          room.showLuckInGame = room.showLuckInGame === false;
          if (room.game) room.game.showLuckInGame = room.showLuckInGame;
          cb?.({ ok: true, showLuckInGame: room.showLuckInGame });
          hostBroadcastState();
          return;
        }

        if (ev === 'toggle_ai_assist') {
          if (!isHost || !room) return cb?.({ ok: false, error: 'ホストのみ変更できます' });
          room.allowAiAssist = !room.allowAiAssist;
          if (room.game) room.game.allowAiAssist = room.allowAiAssist;
          cb?.({ ok: true, allowAiAssist: room.allowAiAssist });
          hostBroadcastState();
          return;
        }

        if (ev === 'toggle_action_eval') {
          if (!isHost || !room) return cb?.({ ok: false, error: 'ホストのみ変更できます' });
          room.allowActionEval = !room.allowActionEval;
          if (room.game) room.game.allowActionEval = room.allowActionEval;
          cb?.({ ok: true, allowActionEval: room.allowActionEval });
          hostBroadcastState();
          return;
        }

        if (ev === 'toggle_game_mode') {
          if (!isHost || !room || room.game) return cb?.({ ok: false, error: 'ホストのみ変更できます' });
          const valid = ['standard', 'ck', 'seafarers', 'ck_seafarers'];
          const prevSf = room.gameMode === 'seafarers' || room.gameMode === 'ck_seafarers';
          if (valid.includes(data?.mode)) {
            room.gameMode = data.mode;
          } else {
            room.gameMode = room.gameMode === 'ck' ? 'standard' : 'ck';
          }
          const nextSf = room.gameMode === 'seafarers' || room.gameMode === 'ck_seafarers';
          if (prevSf !== nextSf) {
            room.previewBoard = generateBoard({ centerDesert: !!room.centerDesert, seafarers: nextSf, seafarersScenario: room.seafarersScenario || 'new_shores' });
          }
          cb?.({ ok: true, gameMode: room.gameMode });
          hostBroadcastState();
          return;
        }

        if (ev === 'start_game' || ev === 'rematch') {
          if (!isHost || !room) return cb?.({ ok: false, error: 'ホストのみ操作できます' });
          if (room.players.length < 3 || room.players.length > 4) {
            return cb?.({ ok: false, error: 'カタンは3〜4人で開始してください（CPUを追加できます）' });
          }
          if (room.botTimer) { clearTimeout(room.botTimer); room.botTimer = null; }
          const isSf = room.gameMode === 'seafarers' || room.gameMode === 'ck_seafarers';
          const boardToUse = (ev === 'start_game' || (ev === 'rematch' && data?.sameMap))
            ? room.previewBoard
            : generateBoard({ centerDesert: !!room.centerDesert, seafarers: isSf, seafarersScenario: room.seafarersScenario || 'new_shores' });
          room.previewBoard = boardToUse;
          room.game = new CatanGame(room.players, boardToUse, { showWinProbInGame: room.showWinProbInGame, showLuckInGame: room.showLuckInGame !== false, allowAiAssist: !!room.allowAiAssist, allowActionEval: !!room.allowActionEval, mode: room.gameMode || 'standard', seafarersScenario: room.seafarersScenario || 'new_shores' });
          recordMatchStart(room);
          cb?.({ ok: true });
          hostBroadcastState();
          scheduleBot();
          return;
        }

        if (ev === 'game_action') {
          if (isHost) {
            try {
              const res = executeHostAction(myId, data);
              cb?.(res);
            } catch (err) {
              cb?.({ ok: false, error: err.message });
            }
          } else {
            sendRpcToHost('game_action', data, cb);
          }
          return;
        }

        if (ev === 'chat_message') {
          if (isHost && room && room.game) {
            const pl = room.players.find((p) => p.id === myId);
            const clean = String(data?.text || '').trim().slice(0, 120);
            if (pl && clean) {
              room.game.addLog('💬 ' + pl.name + ': ' + clean);
              hostBroadcastState();
            }
          } else {
            sendRpcToHost('chat_message', data);
          }
        }
      },
    };

    // 自動接続イベント発火
    setTimeout(() => fire('connect'), 50);
    return sock;
  };
})(window);
`;

fs.writeFileSync(path.join(DOCS, 'realtime-transport.js'), realtimeTransport, 'utf8');

// 3. style.css / i18n.js / app.js を docs/ へコピー
fs.copyFileSync(path.join(ROOT, 'public/style.css'), path.join(DOCS, 'style.css'));
fs.copyFileSync(path.join(ROOT, 'public/i18n.js'), path.join(DOCS, 'i18n.js'));
fs.copyFileSync(path.join(ROOT, 'public/app.js'), path.join(DOCS, 'app.js'));

// 4. docs/index.html（相対パス + キャッシュバスター + Supabase CDN + catan-engine.js + realtime-transport.js）
const buildVer = Date.now().toString(36);
const indexHtml = read('public/index.html')
  .replace('href="/style.css"', `href="./style.css?v=${buildVer}"`)
  .replace(
    '<script src="/socket.io/socket.io.js"></script>\n  <script src="/i18n.js"></script>\n  <script src="/app.js"></script>',
    `<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
  <script src="./catan-engine.js?v=${buildVer}"></script>
  <script src="./realtime-transport.js?v=${buildVer}"></script>
  <script src="./i18n.js?v=${buildVer}"></script>
  <script src="./app.js?v=${buildVer}"></script>`
  );

fs.writeFileSync(path.join(DOCS, 'index.html'), indexHtml, 'utf8');
console.log('✅ Built GitHub Pages static bundle in docs/ (index.html, style.css, app.js, catan-engine.js, realtime-transport.js)');
