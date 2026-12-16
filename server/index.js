// オンラインカタン サーバー（Express + Socket.IO / 6桁ルームコード対戦）
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const express = require('express');
const { Server } = require('socket.io');
const { CatanGame } = require('./game/engine');
const { generateBoard } = require('./game/board');
const { stepBot } = require('./game/bot');

const PORT = process.env.PORT || 3000;
const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, '..', 'public')));

// ルーム管理: code (6桁文字列) -> room
const rooms = new Map();
const BOT_NAMES = ['kozy', '藤川天', 'りっこ28', 'CPU4'];

function generateRoomCode() {
  for (let i = 0; i < 1000; i++) {
    const code = String(100000 + Math.floor(Math.random() * 900000));
    if (!rooms.has(code)) return code;
  }
  return String(Math.floor(100000 + Math.random() * 900000));
}

function makePlayerId() {
  return 'p_' + crypto.randomBytes(6).toString('hex');
}

function getActiveRoomsList() {
  const list = [];
  for (const room of rooms.values()) {
    const host = room.players.find((p) => p.id === room.hostId) || room.players[0];
    list.push({
      code: room.code,
      hostName: host ? host.name : 'Host',
      gameMode: room.gameMode || 'standard',
      started: !!room.game,
      finished: room.game?.phase === 'finished',
      turnNumber: room.game?.turnNumber || 0,
      players: room.players.map((p) => ({
        name: p.name,
        isBot: !!p.isBot,
        connected: p.isBot ? true : !!p.socketId,
      })),
    });
  }
  return list;
}

function broadcastRoomsList() {
  io.emit('rooms_list', getActiveRoomsList());
}

function broadcastRoom(room) {
  broadcastRoomsList();
  const lobbyPayload = {
    code: room.code,
    hostId: room.hostId,
    started: !!room.game,
    showWinProbInGame: !!room.showWinProbInGame,
    showLuckInGame: room.showLuckInGame !== false,
    allowAiAssist: !!room.allowAiAssist,
    allowActionEval: !!room.allowActionEval,
    previewBoard: room.game ? null : room.previewBoard,
    centerDesert: !!room.centerDesert,
    gameMode: room.gameMode || 'standard',
    seafarersScenario: room.seafarersScenario || 'new_shores',
    pendingRejoins: (room.pendingRejoins || []).map((r) => ({
      reqId: r.reqId,
      targetPlayerId: r.targetPlayerId,
      targetPlayerName: r.targetPlayerName,
      requesterName: r.requesterName,
    })),
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      isBot: p.isBot,
      connected: p.isBot ? true : !!p.socketId,
    })),
  };

  for (const p of room.players) {
    if (p.isBot || !p.socketId) continue;
    const sock = io.sockets.sockets.get(p.socketId);
    if (!sock) continue;
    sock.emit('room_update', {
      lobby: lobbyPayload,
      me: { id: p.id, name: p.name },
      game: room.game ? room.game.getPublicState(p.id) : null,
    });
  }
}

function scheduleBotIfNeeded(room, delayMs = 1200) {
  if (!room.game || room.game.phase === 'finished') return;
  if (room.botTimer) return;

  room.botTimer = setTimeout(() => {
    room.botTimer = null;
    if (!room.game || room.game.phase === 'finished') return;
    try {
      const prevRollSeq = room.game.rollSeq;
      const acted = stepBot(room.game);
      if (acted) {
        broadcastRoom(room);
        const rolledNow = room.game.rollSeq !== prevRollSeq;
        scheduleBotIfNeeded(room, rolledNow ? 1900 : 1200);
      }
    } catch (err) {
      console.error('[Bot Error]', err.message);
      // Botエラー時にゲームがフリーズしないよう安全リカバリ
      try {
        const g = room.game;
        const cur = g && g.currentPlayer();
        if (cur && cur.isBot) {
          if (g.phase === 'order_roll') g.rollForOrder(cur.id);
          else if (g.phase === 'pre_roll') g.rollDice(cur.id);
          else if (g.phase === 'main') g.endTurn(cur.id);
          broadcastRoom(room);
          scheduleBotIfNeeded(room, 1200);
        }
      } catch (_) {}
    }
  }, delayMs);
}

io.on('connection', (socket) => {
  let currentRoomCode = null;
  let currentPlayerId = null;

  socket.emit('rooms_list', getActiveRoomsList());
  socket.on('list_rooms', (_, cb) => {
    cb?.({ ok: true, rooms: getActiveRoomsList() });
  });

  socket.on('create_room', ({ name }, cb) => {
    const cleanName = String(name || '').trim().slice(0, 16);
    if (!cleanName) return cb?.({ ok: false, error: '名前を入力してください' });

    const code = generateRoomCode();
    const playerId = makePlayerId();
    const room = {
      code,
      hostId: playerId,
      players: [{ id: playerId, name: cleanName, isBot: false, socketId: socket.id }],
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
      createdAt: Date.now(),
    };
    rooms.set(code, room);
    currentRoomCode = code;
    currentPlayerId = playerId;
    socket.join(code);

    cb?.({ ok: true, code, playerId });
    broadcastRoom(room);
  });

  socket.on('join_room', ({ code, name, reconnectPlayerId, autoReconnect }, cb) => {
    const cleanCode = String(code || '').replace(/\D/g, '').slice(0, 6);
    if (cleanCode.length !== 6) {
      return cb?.({ ok: false, error: '部屋コードは6桁の数字で入力してください' });
    }
    const room = rooms.get(cleanCode);
    if (!room) {
      return cb?.({ ok: false, error: `部屋コード「${cleanCode}」が見つかりません` });
    }

    const cleanName = String(name || '').trim().slice(0, 16);
    const byId = reconnectPlayerId
      ? room.players.find((p) => p.id === reconnectPlayerId && !p.isBot)
      : null;
    const byName = cleanName
      ? (room.players.find((p) => !p.isBot && p.name === cleanName && p.id !== room.hostId)
        || room.players.find((p) => !p.isBot && !p.socketId && p.name === cleanName))
      : null;
    const matched = byId || byName;

    if (matched) {
      // リロード自動復帰・ロビー中・ホスト自身の復帰は即時許可
      const isAutoOrHost = !!autoReconnect || !room.game || matched.id === room.hostId;
      if (isAutoOrHost) {
        matched.socketId = socket.id;
        currentRoomCode = cleanCode;
        currentPlayerId = matched.id;
        socket.join(cleanCode);
        cb?.({ ok: true, code: cleanCode, playerId: matched.id, rejoined: true });
        broadcastRoom(room);
        scheduleBotIfNeeded(room);
        return;
      }
      // 試合中の手動再入室はルームマスターの承諾が必要
      if (!room.pendingRejoins) room.pendingRejoins = [];
      room.pendingRejoins = room.pendingRejoins.filter((r) => r.targetPlayerId !== matched.id);
      const reqId = `rj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const timer = setTimeout(() => {
        const idx = room.pendingRejoins.findIndex((r) => r.reqId === reqId);
        if (idx >= 0) {
          const [expired] = room.pendingRejoins.splice(idx, 1);
          expired.cb?.({ ok: false, error: 'ルームマスターの応答がタイムアウトしました' });
          broadcastRoom(room);
        }
      }, 60000);
      room.pendingRejoins.push({
        reqId,
        targetPlayerId: matched.id,
        targetPlayerName: matched.name,
        requesterName: cleanName || matched.name,
        socketId: socket.id,
        cb,
        timer,
        attachSocket: () => {
          matched.socketId = socket.id;
          currentRoomCode = cleanCode;
          currentPlayerId = matched.id;
          socket.join(cleanCode);
        },
      });
      broadcastRoom(room);
      return;
    }

    if (!cleanName) return cb?.({ ok: false, error: '名前を入力してください' });

    if (room.game) {
      return cb?.({ ok: false, error: 'この部屋はすでにゲームが始まっています（以前と同じ名前なら再入室を申請できます）' });
    }

    if (room.players.length >= 4) {
      return cb?.({ ok: false, error: 'この部屋は満員（4人）です' });
    }

    const playerId = makePlayerId();
    room.players.push({ id: playerId, name: cleanName, isBot: false, socketId: socket.id });
    currentRoomCode = cleanCode;
    currentPlayerId = playerId;
    socket.join(cleanCode);

    cb?.({ ok: true, code: cleanCode, playerId });
    broadcastRoom(room);
  });

  socket.on('respond_rejoin', ({ reqId, approve }, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostId !== currentPlayerId) return cb?.({ ok: false, error: 'ホストのみ操作できます' });
    const list = room.pendingRejoins || [];
    const idx = list.findIndex((r) => r.reqId === reqId);
    if (idx < 0) return cb?.({ ok: false, error: '該当する再入室申請がありません' });
    const [req] = list.splice(idx, 1);
    clearTimeout(req.timer);
    if (approve) {
      req.attachSocket?.();
      req.cb?.({ ok: true, code: room.code, playerId: req.targetPlayerId, rejoined: true });
      if (room.game) room.game.addLog(`🔑 ${req.targetPlayerName} がルームマスターの承諾を得て再入室しました。`);
    } else {
      req.cb?.({ ok: false, error: 'ルームマスターにより再入室が拒否されました' });
    }
    cb?.({ ok: true });
    broadcastRoom(room);
    scheduleBotIfNeeded(room);
  });

  socket.on('leave_room', (_, cb) => {
    const room = rooms.get(currentRoomCode);
    if (room && currentPlayerId) {
      if (!room.game) {
        room.players = room.players.filter((p) => p.id !== currentPlayerId);
        if (room.hostId === currentPlayerId) {
          const nextHost = room.players.find((p) => !p.isBot);
          if (nextHost) room.hostId = nextHost.id;
        }
        if (room.players.every((p) => p.isBot)) {
          if (room.botTimer) clearTimeout(room.botTimer);
          rooms.delete(currentRoomCode);
          broadcastRoomsList();
        } else {
          broadcastRoom(room);
        }
      } else {
        const pl = room.players.find((p) => p.id === currentPlayerId);
        if (pl) pl.socketId = null;
        broadcastRoom(room);
      }
      socket.leave(currentRoomCode);
    }
    currentRoomCode = null;
    currentPlayerId = null;
    cb?.({ ok: true });
  });

  socket.on('add_bot', (_, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostId !== currentPlayerId) return cb?.({ ok: false, error: 'ホストのみ操作できます' });
    if (room.game) return cb?.({ ok: false, error: 'ゲーム開始後は追加できません' });
    if (room.players.length >= 4) return cb?.({ ok: false, error: '最大4人までです' });

    const usedNames = new Set(room.players.map((p) => p.name));
    const botName = BOT_NAMES.find((n) => !usedNames.has(n)) || `ボット${room.players.length + 1}`;
    room.players.push({ id: makePlayerId(), name: botName, isBot: true, socketId: null });
    cb?.({ ok: true });
    broadcastRoom(room);
  });

  socket.on('remove_bot', ({ botId }, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostId !== currentPlayerId) return cb?.({ ok: false, error: 'ホストのみ操作できます' });
    if (room.game) return cb?.({ ok: false, error: 'ゲーム開始後は削除できません' });
    room.players = room.players.filter((p) => !(p.id === botId && p.isBot));
    cb?.({ ok: true });
    broadcastRoom(room);
  });

  socket.on('reroll_map', (_, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostId !== currentPlayerId) return cb?.({ ok: false, error: 'ホストのみマップを作り直せます' });
    if (room.game) return cb?.({ ok: false, error: 'ゲーム開始後は変更できません' });
    const isSf = room.gameMode === 'seafarers' || room.gameMode === 'ck_seafarers';
    room.previewBoard = generateBoard({ centerDesert: !!room.centerDesert, seafarers: isSf, seafarersScenario: room.seafarersScenario || 'new_shores' });
    cb?.({ ok: true });
    broadcastRoom(room);
  });

  socket.on('set_sf_scenario', (data, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostId !== currentPlayerId) return cb?.({ ok: false, error: 'ホストのみ変更できます' });
    if (room.game) return cb?.({ ok: false, error: 'ゲーム開始後は変更できません' });
    const valid = ['new_shores', 'four_islands', 'through_desert', 'fog_islands', 'forgotten_tribe', 'cloth_for_catan', 'pirate_islands', 'new_world'];
    if (!valid.includes(data?.scenario)) return cb?.({ ok: false, error: '無効なマップです' });
    room.seafarersScenario = data.scenario;
    const isSf = room.gameMode === 'seafarers' || room.gameMode === 'ck_seafarers';
    if (isSf) {
      room.previewBoard = generateBoard({ centerDesert: !!room.centerDesert, seafarers: true, seafarersScenario: room.seafarersScenario });
    }
    cb?.({ ok: true, seafarersScenario: room.seafarersScenario });
    broadcastRoom(room);
  });

  socket.on('toggle_center_desert', (_, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostId !== currentPlayerId) return cb?.({ ok: false, error: 'ホストのみ変更できます' });
    if (room.game) return cb?.({ ok: false, error: 'ゲーム開始後は変更できません' });
    room.centerDesert = !room.centerDesert;
    const isSf = room.gameMode === 'seafarers' || room.gameMode === 'ck_seafarers';
    room.previewBoard = generateBoard({ centerDesert: room.centerDesert, seafarers: isSf, seafarersScenario: room.seafarersScenario || 'new_shores' });
    cb?.({ ok: true, centerDesert: room.centerDesert });
    broadcastRoom(room);
  });

  socket.on('toggle_win_prob', (_, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostId !== currentPlayerId) return cb?.({ ok: false, error: 'ホストのみ変更できます' });
    room.showWinProbInGame = !room.showWinProbInGame;
    if (room.game) room.game.showWinProbInGame = room.showWinProbInGame;
    cb?.({ ok: true, showWinProbInGame: room.showWinProbInGame });
    broadcastRoom(room);
  });

  socket.on('toggle_luck_display', (_, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostId !== currentPlayerId) return cb?.({ ok: false, error: 'ホストのみ変更できます' });
    room.showLuckInGame = room.showLuckInGame === false;
    if (room.game) room.game.showLuckInGame = room.showLuckInGame;
    cb?.({ ok: true, showLuckInGame: room.showLuckInGame });
    broadcastRoom(room);
  });

  socket.on('toggle_ai_assist', (_, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostId !== currentPlayerId) return cb?.({ ok: false, error: 'ホストのみ変更できます' });
    room.allowAiAssist = !room.allowAiAssist;
    if (room.game) room.game.allowAiAssist = room.allowAiAssist;
    cb?.({ ok: true, allowAiAssist: room.allowAiAssist });
    broadcastRoom(room);
  });

  socket.on('toggle_action_eval', (_, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostId !== currentPlayerId) return cb?.({ ok: false, error: 'ホストのみ変更できます' });
    room.allowActionEval = !room.allowActionEval;
    if (room.game) room.game.allowActionEval = room.allowActionEval;
    cb?.({ ok: true, allowActionEval: room.allowActionEval });
    broadcastRoom(room);
  });

  socket.on('toggle_game_mode', (data, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostId !== currentPlayerId) return cb?.({ ok: false, error: 'ホストのみ変更できます' });
    if (room.game) return cb?.({ ok: false, error: 'ゲーム開始後は変更できません' });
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
    broadcastRoom(room);
  });

  socket.on('start_game', (_, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostId !== currentPlayerId) return cb?.({ ok: false, error: 'ホストのみ開始できます' });
    if (room.players.length < 3 || room.players.length > 4) {
      return cb?.({ ok: false, error: 'カタンは3人〜4人で開始してください（CPUを追加できます）' });
    }
    room.game = new CatanGame(room.players, room.previewBoard, { showWinProbInGame: room.showWinProbInGame, showLuckInGame: room.showLuckInGame !== false, allowAiAssist: !!room.allowAiAssist, allowActionEval: !!room.allowActionEval, mode: room.gameMode || 'standard', seafarersScenario: room.seafarersScenario || 'new_shores' });
    cb?.({ ok: true });
    broadcastRoom(room);
    scheduleBotIfNeeded(room);
  });

  socket.on('rematch', (data, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostId !== currentPlayerId) return cb?.({ ok: false, error: 'ホストのみ再戦できます' });
    if (room.botTimer) {
      clearTimeout(room.botTimer);
      room.botTimer = null;
    }
    const isSf = room.gameMode === 'seafarers' || room.gameMode === 'ck_seafarers';
    const boardToUse = data?.sameMap && room.previewBoard
      ? room.previewBoard
      : generateBoard({ centerDesert: !!room.centerDesert, seafarers: isSf, seafarersScenario: room.seafarersScenario || 'new_shores' });
    room.previewBoard = boardToUse;
    room.game = new CatanGame(room.players, boardToUse, { showWinProbInGame: room.showWinProbInGame, showLuckInGame: room.showLuckInGame !== false, allowAiAssist: !!room.allowAiAssist, allowActionEval: !!room.allowActionEval, mode: room.gameMode || 'standard', seafarersScenario: room.seafarersScenario || 'new_shores' });
    cb?.({ ok: true });
    broadcastRoom(room);
    scheduleBotIfNeeded(room);
  });

  socket.on('return_to_lobby', (_, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || room.hostId !== currentPlayerId) return cb?.({ ok: false, error: 'ホストのみ操作できます' });
    if (room.botTimer) {
      clearTimeout(room.botTimer);
      room.botTimer = null;
    }
    room.game = null;
    const isSf = room.gameMode === 'seafarers' || room.gameMode === 'ck_seafarers';
    room.previewBoard = generateBoard({ centerDesert: !!room.centerDesert, seafarers: isSf, seafarersScenario: room.seafarersScenario || 'new_shores' });
    cb?.({ ok: true });
    broadcastRoom(room);
  });

  socket.on('game_action', (payload, cb) => {
    const room = rooms.get(currentRoomCode);
    if (!room || !room.game) return cb?.({ ok: false, error: 'ゲームが開始されていません' });

    const g = room.game;
    const pid = currentPlayerId;

    try {
      let extra = {};
      switch (payload.type) {
        case 'roll_for_order':
          g.rollForOrder(pid);
          break;
        case 'place_setup_settlement':
          g.placeSetupSettlement(pid, payload.vertexId);
          break;
        case 'place_setup_road':
          g.placeSetupRoad(pid, payload.edgeId);
          break;
        case 'roll_dice':
          g.rollDice(pid);
          break;
        case 'discard_resources':
          g.discardResources(pid, payload.discards);
          break;
        case 'move_robber':
          g.moveRobber(pid, payload.hexId);
          break;
        case 'cancel_robber_move':
          g.cancelRobberMove(pid);
          break;
        case 'steal_from': {
          const stolenResource = g.stealFrom(pid, payload.targetId);
          extra.stolenResource = stolenResource;
          break;
        }
        case 'build_road':
          g.buildRoad(pid, payload.edgeId, g.phase === 'road_building');
          break;
        case 'build_ship':
          g.buildShip(pid, payload.edgeId, g.phase === 'road_building');
          break;
        case 'move_ship':
          g.moveShip(pid, payload.fromEdgeId, payload.toEdgeId);
          break;
        case 'choose_gold':
          g.chooseGoldResource(pid, payload.resource);
          break;
        case 'build_settlement':
          g.buildSettlement(pid, payload.vertexId);
          break;
        case 'build_city':
          g.buildCity(pid, payload.vertexId);
          break;
        case 'buy_dev_card':
          g.buyDevCard(pid);
          break;
        case 'play_dev_card':
          g.playDevCard(pid, payload.cardId, payload.options || {});
          break;
        case 'bank_trade':
          g.bankTrade(pid, payload.give, payload.want);
          break;
        case 'propose_trade':
          g.proposeTrade(pid, payload.give, payload.want, payload.targetId || null);
          break;
        case 'respond_trade':
          g.respondTrade(pid, !!payload.accept);
          break;
        case 'confirm_trade':
          g.confirmTrade(pid, payload.targetId);
          break;
        case 'cancel_trade':
          g.cancelTrade(pid);
          break;
        case 'build_knight':
          g.buildKnight(pid, payload.vertexId);
          break;
        case 'activate_knight':
          g.activateKnight(pid, payload.vertexId);
          break;
        case 'promote_knight':
          g.promoteKnight(pid, payload.vertexId);
          break;
        case 'knight_chase_robber':
          g.knightChaseRobber(pid, payload.vertexId);
          break;
        case 'upgrade_city_track':
          g.upgradeCityTrack(pid, payload.track);
          break;
        case 'build_city_wall':
          g.buildCityWall(pid, payload.vertexId);
          break;
        case 'play_progress_card':
          g.playProgressCard(pid, payload.cardId, payload.options || payload.payload || {});
          break;
        case 'place_free_knight':
          g.placeFreeKnight(pid, payload.vertexId);
          break;
        case 'choose_deserter_knight':
          g.chooseDeserterKnight(pid, payload.vertexId);
          break;
        case 'move_knight':
          g.moveKnight(pid, payload.fromVertexId, payload.toVertexId);
          break;
        case 'choose_aqueduct':
          g.chooseAqueductResource(pid, payload.resource);
          break;
        case 'discard_progress_card':
          g.discardProgressCard(pid, payload.cardId);
          break;
        case 'choose_barbarian_city':
          g.chooseBarbarianCity(pid, payload.vertexId);
          break;
        case 'steal_spy_card':
          g.stealSpyCard(pid, payload.targetCardId);
          break;
        case 'choose_metropolis_city':
          g.chooseMetropolisCity(pid, payload.vertexId);
          break;
        case 'end_turn':
          g.endTurn(pid);
          break;
        case 'undo':
          g.undoLastAction(pid);
          break;
        default:
          throw new Error('不明なアクションです');
      }
      cb?.({ ok: true, ...extra });
      broadcastRoom(room);
      scheduleBotIfNeeded(room);
    } catch (err) {
      cb?.({ ok: false, error: err.message });
    }
  });

  socket.on('chat_message', ({ text }) => {
    const room = rooms.get(currentRoomCode);
    if (!room) return;
    const p = room.players.find((pl) => pl.id === currentPlayerId);
    const clean = String(text || '').trim().slice(0, 120);
    if (!p || !clean) return;
    if (room.game) {
      room.game.addLog(`💬 ${p.name}: ${clean}`);
      broadcastRoom(room);
    }
  });

  socket.on('disconnect', () => {
    if (!currentRoomCode) return;
    const room = rooms.get(currentRoomCode);
    if (!room) return;
    const p = room.players.find((pl) => pl.id === currentPlayerId);
    if (p) p.socketId = null;

    // ロビー中で全員退出したら部屋を削除
    const anyHumanOnline = room.players.some((pl) => !pl.isBot && pl.socketId);
    if (!anyHumanOnline && !room.game) {
      rooms.delete(currentRoomCode);
      broadcastRoomsList();
    } else {
      broadcastRoom(room);
    }
  });
});

server.listen(PORT, () => {
  console.log(`🏝️ オンラインカタン サーバー起動: http://localhost:${PORT}`);
});
