// オンラインカタン クライアント（SVG盤面・6桁ルーム・運カウンター）
(() => {
  const socket = io();
  const i18n = window.CatanI18n;
  const t = (k, vars) => (i18n ? i18n.t(k, vars) : k);
  const rName = (r) => (i18n ? i18n.resMeta(r).name : RES_META[r]?.name || r);
  const rShort = (r) => (i18n ? i18n.resMeta(r).short : RES_META[r]?.short || r);

  const RESOURCES = ['wood', 'brick', 'sheep', 'wheat', 'ore'];
  const COMMODITIES = ['cloth', 'paper', 'coin'];
  const isCkGame = (g) => !!(g && (g.isCk || g.mode === 'ck' || g.mode === 'ck_seafarers'));
  const isSfGame = (g) => !!(g && (g.isSeafarers || g.mode === 'seafarers' || g.mode === 'ck_seafarers'));
  const RES_META = {
    wood: { name: '木材', short: '木', icon: '🌲', color: '#2d6a4f', hexFill: '#2f6f4e' },
    brick: { name: 'レンガ', short: '煉', icon: '🧱', color: '#b5443a', hexFill: '#c45b42' },
    sheep: { name: '羊毛', short: '羊', icon: '🐑', color: '#52b788', hexFill: '#7bc47f' },
    wheat: { name: '小麦', short: '麦', icon: '🌾', color: '#d4a017', hexFill: '#e9c46a' },
    ore: { name: '鉄鉱石', short: '鉄', icon: '⛰️', color: '#64748b', hexFill: '#7a8796' },
    desert: { name: '砂漠', short: '砂', icon: '🏜️', color: '#c2a878', hexFill: '#d9c398' },
    sea: { name: '海', short: '海', icon: '🌊', color: '#0369a1', hexFill: '#0c4a6e' },
    gold: { name: '黄金の川', short: '金', icon: '🪙', color: '#b45309', hexFill: '#d97706' },
    fog: { name: '霧の島', short: '霧', icon: '🌫️', color: '#475569', hexFill: '#64748b' },
  };
  const COMM_META = {
    cloth: { name: '布', short: '布', icon: '🧣', color: '#ca8a04' },
    paper: { name: '紙', short: '紙', icon: '📜', color: '#059669' },
    coin: { name: '貨幣', short: '貨', icon: '🪙', color: '#52657a' },
  };
  const cardMeta = (k) => {
    const base = RES_META[k] || COMM_META[k] || { name: k, short: k, icon: '🃏', color: '#475569' };
    return { ...base, name: rName(k), short: rShort(k) };
  };
  const ckCardInfo = (c) => {
    const loc = i18n && i18n.ckCard ? i18n.ckCard(c.type) : null;
    return {
      icon: c.meta?.icon || '📜',
      name: (loc && loc.name) || c.meta?.name || c.type,
      desc: (loc && loc.desc) || c.meta?.desc || '',
    };
  };
  const ckEventLabel = (face) => {
    const keyMap = { barbarian: 'ckEvBarbarian', trade: 'ckEvTrade', science: 'ckEvScience', politics: 'ckEvPolitics' };
    return keyMap[face] ? t(keyMap[face]) : '';
  };
  const ckTrackName = (tk) => {
    const keyMap = { trade: 'ckTrackTrade', science: 'ckTrackScience', politics: 'ckTrackPolitics' };
    return keyMap[tk] ? t(keyMap[tk]) : tk;
  };
  const ckTrackLv3 = (tk) => {
    const keyMap = { trade: 'ckLv3Trade', science: 'ckLv3Science', politics: 'ckLv3Politics' };
    return keyMap[tk] ? t(keyMap[tk]) : '';
  };
  const cardCount = (p, k) => (COMMODITIES.includes(k) ? (p?.commodities?.[k] || 0) : (p?.resources?.[k] || 0));
  const activeCardKeys = () => (isCkGame(state.game) ? [...RESOURCES, ...COMMODITIES] : RESOURCES);
  const CK_EVENT_ICONS = {
    barbarian: { icon: '⛵', label: '蛮族前進！', bg: '#1e293b' },
    trade: { icon: '🟡', label: '商業（布）', bg: '#854d0e' },
    science: { icon: '🟢', label: '科学（紙）', bg: '#065f46' },
    politics: { icon: '🔵', label: '政治（貨幣）', bg: '#1e3a8a' },
  };
  const CK_TRACK_UI = [
    { key: 'trade', name: '商業', icon: '🟡', comm: 'cloth', lv3: '交易品2:1交換' },
    { key: 'science', name: '科学', icon: '🟢', comm: 'paper', lv3: '水道橋（出目外れで+1資源）' },
    { key: 'politics', name: '政治', icon: '🔵', comm: 'coin', lv3: '強騎士(Lv3)解禁' },
  ];
  const DICE_PIPS = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1 };

  let state = {
    lobby: null,
    me: null,
    game: null,
    buildMode: null, // 'road' | 'settlement' | 'city' | 'ck_*' | null
    pendingProgressCardId: null,
    moveKnightFromId: null,
    inventorHex1: null,
    pendingConfirm: null, // { type: 'setup_settlement'|'setup_road'|'end_turn', vertexId?, edgeId? }
    modalType: null,
    finishedShown: false,
    lastAnimatedRollSeq: 0,
    diceLandedSeq: 0,
    activeGainFxSeq: 0,
    lastAnimatedEventSeq: 0,
    lastSeenChatLogId: 0,
    lastSeenTradeId: 0,
    lastMyTurnKey: '',
    stealAnimating: false,
    diceRolling: false,
    openVpPlayerId: null,
    showActionEval: false,
    showAiAssist: false,
    lastActionEvalSeq: 0,
    selectedChartIdx: null,
  };

  let actionEvalTimer = null;
  function triggerActionEvalBadge(ev) {
    if (!state.showActionEval || !ev || !ev.seq || ev.seq <= state.lastActionEvalSeq) return;
    state.lastActionEvalSeq = ev.seq;
    const el = $('action-eval-toast');
    if (!el) return;
    clearTimeout(actionEvalTimer);
    const d = ev.delta || 0;
    const sign = d > 0 ? `+${d}%` : (d < 0 ? `${d}%` : '±0.0%');
    const cls = d >= 0.5 ? 'eval-pos' : (d <= -0.5 ? 'eval-neg' : 'eval-zero');
    el.className = `action-eval-toast ${cls}`;
    el.innerHTML = `<span class="eval-act">${escapeHtml(ev.action)}</span><strong class="eval-val">${sign}</strong>`;
    actionEvalTimer = setTimeout(() => {
      el.classList.add('hidden');
    }, 2600);
  }

  function updateActionEvalButtons() {
    const isHost = !!(state.lobby && state.me && state.lobby.hostId === state.me.id);
    const label = state.showActionEval ? t('actionEvalOn') : t('actionEvalOff');
    const btnLobby = $('btn-toggle-action-eval');
    if (btnLobby) {
      btnLobby.textContent = label;
      btnLobby.className = `btn btn-sm ${state.showActionEval ? 'btn-emerald' : 'btn-outline'}`;
      btnLobby.disabled = !isHost;
    }
    const btnModal = $('btn-modal-toggle-action-eval');
    if (btnModal) {
      btnModal.textContent = state.showActionEval ? t('actionEvalShortOn') : t('actionEvalShortOff');
      btnModal.className = `btn btn-sm ${state.showActionEval ? 'btn-emerald' : 'btn-outline'}`;
      btnModal.disabled = !isHost;
    }
    const assistLbl = state.showAiAssist ? t('aiAssistOn') : t('aiAssistOff');
    const btnAssistLobby = $('btn-toggle-ai-assist');
    if (btnAssistLobby) {
      btnAssistLobby.textContent = assistLbl;
      btnAssistLobby.className = `btn btn-sm ${state.showAiAssist ? 'btn-emerald' : 'btn-outline'}`;
      btnAssistLobby.disabled = !isHost;
    }
    const btnAssistModal = $('btn-modal-toggle-ai-assist');
    if (btnAssistModal) {
      btnAssistModal.textContent = assistLbl;
      btnAssistModal.className = `btn btn-sm ${state.showAiAssist ? 'btn-emerald' : 'btn-outline'}`;
      btnAssistModal.disabled = !isHost;
    }
  }

  window._toggleAiAssist = () => {
    socket.emit('toggle_ai_assist', {}, (res) => {
      if (!res?.ok) showToast(res?.error || 'ホストのみ変更できます');
      else {
        showToast(res.allowAiAssist ? t('aiAssistOn') : t('aiAssistOff'), res.allowAiAssist);
        setTimeout(() => { if (state.modalType === 'settings') openSettingsModal(); }, 120);
      }
    });
  };

  const L = (ja, en, es) => {
    const lang = i18n ? i18n.getLang() : 'ja';
    return lang === 'en' ? en : (lang === 'es' ? es : ja);
  };

  function applyStaticI18n() {
    const lang = i18n ? i18n.getLang() : 'ja';
    document.title = L('オンラインカタン｜6桁ルーム対戦＆運カウンター', 'Online Catan | 6-Digit Room & Luck Counter', 'Catan Online | Sala de 6 Dígitos y Contador de Suerte');
    document.querySelectorAll('.lang-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.lang === lang);
    });
    const setTxt = (id, key) => { const el = $(id); if (el) el.textContent = t(key); };
    const setPh = (id, key) => { const el = $(id); if (el) el.placeholder = t(key); };
    setTxt('i18n-app-title', 'appTitle');
    setTxt('i18n-app-sub', 'appSub');
    setTxt('i18n-label-name', 'labelName');
    setPh('input-name', 'phName');
    setTxt('btn-create-room', 'btnCreate');
    setTxt('i18n-or-divider', 'orDivider');
    setPh('input-code', 'phCode');
    setTxt('btn-join-room', 'btnJoin');
    setTxt('i18n-feat1', 'feat1');
    setTxt('i18n-feat2', 'feat2');
    setTxt('i18n-feat3', 'feat3');
    setTxt('i18n-feat4', 'feat4');
    if ($('btn-world-history')) $('btn-world-history').textContent = L('📊 世界の戦績＆対戦履歴', '📊 World Stats & Match Log', '📊 Estadísticas Mundiales e Historial');
    if ($('i18n-active-rooms-title')) $('i18n-active-rooms-title').textContent = L('🟢 開催中のルーム', '🟢 Active Rooms', '🟢 Salas Activas');
    if (typeof renderActiveRoomsList === 'function') renderActiveRoomsList();
    setTxt('i18n-lobby-title', 'lobbyTitle');
    setTxt('btn-copy-code', 'btnCopy');
    setTxt('i18n-lobby-sub', 'lobbySub');
    setTxt('i18n-map-preview', 'mapPreview');
    setTxt('btn-reroll-map', 'btnReroll');
    setTxt('btn-add-bot', 'btnAddBot');
    setTxt('lobby-guest-wait', 'guestWait');
    setTxt('hdr-turn-prefix', 'turnPrefix');
    setTxt('btn-open-luck', 'btnLuck');
    setTxt('btn-open-log', 'btnLog');
    if ($('btn-open-log')) $('btn-open-log').title = L('ログ・チャット', 'Log & Chat', 'Registro y Chat');
    if ($('btn-open-settings')) $('btn-open-settings').title = L('試合設定（勝率・運・AIアシスト）', 'Match Settings (Win%, Luck, AI Assist)', 'Ajustes (Prob., Suerte, Asistente IA)');
    if ($('btn-open-rules')) $('btn-open-rules').title = L('ルール・建設コスト表', 'Rules & Build Costs', 'Reglas y Costos');
    if ($('btn-leave-game')) $('btn-leave-game').title = L('部屋を抜ける', 'Leave Room', 'Salir de la Sala');
    if ($('act-undo')) $('act-undo').title = L('直前の操作を取り消せます', 'Undo last action', 'Deshacer última acción');
    if ($('dice-display')) $('dice-display').title = L('直前のサイコロ出目（赤・黄・イベント）', 'Last dice roll (Red, Yellow, Event)', 'Última tirada (Rojo, Amarillo, Evento)');

    if ($('act-road')) $('act-road').innerHTML = `${t('actRoad')} <small>${t('costRoad')}</small>`;
    if ($('act-sf-move-ship')) $('act-sf-move-ship').textContent = L('🧭 船移動', '🧭 Move Ship', '🧭 Mover Barco');
    if ($('act-settlement')) $('act-settlement').innerHTML = `${t('actSettlement')} <small>${t('costSettlement')}</small>`;
    if ($('act-city')) $('act-city').innerHTML = `${t('actCity')} <small>${t('costCity')}</small>`;
    if ($('act-buy-dev')) $('act-buy-dev').innerHTML = `${t('actBuyDev')} <small>${t('costDev')}</small>`;
    setTxt('act-bank-trade', 'actBank');
    setTxt('act-player-trade', 'actTrade');
    setTxt('act-undo', 'actUndo');
    setTxt('act-end-turn', 'actEnd');
    setTxt('act-ck-knight', 'ckActKnight');
    setTxt('act-ck-dev', 'ckActDev');
    setTxt('btn-copy-invite', 'btnCopyInvite');
    setTxt('btn-leave-lobby', 'btnLeaveLobby');
    if ($('btn-mode-standard')) {
      $('btn-mode-standard').innerHTML = `<div class="mode-card-title">${t('modeStdTitle')}</div><div class="mode-card-sub">${t('modeStdSub')}</div>`;
    }
    if ($('btn-mode-ck')) {
      $('btn-mode-ck').innerHTML = `<div class="mode-card-title">${t('modeCkTitle')}</div><div class="mode-card-sub">${t('modeCkSub')}</div>`;
    }
    if ($('btn-mode-seafarers')) {
      $('btn-mode-seafarers').innerHTML = `<div class="mode-card-title">${L('⛵ 航海者版', '⛵ Seafarers', '⛵ Navegantes')}</div><div class="mode-card-sub">${L('13点先取・船/海賊/黄金河', '13 VP · Ships / Pirate / Gold', '13 PV · Barcos / Pirata / Oro')}</div>`;
    }
    if ($('btn-mode-ck-seafarers')) {
      $('btn-mode-ck-seafarers').innerHTML = `<div class="mode-card-title">${L('⚔️⛵ 騎士×航海者', '⚔️⛵ C&K × Seafarers', '⚔️⛵ C&C × Navegantes')}</div><div class="mode-card-sub">${L('15点先取・両拡張フル搭載', '15 VP · Both Expansions', '15 PV · Ambas Expansiones')}</div>`;
    }
    updateActionEvalButtons();
  }

  window._setLang = (lang) => {
    if (i18n) i18n.setLang(lang);
    applyStaticI18n();
    if (state.lobby && !state.game) renderLobby();
    if (state.game) renderAll();
    if (state.modalType === 'rules') openRulesModal();
    if (state.modalType === 'settings') openSettingsModal();
    if (state.modalType === 'luck') openLuckModal();
  };

  window._toggleActionEval = () => {
    socket.emit('toggle_action_eval', {}, (res) => {
      if (!res?.ok) showToast(res?.error || 'ホストのみ変更できます');
      else {
        showToast(res.allowActionEval ? '⚡ 行動評価(+/-)モードをONにしました' : '行動評価(+/-)モードをOFFにしました', res.allowActionEval);
        setTimeout(() => { if (state.modalType === 'settings') openSettingsModal(); }, 120);
      }
    });
  };

  let eventFxTimer = null;
  function triggerEventEffect(ev) {
    if (!ev || !ev.seq || ev.seq <= state.lastAnimatedEventSeq) return;
    state.lastAnimatedEventSeq = ev.seq;

    const myId = state.me?.id;
    // 被害者専用エフェクト（盗賊で奪われたとき等）は本人以外には表示しない
    if (ev.onlyVictim && ev.victimId !== myId) return;

    let icon = ev.icon;
    let title = ev.title;
    let subtitle = ev.subtitle;
    let theme = ev.theme || 'gold';
    let shake = !!ev.shake;

    // 独占で自分が実際に資源を奪われた場合は、自分専用の被害エフェクトに切り替え！
    if (ev.kind === 'monopoly' && myId && ev.victimCounts && ev.victimCounts[myId] > 0) {
      const taken = ev.victimCounts[myId];
      icon = '😱';
      title = '独占で奪われた！！';
      subtitle = `${ev.actorName} に ${ev.resLabel} を ${taken}枚 すべて奪われました…`;
      theme = 'red';
      shake = true;
    }

    const overlay = $('event-fx-overlay');
    clearTimeout(eventFxTimer);
    overlay.innerHTML = `
      <div class="event-fx-card theme-${escapeHtml(theme)} ${shake ? 'shake-hit' : ''}">
        <div class="event-fx-icon">${icon}</div>
        <div class="event-fx-title">${escapeHtml(title)}</div>
        <div class="event-fx-sub">${escapeHtml(subtitle)}</div>
      </div>`;
    overlay.classList.remove('hidden');
    eventFxTimer = setTimeout(() => {
      overlay.classList.add('hidden');
    }, shake ? 2300 : 1850);
  }

  // 3x3 サイコロの目配置
  const PIP_MAP = {
    1: [4],
    2: [2, 6],
    3: [2, 4, 6],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };

  let diceAnimTimer = null;
  let diceLandTimer = null;
  let diceHideTimer = null;

  function renderBigDieHtml(val, colorClass, rolling) {
    const onSet = new Set(PIP_MAP[val] || []);
    let pips = '';
    for (let i = 0; i < 9; i++) {
      pips += `<span class="pip ${onSet.has(i) ? 'on' : ''}"></span>`;
    }
    return `<div class="big-die ${colorClass} ${rolling ? 'rolling' : ''}">${pips}</div>`;
  }

  function triggerDiceEffect(dice) {
    if (!dice || !dice.seq || dice.seq <= state.lastAnimatedRollSeq) return;
    state.lastAnimatedRollSeq = dice.seq;

    const overlay = $('dice-overlay');
    clearInterval(diceAnimTimer);
    clearTimeout(diceLandTimer);
    clearTimeout(diceHideTimer);

    const title = dice.kind === 'order'
      ? L(`🎲 順番決め：${escapeHtml(dice.rollerName)}`, `🎲 Turn Order: ${escapeHtml(dice.rollerName)}`, `🎲 Orden: ${escapeHtml(dice.rollerName)}`)
      : L(`🎲 ${escapeHtml(dice.rollerName)} のロール`, `🎲 ${escapeHtml(dice.rollerName)}'s Roll`, `🎲 Tirada de ${escapeHtml(dice.rollerName)}`);

    let ticks = 0;
    const renderStage = (v1, v2, rolling, done) => {
      const sum = v1 + v2;
      const isSeven = done && dice.kind !== 'order' && sum === 7;
      const evInfo = done && dice.eventFace ? CK_EVENT_ICONS[dice.eventFace] : null;
      const evHtml = dice.eventFace
        ? `<div class="big-die ${rolling ? 'rolling' : ''}" style="background:${evInfo ? evInfo.bg : '#1e293b'};display:flex;align-items:center;justify-content:center;font-size:2rem;border:2px solid rgba(255,255,255,0.4)">${done && evInfo ? evInfo.icon : '❓'}</div>`
        : '';
      overlay.innerHTML = `
        <div class="dice-stage ${isSeven ? 'seven-hit' : ''}">
          <div class="dice-roller-label">${title}</div>
          <div class="dice-pair-big">
            ${renderBigDieHtml(v1, 'red', rolling)}
            ${renderBigDieHtml(v2, 'yellow', rolling)}
            ${evHtml}
          </div>
          <div class="dice-total-big">${done ? (isSeven ? `💥 7` : `= ${sum}${evInfo ? ` / ${evInfo.icon}${ckEventLabel(dice.eventFace)}` : ''}`) : '・・・'}</div>
        </div>`;
      overlay.classList.remove('hidden');
    };

    state.diceRolling = true;
    const rollBtn = $('act-roll');
    if (rollBtn) rollBtn.disabled = true;
    renderStage(1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6), true, false);
    diceAnimTimer = setInterval(() => {
      ticks += 1;
      if (ticks < 8) {
        renderStage(1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6), true, false);
      } else {
        clearInterval(diceAnimTimer);
        diceAnimTimer = null;
        try {
          renderStage(dice.d1, dice.d2, false, true);
          state.diceLandedSeq = dice.seq;
          // サイコロ着地と同時に手札増加・資源獲得エフェクト・水色枠・ボタン等を一斉に反映！
          if (dice.kind !== 'order' && dice.gainVertices?.length > 0) {
            triggerResourceGainFx(dice);
          }
          if (state.game) {
            renderAll();
          }
        } catch (err) {
          console.error('[DiceEffect]', err);
          state.diceLandedSeq = dice.seq;
        }
        // 7が出たのをしっかり見せてからバーストモーダル等を開く
        diceLandTimer = setTimeout(() => {
          diceLandTimer = null;
          state.diceRolling = false;
          if (state.game) {
            try { renderAll(); } catch (_) { }
            checkAutoModals();
          }
        }, 550);
        diceHideTimer = setTimeout(() => {
          diceHideTimer = null;
          overlay.classList.add('hidden');
        }, 1300);
      }
    }, 80);
  }

  // DOM 参照
  const $ = (id) => document.getElementById(id);
  const screenHome = $('screen-home');
  const screenLobby = $('screen-lobby');
  const screenGame = $('screen-game');
  const toastEl = $('toast');
  const modalBackdrop = $('modal-backdrop');
  const modalBox = $('modal-box');

  let toastTimer = null;
  function showToast(msg, ok = false) {
    toastEl.textContent = msg;
    toastEl.className = 'toast' + (ok ? ' ok' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2800);
  }

  function showScreen(which) {
    screenHome.classList.toggle('hidden', which !== 'home');
    screenLobby.classList.toggle('hidden', which !== 'lobby');
    screenGame.classList.toggle('hidden', which !== 'game');
  }

  function closeModal(expectedType = null) {
    if (expectedType && state.modalType !== expectedType) return;
    state.modalType = null;
    modalBackdrop.classList.add('hidden');
    modalBackdrop.classList.remove('discard-see-board');
    modalBox.innerHTML = '';
  }

  function openModal(type, html) {
    state.modalType = type;
    modalBox.innerHTML = html;
    modalBackdrop.classList.toggle('discard-see-board', type === 'discard');
    modalBackdrop.classList.remove('hidden');
  }

  modalBackdrop.addEventListener('click', (e) => {
    // 必須アクションモーダル（バースト破棄・強奪選択・水道橋・スパイ・進歩カード破棄・蛮族都市破壊）は外クリックで閉じない
    const lockedModals = new Set(['discard', 'steal', 'aqueduct', 'sf_gold', 'spy_steal', 'progress_discard', 'barbarian_city']);
    if (e.target === modalBackdrop && !lockedModals.has(state.modalType)) {
      closeModal();
    }
  });

  // =========================================================================
  // 画面1: 部屋作成・6桁コード参加 ＆ 開催中ルーム一覧
  // =========================================================================
  state.activeRooms = [];

  // 保存済みプレイヤー名を自動復元
  (() => {
    const savedName = localStorage.getItem('catan_player_name');
    if (savedName && $('input-name') && !$('input-name').value) {
      $('input-name').value = savedName;
    }
  })();

  function renderActiveRoomsList() {
    const box = $('active-rooms-list');
    if (!box) return;
    const rooms = Array.isArray(state.activeRooms) ? state.activeRooms : [];
    if (rooms.length === 0) {
      box.innerHTML = `<div class="active-rooms-empty">${L('現在開催中のルームはありません', 'No active rooms right now', 'No hay salas activas en este momento')}</div>`;
      return;
    }
    const modeLabel = (m) => {
      if (m === 'ck') return L('⚔️騎士', '⚔️C&K', '⚔️C&C');
      if (m === 'seafarers') return L('⛵航海者', '⛵Seafarers', '⛵Navegantes');
      if (m === 'ck_seafarers') return L('⚔️⛵騎士×航海', '⚔️⛵C&K+SF', '⚔️⛵C&C+Nav');
      return L('🏝️通常', '🏝️Standard', '🏝️Estándar');
    };
    box.innerHTML = rooms.map((r) => {
      const code = escapeHtml(String(r.code || ''));
      const hasSavedSeat = !!localStorage.getItem(`catan_pid_${r.code}`);
      const statusCls = r.started ? 'playing' : 'waiting';
      const statusTxt = r.finished
        ? L('🏆終了', '🏆Ended', '🏆Fin')
        : (r.started
          ? L(`🎲対戦中 T${r.turnNumber || 1}`, `🎲Playing T${r.turnNumber || 1}`, `🎲En juego T${r.turnNumber || 1}`)
          : L('🟢募集中', '🟢Waiting', '🟢Esperando'));
      const pList = (r.players || []).map((p) => `${escapeHtml(p.name)}${p.isBot ? '🤖' : ''}`).join(', ');
      const btnCls = hasSavedSeat ? 'btn-amber' : 'btn-emerald';
      const btnTxt = hasSavedSeat
        ? L('🔄 再入室', '🔄 Rejoin', '🔄 Volver')
        : (r.started ? L('🔑 再入室', '🔑 Rejoin', '🔑 Entrar') : L('参加', 'Join', 'Unirse'));
      return `
        <div class="active-room-item">
          <div class="active-room-info">
            <div class="active-room-top">
              <span class="active-room-code">#${code}</span>
              <span>${modeLabel(r.gameMode)}</span>
              <span class="active-room-badge ${statusCls}">${statusTxt}</span>
              <span style="color:#94a3b8;font-size:0.7rem">(${(r.players || []).length}/4)</span>
            </div>
            <div class="active-room-players">${pList}</div>
          </div>
          <button type="button" class="btn btn-sm ${btnCls}" style="flex-shrink:0" onclick="window._quickJoinRoom('${code}')">${btnTxt}</button>
        </div>`;
    }).join('');
  }

  let joinInFlight = false;
  function joinRoomByCode(code, name) {
    if (joinInFlight) return;
    const cleanName = String(name || '').trim();
    const cleanCode = String(code || '').replace(/\D/g, '');
    if (!cleanName) {
      $('input-name')?.focus();
      return showToast(L('名前を入力してください', 'Please enter your name', 'Por favor ingresa tu nombre'));
    }
    if (cleanCode.length !== 6) {
      return showToast(L('6桁の部屋コードを入力してください', 'Enter a 6-digit room code', 'Ingresa un código de 6 dígitos'));
    }
    localStorage.setItem('catan_player_name', cleanName);
    const savedPidForRoom = localStorage.getItem(`catan_pid_${cleanCode}`) || undefined;
    joinInFlight = true;
    const joinBtn = $('btn-join-room');
    if (joinBtn) joinBtn.disabled = true;
    showToast(L(`部屋 #${cleanCode} に接続中...（試合中の再入室はホストの承諾待ち）`, `Connecting to #${cleanCode}... (host approval required if in progress)`, `Conectando a #${cleanCode}... (requiere aprobación del anfitrión)`), true);
    socket.emit('join_room', { code: cleanCode, name: cleanName, reconnectPlayerId: savedPidForRoom }, (res) => {
      joinInFlight = false;
      if (joinBtn) joinBtn.disabled = false;
      if (!res?.ok) return showToast(res?.error || L('参加に失敗しました', 'Failed to join room', 'Error al unirse'));
      sessionStorage.setItem('catan_code', res.code);
      sessionStorage.setItem('catan_pid', res.playerId);
      localStorage.setItem(`catan_pid_${res.code}`, res.playerId);
      showToast(res.rejoined ? L(`部屋 ${res.code} に再入室しました！`, `Rejoined room ${res.code}!`, `¡Volviste a la sala ${res.code}!`) : L(`部屋 ${res.code} に参加しました！`, `Joined room ${res.code}!`, `¡Te uniste a la sala ${res.code}!`), true);
    });
  }

  window._quickJoinRoom = (code) => {
    closeModal();
    const nameEl = $('input-name');
    const codeEl = $('input-code');
    if (codeEl) codeEl.value = code;
    const name = (nameEl?.value || '').trim() || localStorage.getItem('catan_player_name') || '';
    if (name && nameEl && !nameEl.value) nameEl.value = name;
    joinRoomByCode(code, name);
  };

  window._refreshActiveRooms = async () => {
    const merged = new Map();
    socket.emit('list_rooms', {}, (res) => {
      if (res?.ok && Array.isArray(res.rooms)) {
        for (const r of res.rooms) if (r?.code) merged.set(String(r.code), r);
        state.activeRooms = [...merged.values()];
        renderActiveRoomsList();
      }
    });
    // Supabase上の直近3時間以内の進行中試合（旧バージョンホスト含む）も補完表示
    if (window.CatanMatchLog?.fetchWorldMatches) {
      try {
        const res = await window.CatanMatchLog.fetchWorldMatches(30);
        const now = Date.now();
        for (const row of (res?.rows || [])) {
          if (row.status !== 'started' || !row.room_code) continue;
          const startedMs = new Date(row.started_at || row.created_at || 0).getTime();
          if (!startedMs || now - startedMs > 3 * 3600 * 1000) continue;
          const c = String(row.room_code).replace(/\D/g, '').slice(0, 6);
          if (c.length !== 6 || merged.has(c)) continue;
          merged.set(c, {
            code: c,
            hostName: row.host_name || 'Host',
            gameMode: row.mode || 'standard',
            started: true,
            finished: false,
            turnNumber: row.turn_number || 1,
            players: Array.isArray(row.players) ? row.players : [],
          });
        }
        state.activeRooms = [...merged.values()];
        renderActiveRoomsList();
      } catch { }
    }
  };

  socket.on('rooms_list', (rooms) => {
    state.activeRooms = Array.isArray(rooms) ? rooms : [];
    renderActiveRoomsList();
  });

  $('btn-create-room').addEventListener('click', () => {
    const name = $('input-name').value.trim();
    if (!name) return showToast(L('名前を入力してください', 'Please enter your name', 'Por favor ingresa tu nombre'));
    localStorage.setItem('catan_player_name', name);
    socket.emit('create_room', { name }, (res) => {
      if (!res?.ok) return showToast(res?.error || '部屋の作成に失敗しました');
      sessionStorage.setItem('catan_code', res.code);
      sessionStorage.setItem('catan_pid', res.playerId);
      localStorage.setItem(`catan_pid_${res.code}`, res.playerId);
      showToast(`部屋 ${res.code} を作成しました！`, true);
    });
  });

  $('btn-join-room').addEventListener('click', () => {
    joinRoomByCode($('input-code').value, $('input-name').value);
  });

  // リロード時の自動復帰＋開催中ルーム取得
  socket.on('connect', () => {
    window._refreshActiveRooms();
    const savedCode = sessionStorage.getItem('catan_code');
    const savedPid = sessionStorage.getItem('catan_pid');
    if (savedCode && savedPid) {
      socket.emit('join_room', { code: savedCode, reconnectPlayerId: savedPid, autoReconnect: true }, (res) => {
        if (!res?.ok) {
          sessionStorage.removeItem('catan_code');
          sessionStorage.removeItem('catan_pid');
        }
      });
    }
  });

  // =========================================================================
  // 画面2: ロビー操作
  // =========================================================================
  // URLパラメータ (?room=123456) があれば部屋コードを自動入力
  (() => {
    try {
      const urlCode = new URLSearchParams(window.location.search).get('room');
      if (urlCode && /^\d{6}$/.test(urlCode) && $('input-code')) {
        $('input-code').value = urlCode;
      }
    } catch { }
  })();

  $('btn-copy-code').addEventListener('click', () => {
    if (!state.lobby) return;
    navigator.clipboard?.writeText(state.lobby.code);
    showToast(`部屋コード ${state.lobby.code} をコピーしました！`, true);
  });

  if ($('btn-copy-invite')) {
    $('btn-copy-invite').addEventListener('click', () => {
      if (!state.lobby) return;
      const code = state.lobby.code;
      const modeNames = {
        standard: '🏝️ 通常カタン（10点先取）',
        ck: '⚔️ 騎士カタン（13点先取）',
        seafarers: '⛵ 航海者版（13点先取）',
        ck_seafarers: '⚔️⛵ 騎士×航海者（15点先取）',
      };
      const modeName = modeNames[state.lobby.gameMode] || modeNames.standard;
      const baseUrl = `${window.location.origin}${window.location.pathname}`;
      const inviteUrl = `${baseUrl}?room=${code}`;
      const text = `🏝️ カタンをプレイしよう！\n部屋コード：${code}\nモード：${modeName}\n${inviteUrl}`;
      navigator.clipboard?.writeText(text);
      showToast('📤 招待メッセージ（URL・部屋番号付き）をコピーしました！', true);
    });
  }

  $('btn-add-bot').addEventListener('click', () => {
    socket.emit('add_bot', {}, (res) => {
      if (!res?.ok) showToast(res?.error || '追加できません');
    });
  });

  $('btn-reroll-map').addEventListener('click', () => {
    socket.emit('reroll_map', {}, (res) => {
      if (!res?.ok) showToast(res?.error || 'マップを作り直せません');
      else showToast('🗺️ 新しいランダムマップを生成しました！', true);
    });
  });

  $('btn-toggle-center-desert').addEventListener('click', () => {
    socket.emit('toggle_center_desert', {}, (res) => {
      if (!res?.ok) showToast(res?.error || '変更できません');
      else showToast(res.centerDesert ? '🏜️ 砂漠を中央に固定しました！' : '🏜️ 砂漠の位置をランダムにしました', true);
    });
  });

  const selectGameMode = (mode) => {
    const labels = {
      standard: '🏝️ 通常カタン（10点先取）を選択しました',
      ck: '⚔️ 騎士カタン（13点先取）を選択しました！',
      seafarers: '⛵ 航海者版（13点先取・船/海賊/黄金河）を選択しました！',
      ck_seafarers: '⚔️⛵ 騎士×航海者（15点先取・両拡張フル搭載）を選択しました！',
    };
    socket.emit('toggle_game_mode', { mode }, (res) => {
      if (!res?.ok) showToast(res?.error || 'モードを変更できません');
      else showToast(labels[res.gameMode] || labels.standard, true);
    });
  };
  if ($('btn-mode-standard')) $('btn-mode-standard').addEventListener('click', () => selectGameMode('standard'));
  if ($('btn-mode-ck')) $('btn-mode-ck').addEventListener('click', () => selectGameMode('ck'));
  if ($('btn-mode-seafarers')) $('btn-mode-seafarers').addEventListener('click', () => selectGameMode('seafarers'));
  if ($('btn-mode-ck-seafarers')) $('btn-mode-ck-seafarers').addEventListener('click', () => selectGameMode('ck_seafarers'));

  const SF_SCENARIO_IDS = ['new_shores', 'four_islands', 'through_desert', 'fog_islands', 'forgotten_tribe', 'cloth_for_catan', 'pirate_islands', 'new_world'];
  const SF_SCENARIO_LABELS = {
    ja: { title: '🗺️ 航海者シナリオマップ（全8種）', new_shores: '🏝️ 新天地へ', four_islands: '⛵ 四つの島', through_desert: '🏜️ 砂漠を越えて', fog_islands: '🌫️ 霧の島', forgotten_tribe: '🗿 忘却の部族', cloth_for_catan: '🧵 カタンの布', pirate_islands: '☠️ 海賊の島', new_world: '🌍 新世界' },
    en: { title: '🗺️ Seafarers Scenario Map (8 Maps)', new_shores: '🏝️ New Shores', four_islands: '⛵ Four Islands', through_desert: '🏜️ Through Desert', fog_islands: '🌫️ Fog Islands', forgotten_tribe: '🗿 Forgotten Tribe', cloth_for_catan: '🧵 Cloth for Catan', pirate_islands: '☠️ Pirate Islands', new_world: '🌍 New World' },
    es: { title: '🗺️ Mapa de Navegantes (8 Mapas)', new_shores: '🏝️ Nuevas Costas', four_islands: '⛵ Cuatro Islas', through_desert: '🏜️ Por el Desierto', fog_islands: '🌫️ Islas de Niebla', forgotten_tribe: '🗿 Tribu Olvidada', cloth_for_catan: '🧵 Telas para Catan', pirate_islands: '☠️ Islas Pirata', new_world: '🌍 Nuevo Mundo' },
  };
  function selectSfScenario(scenario) {
    socket.emit('set_sf_scenario', { scenario }, (res) => {
      if (!res?.ok) return showToast(res?.error || '変更できませんでした');
      const lang = i18n ? i18n.getLang() : 'ja';
      const lbl = (SF_SCENARIO_LABELS[lang] || SF_SCENARIO_LABELS.ja)[scenario] || scenario;
      showToast(`${lbl}`, true);
    });
  }
  SF_SCENARIO_IDS.forEach((sc) => {
    const el = $(`btn-sf-${sc}`);
    if (el) el.addEventListener('click', () => selectSfScenario(sc));
  });

  $('btn-toggle-winprob').addEventListener('click', () => {
    socket.emit('toggle_win_prob', {}, (res) => {
      if (!res?.ok) showToast(res?.error || '変更できません');
    });
  });

  $('btn-toggle-action-eval').addEventListener('click', () => {
    window._toggleActionEval();
  });
  $('btn-toggle-ai-assist').addEventListener('click', () => {
    window._toggleAiAssist();
  });
  applyStaticI18n();

  $('btn-start-game').addEventListener('click', () => {
    const lb = state.lobby;
    if (!lb) return;
    const modeLabelMap = {
      standard: L('🏝️ 通常カタン（10点先取）', '🏝️ Standard Catan (10 VP)', '🏝️ Catan Estándar (10 PV)'),
      ck: L('⚔️ 騎士カタン（13点先取）', '⚔️ Cities & Knights (13 VP)', '⚔️ Ciudades y Caballeros (13 PV)'),
      seafarers: L('⛵ 航海者版（13点先取）', '⛵ Seafarers (13 VP)', '⛵ Navegantes (13 PV)'),
      ck_seafarers: L('⚔️⛵ 騎士×航海者（15点先取）', '⚔️⛵ C&K × Seafarers (15 VP)', '⚔️⛵ C&C × Navegantes (15 PV)'),
    };
    const modeTxt = modeLabelMap[lb.gameMode] || modeLabelMap.standard;
    const names = lb.players.map((p) => escapeHtml(p.name)).join(' · ');
    openModal('start_confirm', `
      <h3>${L('🎲 ゲームを開始しますか？', '🎲 Start Game?', '🎲 ¿Iniciar la partida?')}</h3>
      <div class="luck-section" style="margin-bottom:12px;font-size:0.86rem;line-height:1.6">
        <div><strong>${L('モード：', 'Mode: ', 'Modo: ')}</strong>${modeTxt}</div>
        <div><strong>${L(`参加者（${lb.players.length}人）：`, `Players (${lb.players.length}): `, `Jugadores (${lb.players.length}): `)}</strong>${names}</div>
      </div>
      <div class="modal-actions">
        <button class="btn btn-outline" onclick="window._closeModal()">${t('cancel')}</button>
        <button class="btn btn-emerald" onclick="window._confirmStartGame()">${L('✅ これで確定して開始', '✅ Confirm & Start', '✅ Confirmar e Iniciar')}</button>
      </div>
    `);
  });

  window._confirmStartGame = () => {
    closeModal();
    socket.emit('start_game', {}, (res) => {
      if (!res?.ok) showToast(res?.error || '開始できません');
    });
  };

  // =========================================================================
  // ゲームアクション送信
  // =========================================================================
  function sendAction(payload, onSuccess, onError) {
    socket.emit('game_action', payload, (res) => {
      if (!res?.ok) {
        showToast(res?.error || '操作できませんでした');
        onError?.(res);
      } else {
        onSuccess?.(res);
      }
    });
  }

  $('act-roll').addEventListener('click', () => {
    if (!state.game) return;
    if (state.game.currentPlayerId !== state.me?.id) return;
    if (state.game.phase !== 'order_roll' && state.game.phase !== 'pre_roll') return;
    $('act-roll').disabled = true;
    const actionType = state.game.phase === 'order_roll' ? 'roll_for_order' : 'roll_dice';
    sendAction({ type: actionType }, null, () => {
      if (state.game) renderAll();
    });
  });
  $('act-buy-dev').addEventListener('click', () => {
    state.buildMode = null;
    state.pendingConfirm = { type: 'buy_dev' };
    renderAll();
  });
  if ($('act-ck-knight')) $('act-ck-knight').addEventListener('click', openCkKnightModal);
  if ($('act-ck-dev')) $('act-ck-dev').addEventListener('click', openCkDevelopModal);
  $('act-undo').addEventListener('click', () => {
    state.buildMode = null;
    state.pendingConfirm = null;
    sendAction({ type: 'undo' });
  });
  $('act-end-turn').addEventListener('click', () => {
    state.buildMode = null;
    state.pendingConfirm = { type: 'end_turn' };
    renderAll();
  });

  window._confirmPendingAction = () => {
    const pc = state.pendingConfirm;
    if (!pc) return;
    state.pendingConfirm = null;
    if (pc.type === 'setup_settlement') {
      sendAction({ type: 'place_setup_settlement', vertexId: pc.vertexId });
    } else if (pc.type === 'setup_road') {
      sendAction({ type: 'place_setup_road', edgeId: pc.edgeId });
    } else if (pc.type === 'buy_dev') {
      sendAction({ type: 'buy_dev_card' });
    } else if (pc.type === 'end_turn') {
      sendAction({ type: 'end_turn' });
    }
    renderAll();
  };

  window._cancelPendingAction = () => {
    state.pendingConfirm = null;
    renderAll();
  };

  document.querySelectorAll('.btn-build').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.mode;
      state.buildMode = state.buildMode === mode ? null : mode;
      renderAll();
    });
  });

  $('act-bank-trade').addEventListener('click', openBankTradeModal);
  $('act-player-trade').addEventListener('click', openPlayerTradeModal);
  $('btn-open-luck').addEventListener('click', openLuckModal);
  $('btn-open-log').addEventListener('click', openLogModal);
  if ($('btn-open-settings')) $('btn-open-settings').addEventListener('click', openSettingsModal);
  $('btn-open-rules').addEventListener('click', openRulesModal);

  function resetMatchUiState() {
    clearInterval(diceAnimTimer); diceAnimTimer = null;
    clearTimeout(diceLandTimer); diceLandTimer = null;
    clearTimeout(diceHideTimer); diceHideTimer = null;
    const overlay = $('dice-overlay');
    if (overlay) overlay.classList.add('hidden');
    state.finishedShown = false;
    state.diceRolling = false;
    state.stealAnimating = false;
    state.lastAnimatedRollSeq = 0;
    state.diceLandedSeq = 0;
    state.lastAnimatedEventSeq = 0;
    state.lastSeenChatLogId = 0;
    state.lastSeenTradeId = 0;
    state.lastMyTurnKey = '';
    state.pendingConfirm = null;
    state.buildMode = null;
  }

  function executeLeaveRoom() {
    try { socket.emit('leave_room', {}, () => { }); } catch { }
    sessionStorage.removeItem('catan_code');
    sessionStorage.removeItem('catan_pid');
    resetMatchUiState();
    state.lobby = null;
    state.me = null;
    state.game = null;
    closeModal();
    showScreen('home');
    if (typeof window._refreshActiveRooms === 'function') window._refreshActiveRooms();
    showToast(L('🚪 部屋を抜けました（同じ名前・コードでいつでも再入室できます）', '🚪 Left the room (rejoin anytime with the same name & code)', '🚪 Saliste de la sala (puedes volver con el mismo nombre y código)'), true);
  }
  window._confirmLeaveRoom = executeLeaveRoom;

  function openLeaveConfirmModal(inGame) {
    openModal('leave_confirm', `
      <h3>${L('🚪 部屋を抜けますか？', '🚪 Leave Room?', '🚪 ¿Salir de la sala?')}</h3>
      <p class="muted" style="font-size:0.86rem;margin-bottom:12px">
        ${L('ホーム画面に戻ります。', 'Return to the home screen.', 'Volverás a la pantalla de inicio.')}${inGame ? '<br>' + L('同じ部屋コードと同じ名前を入力すれば、いつでも元の席へ再入室できます。', 'You can rejoin your seat anytime using the same room code and name.', 'Puedes volver a tu asiento en cualquier momento con el mismo código y nombre.') : ''}
      </p>
      <div class="modal-actions">
        <button class="btn btn-outline" onclick="window._closeModal()">${t('cancel')}</button>
        <button class="btn btn-danger" onclick="window._confirmLeaveRoom()">${L('🚪 部屋を抜ける', '🚪 Leave Room', '🚪 Salir de la Sala')}</button>
      </div>
    `);
  }

  if ($('btn-leave-lobby')) {
    $('btn-leave-lobby').addEventListener('click', () => openLeaveConfirmModal(false));
  }
  if ($('btn-leave-game')) {
    $('btn-leave-game').addEventListener('click', () => openLeaveConfirmModal(true));
  }

  window._submitChat = (e) => {
    e.preventDefault();
    const input = $('modal-chat-input');
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;
    socket.emit('chat_message', { text });
    input.value = '';
  };

  // =========================================================================
  // サーバーからの状態更新受信
  // =========================================================================
  socket.on('room_update', (data) => {
    state.lobby = data.lobby;
    state.me = data.me;
    const prevGame = state.game;
    const prevPhase = prevGame?.phase;
    state.game = data.game;
    // ルームマスターが設定したAIアシスト・行動評価を全員に同期
    state.showAiAssist = !!(state.game ? state.game.allowAiAssist : state.lobby?.allowAiAssist);
    state.showActionEval = !!(state.game ? state.game.allowActionEval : state.lobby?.allowActionEval);
    updateActionEvalButtons();

    if (!state.game) {
      clearInterval(diceAnimTimer); diceAnimTimer = null;
      clearTimeout(diceLandTimer); diceLandTimer = null;
      clearTimeout(diceHideTimer); diceHideTimer = null;
      const overlay = $('dice-overlay');
      if (overlay) overlay.classList.add('hidden');
      state.finishedShown = false;
      state.diceRolling = false;
      state.lastAnimatedRollSeq = 0;
      state.diceLandedSeq = 0;
      state.lastAnimatedEventSeq = 0;
      state.lastSeenChatLogId = 0;
      state.lastSeenTradeId = 0;
      state.lastMyTurnKey = '';
      showScreen('lobby');
      renderLobby();
    } else {
      // 再戦・新規ゲーム開始時（rollSeqリセットまたはfinishedからorder_rollへ復帰）はアニメ状態を完全初期化！
      const isNewMatch =
        (prevPhase === 'finished' && state.game.phase !== 'finished') ||
        (prevGame && (state.game.lastDice?.seq || 0) < (prevGame.lastDice?.seq || 0)) ||
        (prevGame && state.game.phase === 'order_roll' && prevPhase !== 'order_roll');
      if (isNewMatch) {
        clearInterval(diceAnimTimer); diceAnimTimer = null;
        clearTimeout(diceLandTimer); diceLandTimer = null;
        clearTimeout(diceHideTimer); diceHideTimer = null;
        const overlay = $('dice-overlay');
        if (overlay) overlay.classList.add('hidden');
        state.finishedShown = false;
        state.diceRolling = false;
        state.lastAnimatedRollSeq = 0;
        state.diceLandedSeq = 0;
        state.lastAnimatedEventSeq = 0;
        state.lastSeenChatLogId = 0;
        state.lastSeenTradeId = 0;
        state.lastMyTurnKey = '';
      }
      showScreen('game');
      if (state.game.phase !== 'main') state.buildMode = null;
      if (prevPhase !== state.game.phase || prevGame?.currentPlayerId !== state.game.currentPlayerId) {
        state.pendingConfirm = null;
      }
      if (prevPhase !== 'finished' && state.game.phase === 'finished') {
        state.finishedShown = false;
        reviewState.matchSummary = '';
        reviewState.llmCache = {};
      }

      // 初回ロード（リロード復帰等）は既存サイコロをアニメーション済みとして扱う
      if (!prevGame && state.game.lastDice) {
        state.lastAnimatedRollSeq = state.game.lastDice.seq;
        state.diceLandedSeq = state.game.lastDice.seq;
      }
      if (!prevGame && state.game.lastEvent) {
        state.lastAnimatedEventSeq = state.game.lastEvent.seq;
      }

      // チャット発言（💬 ...）が来たら画面上部にポップアップ表示！
      checkChatPopups(state.game, !prevGame);

      // 自分宛（または全員宛）に新しい交渉が来たらカットインエフェクトを表示！
      const tr = state.game.activeTrade;
      if (tr && tr.id > state.lastSeenTradeId) {
        state.lastSeenTradeId = tr.id;
        if (prevGame && tr.fromId !== state.me.id && (!tr.targetId || tr.targetId === state.me.id) && tr.responses?.[state.me.id] === 'pending') {
          triggerTradeOfferFx(tr);
        }
      }

      // 自分のターンになった瞬間に「あなたのターン！」カットインエフェクトを表示！
      const turnKey = `${state.game.turnNumber}:${state.game.phase}:${state.game.currentPlayerId}`;
      const becameMyTurn = state.game.currentPlayerId === state.me.id &&
        state.game.phase !== 'finished' &&
        (prevGame?.currentPlayerId !== state.me.id || !prevGame) &&
        state.lastMyTurnKey !== turnKey &&
        ['order_roll', 'setup_settlement', 'pre_roll'].includes(state.game.phase);
      if (becameMyTurn) {
        state.lastMyTurnKey = turnKey;
        triggerMyTurnFx(state.game);
      }

      // ロール以外のフェーズに遷移したらアニメ中であっても即座にサイコロボタンを無効化
      const rollBtnNow = $('act-roll');
      if (rollBtnNow && state.game.phase !== 'pre_roll' && state.game.phase !== 'order_roll') {
        rollBtnNow.disabled = true;
      }

      // 新しいサイコロロール発生時：転がり終わるまで手札・資源・盤面の更新を保留（ネタバレ完全防止）
      // ただし「すでに自分のサイコロ番（pre_roll / order_roll）」に到達している場合は、
      // 前の人のダイスアニメで自分のサイコロボタンが押せなくなるバグを防ぐため即座に解放する！
      const myRollNow = state.game.currentPlayerId === state.me.id && (state.game.phase === 'pre_roll' || state.game.phase === 'order_roll');
      if (myRollNow) {
        if (diceAnimTimer) { clearInterval(diceAnimTimer); diceAnimTimer = null; }
        if (diceLandTimer) { clearTimeout(diceLandTimer); diceLandTimer = null; }
        state.diceRolling = false;
        if (state.game.lastDice) {
          state.lastAnimatedRollSeq = Math.max(state.lastAnimatedRollSeq, state.game.lastDice.seq);
          state.diceLandedSeq = Math.max(state.diceLandedSeq, state.game.lastDice.seq);
        }
      } else if (state.game.lastDice && state.game.lastDice.seq > state.lastAnimatedRollSeq) {
        triggerDiceEffect(state.game.lastDice);
        return;
      } else if (state.game.lastDice && state.game.lastDice.seq > state.diceLandedSeq) {
        if (!diceAnimTimer) {
          state.diceLandedSeq = state.game.lastDice.seq;
          state.diceRolling = false;
        } else {
          return;
        }
      }

      renderAll();
      checkAutoModals();
    }
  });

  function renderLobby() {
    const { lobby, me } = state;
    $('lobby-code').textContent = lobby.code;
    const isHost = lobby.hostId === me.id;
    $('lobby-host-controls').classList.toggle('hidden', !isHost);
    $('btn-reroll-map').classList.toggle('hidden', !isHost);
    const cdBtn = $('btn-toggle-center-desert');
    if (cdBtn) {
      cdBtn.classList.toggle('hidden', !isHost);
      const cdOn = !!lobby.centerDesert;
      cdBtn.textContent = cdOn ? t('centerDesertOn') : t('centerDesertOff');
      cdBtn.className = 'btn btn-sm ' + (cdOn ? 'btn-emerald' : 'btn-outline') + (isHost ? '' : ' hidden');
    }
    const curMode = lobby.gameMode || 'standard';
    if ($('mode-selector-title')) {
      $('mode-selector-title').textContent = isHost ? t('modeSelectTitle') : t('modeSelectGuest');
    }
    const modeBtns = [
      ['btn-mode-standard', 'standard'],
      ['btn-mode-ck', 'ck'],
      ['btn-mode-seafarers', 'seafarers'],
      ['btn-mode-ck-seafarers', 'ck_seafarers'],
    ];
    for (const [id, m] of modeBtns) {
      if ($(id)) {
        $(id).classList.toggle('active', curMode === m);
        $(id).disabled = !isHost;
      }
    }
    const isSfLobby = curMode === 'seafarers' || curMode === 'ck_seafarers';
    const sfBox = $('sf-scenario-box');
    if (sfBox) {
      sfBox.classList.toggle('hidden', !isSfLobby);
      const lang = i18n ? i18n.getLang() : 'ja';
      const sl = SF_SCENARIO_LABELS[lang] || SF_SCENARIO_LABELS.ja;
      if ($('sf-scenario-title')) $('sf-scenario-title').textContent = sl.title;
      const curSc = lobby.seafarersScenario || 'new_shores';
      SF_SCENARIO_IDS.forEach((sc) => {
        const b = $(`btn-sf-${sc}`);
        if (!b) return;
        b.textContent = sl[sc];
        b.className = 'btn btn-sm sf-sc-btn ' + (curSc === sc ? 'btn-primary' : 'btn-outline');
        b.disabled = !isHost;
      });
    }
    $('lobby-guest-wait').classList.toggle('hidden', isHost);

    const wpOn = !!lobby.showWinProbInGame;
    const wpBtn = $('btn-toggle-winprob');
    if (wpBtn) {
      wpBtn.textContent = wpOn ? t('winProbOn') : t('winProbOff');
      wpBtn.className = 'btn ' + (wpOn ? 'btn-emerald' : 'btn-outline');
    }
    const wpNote = $('lobby-winprob-note');
    if (wpNote) {
      wpNote.textContent = wpOn ? t('winProbNoteOn') : t('winProbNoteOff');
    }

    const listEl = $('lobby-players');
    listEl.innerHTML = lobby.players
      .map((p, i) => {
        const badge = p.id === lobby.hostId ? `👑 ${t('hostBadge')}` : (p.isBot ? '🤖 AI' : '👤');
        const removeBtn = isHost && p.isBot
          ? `<button class="btn btn-sm btn-danger" onclick="window._removeBot('${p.id}')">${t('removeBtn')}</button>`
          : '';
        return `
          <div class="lobby-player">
            <span><strong>${i + 1}.</strong> ${escapeHtml(p.name)} <small class="muted">(${badge})</small></span>
            ${removeBtn}
          </div>`;
      })
      .join('');

    if (lobby.previewBoard) {
      renderLobbyPreviewBoard(lobby.previewBoard);
    }

    const canStart = lobby.players.length >= 3 && lobby.players.length <= 4;
    const startBtn = $('btn-start-game');
    startBtn.disabled = !canStart;
    startBtn.textContent = canStart
      ? t('startReady', { n: lobby.players.length })
      : t('startNeedMore');
    $('btn-add-bot').disabled = lobby.players.length >= 4;
  }

  function renderLobbyPreviewBoard(b) {
    const svg = $('lobby-map-svg');
    if (!svg || !b || !b.hexes || !b.vertices) return;
    let html = '';
    let previewHarborHtml = '';
    for (const h of b.harbors) {
      const v1 = b.vertices[h.v1];
      const v2 = b.vertices[h.v2];
      previewHarborHtml += `<line x1="${h.x}" y1="${h.y}" x2="${v1.x}" y2="${v1.y}" stroke="#0f172a" stroke-width="5.5" stroke-linecap="round" />`;
      previewHarborHtml += `<line x1="${h.x}" y1="${h.y}" x2="${v1.x}" y2="${v1.y}" stroke="#fde68a" stroke-width="2.6" stroke-linecap="round" />`;
      previewHarborHtml += `<line x1="${h.x}" y1="${h.y}" x2="${v2.x}" y2="${v2.y}" stroke="#0f172a" stroke-width="5.5" stroke-linecap="round" />`;
      previewHarborHtml += `<line x1="${h.x}" y1="${h.y}" x2="${v2.x}" y2="${v2.y}" stroke="#fde68a" stroke-width="2.6" stroke-linecap="round" />`;
      const fill = h.type === 'any' ? '#1e293b' : RES_META[h.type].color;
      const icon = h.type === 'any' ? '⚓' : RES_META[h.type].icon;
      previewHarborHtml += `
        <g transform="translate(${h.x},${h.y})">
          <circle r="${b.isSeafarers ? 15.5 : 18}" fill="${fill}" stroke="#f8fafc" stroke-width="2" />
          <text y="-1.5" text-anchor="middle" font-size="${b.isSeafarers ? 11 : 12}">${icon}</text>
          <text y="${b.isSeafarers ? 10.5 : 12}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#fff">${h.ratio}:1</text>
        </g>`;
    }
    for (const hex of b.hexes) {
      const pts = hex.vertexIds.map((vid) => `${b.vertices[vid].x},${b.vertices[vid].y}`).join(' ');
      const meta = RES_META[hex.terrain] || RES_META.sea;
      html += `<polygon points="${pts}" fill="${meta.hexFill}" class="hex-poly" />`;
      html += `<text x="${hex.x}" y="${hex.y - (hex.terrain === 'fog' ? 4 : 16)}" text-anchor="middle" font-size="20">${meta.icon}</text>`;
      if (hex.terrain === 'fog') {
        html += `<text x="${hex.x}" y="${hex.y + 18}" text-anchor="middle" font-size="16" font-weight="900" fill="#e2e8f0">?</text>`;
      }
      if (hex.number) {
        const isRed = hex.number === 6 || hex.number === 8;
        const pips = '•'.repeat(DICE_PIPS[hex.number] || 0);
        html += `
          <g transform="translate(${hex.x},${hex.y + 12})">
            <circle r="17" fill="#fef3c7" stroke="${isRed ? '#dc2626' : '#78350f'}" stroke-width="2" />
            <text y="3" text-anchor="middle" font-size="14" font-weight="900" fill="${isRed ? '#dc2626' : '#1e293b'}">${hex.number}</text>
            <text y="12" text-anchor="middle" font-size="8" font-weight="900" fill="${isRed ? '#dc2626' : '#475569'}">${pips}</text>
          </g>`;
      }
      if (hex.id === b.robberHexId) {
        html += `
          <g transform="translate(${hex.x + 24},${hex.y - 20})">
            <circle r="14" fill="#0f172a" stroke="#ef4444" stroke-width="2.5" />
            <text y="5" text-anchor="middle" font-size="15">🏴‍☠️</text>
          </g>`;
      }
    }
    svg.innerHTML = html + previewHarborHtml;
  }

  window._removeBot = (botId) => {
    socket.emit('remove_bot', { botId });
  };

  // =========================================================================
  // ゲーム画面レンダリング
  // =========================================================================
  function getMePlayer() {
    return state.game.players.find((p) => p.id === state.me.id);
  }

  function renderAll() {
    const g = state.game;
    const meP = getMePlayer();
    const isMyTurn = g.currentPlayerId === state.me.id;

    $('hdr-code').textContent = state.lobby.code;
    $('hdr-turn').textContent = g.turnNumber;

    // ステータスバナー
    const statusEl = $('hdr-status');
    statusEl.className = 'status-banner' + (isMyTurn ? ' my-turn' : '');
    statusEl.textContent = getPhaseText(g, isMyTurn);

    // サイコロ表示（赤・黄 ＋ 騎士カタン時はイベントダイス）
    const diceDisp = $('dice-display');
    const dieEventEl = $('die-event');
    if (g.lastDice) {
      triggerDiceEffect(g.lastDice);
      if (g.lastDice.seq <= state.diceLandedSeq) {
        diceDisp.classList.remove('hidden');
        $('die-1').textContent = g.lastDice.d1;
        $('die-2').textContent = g.lastDice.d2;
        $('die-sum').textContent = `= ${g.lastDice.sum}`;
        if (dieEventEl) {
          if (isCkGame(g) && g.lastDice.eventFace && CK_EVENT_ICONS[g.lastDice.eventFace]) {
            dieEventEl.classList.remove('hidden');
            dieEventEl.textContent = CK_EVENT_ICONS[g.lastDice.eventFace].icon;
            dieEventEl.title = ckEventLabel(g.lastDice.eventFace);
          } else {
            dieEventEl.classList.add('hidden');
          }
        }
      }
    } else {
      diceDisp.classList.add('hidden');
      $('die-1').textContent = '-';
      $('die-2').textContent = '-';
      $('die-sum').textContent = '';
      if (dieEventEl) dieEventEl.classList.add('hidden');
    }

    // 騎士カタン：蛮族襲来トラックピル
    const barbPill = $('ck-barbarian-pill');
    if (barbPill) {
      if (isCkGame(g) && g.ck) {
        barbPill.classList.remove('hidden');
        const danger = g.ck.barbarianPos >= 5 && g.ck.totalActiveKnights < g.ck.totalCities;
        barbPill.classList.toggle('danger', danger);
        barbPill.innerHTML = `<div>⛵ ${t('ckBarbarian')} ${g.ck.barbarianPos}/${g.ck.barbarianMax}</div><div>⚔️${g.ck.totalActiveKnights} vs 🏰${g.ck.totalCities}</div>`;
      } else {
        barbPill.classList.add('hidden');
      }
    }

    // 発展カード・特別ボーナス発動カットインエフェクト
    if (g.lastEvent) {
      triggerEventEffect(g.lastEvent);
    }

    // 行動評価(+/-)モード：自分の直前行動の勝率増減をポップアップ表示
    if (g.lastMyActionEval) {
      triggerActionEvalBadge(g.lastMyActionEval);
    }

    // ホストが運カウンターを試合中OFFにした場合、終了までは運ボタンも非表示に
    const luckBtn = $('btn-open-luck');
    if (luckBtn) {
      luckBtn.classList.toggle('hidden', g.phase !== 'finished' && g.showLuckInGame === false);
    }

    renderOrderRollBar();
    renderTradeBanner();
    renderBoard();
    renderHandAndActions(meP, isMyTurn);
    renderPlayersPanel();
    renderLogs();
  }

  function renderOrderRollBar() {
    const bar = $('order-roll-bar');
    const g = state.game;
    if (g.phase !== 'order_roll') {
      bar.classList.add('hidden');
      return;
    }
    bar.classList.remove('hidden');
    const isMyTurn = g.currentPlayerId === state.me.id;
    const chips = g.orderRollCandidates.map((cid) => {
      const p = g.players.find((pl) => pl.id === cid);
      const r = g.orderRolls[cid];
      const active = cid === g.currentPlayerId;
      return `<span class="order-chip ${active ? 'active' : ''}" style="border-left:4px solid ${p.color.hex}">
        ${escapeHtml(p.name)}: ${r ? `🔴${r.d1}＋🟡${r.d2}＝<strong>${r.sum}</strong>` : (active ? L('🎲ロール待ち', '🎲 Rolling...', '🎲 Tirando...') : L('待機', 'Waiting', 'Esperando'))}
      </span>`;
    }).join('');
    bar.innerHTML = `
      <div><strong>${L('👑 先手決めサイコロ', '👑 Turn Order Roll', '👑 Tirada de Orden')}${g.orderRollRound > 1 ? L(`（同点決戦 第${g.orderRollRound}戦）`, ` (Tiebreaker #${g.orderRollRound})`, ` (Desempate #${g.orderRollRound})`) : ''}</strong></div>
      <div class="order-roll-chips">${chips}</div>`;
  }
  window._rollForOrder = () => sendAction({ type: 'roll_for_order' });

  function getPhaseText(g, isMyTurn) {
    if (g.phase === 'finished') {
      const w = g.players.find((p) => p.id === g.winnerId);
      return t('statusVictory', { name: w ? w.name : '' });
    }
    if (g.phase === 'discard') {
      const need = g.pendingDiscards[state.me.id];
      return need ? t('statusDiscard', { n: need }) : t('statusDiscardWait');
    }
    if (g.phase === 'ck_deserter_choose') {
      return g.ck?.deserterTargetId === state.me.id ? t('ckDeserterChooseStatus') : t('ckDeserterChooseWait');
    }
    if (g.phase === 'ck_barbarian_city') {
      const waitMe = (g.ck?.pendingBarbarianCity || []).includes(state.me.id);
      return waitMe ? t('ckBarbCityStatus') : t('ckBarbCityWait');
    }
    if (g.phase === 'ck_discard_progress') {
      const waitMe = (g.ck?.pendingProgressDiscard || []).includes(state.me.id);
      return waitMe ? t('ckProgDiscardStatus') : t('ckProgDiscardWait');
    }
    if (g.phase === 'sf_gold') {
      const waitMe = (g.sf?.pendingGold?.[state.me.id] || 0) > 0;
      return waitMe ? `🪙 黄金の川！好きな資源を選んでください（残り ${g.sf.pendingGold[state.me.id]} 枚）` : '🪙 他プレイヤーが黄金の川の資源を選択中...';
    }
    if (g.phase === 'ck_aqueduct') {
      const waitMe = (g.ck?.pendingAqueduct || []).includes(state.me.id);
      return waitMe ? t('ckAqueductStatus') : t('ckAqueductWait');
    }
    if (isMyTurn) {
      if (g.phase === 'robber_move') return g.ck?.bishopActive ? t('ckBishopStatus') : t('statusRobberMove');
      if (g.phase === 'robber_steal') return t('statusRobberSteal');
      if (g.phase === 'road_building') return t('statusRoadBuild', { n: g.freeRoadsToPlace });
      if (g.phase === 'ck_place_knight') {
        const st = g.ck?.freeKnightActive ? '⚡' : '💤';
        return `${t('ckPlaceKnightStatus', { lv: g.ck?.freeKnightLevel || 1 })} (${st})`;
      }
      if (g.phase === 'ck_place_metropolis') return '🏛️ メトロポリスにする都市を盤面上でタップしてください';
      if (g.phase === 'ck_spy_steal') return '🕵️ スパイ：奪う進歩カードを1枚選んでください';
      return t('yourTurn');
    }
    return t('otherTurn', { name: g.currentPlayerName });
  }

  // -------------------------------------------------------------------------
  // SVG 盤面描画
  // -------------------------------------------------------------------------
  function renderBoard() {
    const g = state.game;
    const svg = $('catan-svg');
    const b = g.board;
    const isMyTurn = g.currentPlayerId === state.me.id;
    const va = g.validActions;

    const playerById = new Map(g.players.map((p) => [p.id, p]));
    let html = '';

    // 1. 港HTMLを先に組み立てておき、ヘクス描画後に上に重ねる（航海者版で海タイルに港が隠れないようにするため）
    let harborHtml = '';
    for (const h of b.harbors) {
      const v1 = b.vertices[h.v1];
      const v2 = b.vertices[h.v2];
      const hr = b.isSeafarers ? 15.5 : 18.5;
      harborHtml += `<line x1="${h.x}" y1="${h.y}" x2="${v1.x}" y2="${v1.y}" stroke="#0f172a" stroke-width="5.5" stroke-linecap="round" pointer-events="none" />`;
      harborHtml += `<line x1="${h.x}" y1="${h.y}" x2="${v1.x}" y2="${v1.y}" stroke="#fde68a" stroke-width="2.8" stroke-linecap="round" pointer-events="none" />`;
      harborHtml += `<line x1="${h.x}" y1="${h.y}" x2="${v2.x}" y2="${v2.y}" stroke="#0f172a" stroke-width="5.5" stroke-linecap="round" pointer-events="none" />`;
      harborHtml += `<line x1="${h.x}" y1="${h.y}" x2="${v2.x}" y2="${v2.y}" stroke="#fde68a" stroke-width="2.8" stroke-linecap="round" pointer-events="none" />`;
      harborHtml += `<circle cx="${v1.x}" cy="${v1.y}" r="4.0" fill="#fde68a" stroke="#0f172a" stroke-width="1.4" pointer-events="none" />`;
      harborHtml += `<circle cx="${v2.x}" cy="${v2.y}" r="4.0" fill="#fde68a" stroke="#0f172a" stroke-width="1.4" pointer-events="none" />`;
      const fill = h.type === 'any' ? '#1e293b' : RES_META[h.type].color;
      const icon = h.type === 'any' ? '⚓' : RES_META[h.type].icon;
      harborHtml += `
        <g transform="translate(${h.x},${h.y})" pointer-events="none">
          <circle r="${hr}" fill="${fill}" stroke="#f8fafc" stroke-width="2" />
          <text y="-1.5" text-anchor="middle" font-size="${b.isSeafarers ? 11 : 13}">${icon}</text>
          <text y="${b.isSeafarers ? 10.5 : 12.5}" text-anchor="middle" font-size="${b.isSeafarers ? 9.5 : 11.5}" font-weight="900" fill="#fff">${h.ratio}:1</text>
        </g>`;
    }

    // 2. 19枚のヘクス
    const robberClickSet = new Set(isMyTurn && g.phase === 'robber_move' ? va.robberHexes : []);
    const inventorMode = isMyTurn && g.phase === 'main' && state.buildMode === 'ck_inventor';
    const showRolledGlow = g.lastDice && g.lastDice.seq <= state.diceLandedSeq && !['order_roll', 'setup_settlement', 'setup_road', 'pre_roll'].includes(g.phase);
    const rolledHexPolys = [];
    for (const hex of b.hexes) {
      const pts = hex.vertexIds.map((vid) => `${b.vertices[vid].x},${b.vertices[vid].y}`).join(' ');
      const meta = RES_META[hex.terrain];
      const invClickable = inventorMode && hex.number && ![2, 6, 8, 12].includes(hex.number);
      const clickable = robberClickSet.has(hex.id) || invClickable;
      const isInvSel = inventorMode && state.inventorHex1 === hex.id;
      const isRolled = showRolledGlow && hex.number === g.lastDice.sum && hex.id !== b.robberHexId;
      if (isRolled) rolledHexPolys.push(pts);
      html += `<polygon points="${pts}" fill="${meta.hexFill}" class="hex-poly ${clickable ? 'hex-clickable hex-robber-target' : ''}"
        ${isInvSel ? 'stroke="#fde047" stroke-width="5"' : ''}
        ${clickable ? `onclick="window._onHexClick(${hex.id})"` : ''} />`;

      // 地形アイコン
      const isSfHex = !!b.isSeafarers;
      const icoSize = isSfHex ? (hex.terrain === 'sea' ? 16 : 20) : 26;
      const icoY = hex.terrain === 'sea' ? hex.y + 6 : (hex.terrain === 'fog' ? hex.y - 2 : (hex.y - (isSfHex ? 16 : 22)));
      html += `<text x="${hex.x}" y="${icoY}" text-anchor="middle" font-size="${icoSize}" opacity="${hex.terrain === 'sea' ? '0.45' : '1'}" pointer-events="none">${meta.icon}</text>`;
      if (hex.terrain === 'fog') {
        html += `<text x="${hex.x}" y="${hex.y + 18}" text-anchor="middle" font-size="16" font-weight="900" fill="#e2e8f0" pointer-events="none">?</text>`;
      }

      // 数字トークン
      if (hex.number) {
        const isRed = hex.number === 6 || hex.number === 8;
        const pips = '•'.repeat(DICE_PIPS[hex.number] || 0);
        const cr = isSfHex ? 19 : 25;
        const cy = hex.y + (isSfHex ? 10 : 13);
        const nf = isSfHex ? 18 : 24;
        const pf = isSfHex ? 9.5 : 12;
        html += `
          <g transform="translate(${hex.x},${cy})" pointer-events="none">
            <circle r="${cr}" fill="#fef3c7" stroke="${isRed ? '#dc2626' : '#78350f'}" stroke-width="2.4" />
            <text y="${isSfHex ? 5 : 7}" text-anchor="middle" font-size="${nf}" font-weight="900" fill="${isRed ? '#dc2626' : '#1e293b'}">${hex.number}</text>
            <text y="${isSfHex ? 14 : 19}" text-anchor="middle" font-size="${pf}" font-weight="900" fill="${isRed ? '#dc2626' : '#475569'}">${pips}</text>
          </g>`;
      }

      // 盗賊コマ
      if (hex.id === b.robberHexId) {
        html += `
          <g transform="translate(${hex.x + (isSfHex ? 16 : 22)},${hex.y - (isSfHex ? 13 : 18)})" pointer-events="none">
            <circle r="${isSfHex ? 16 : 22}" fill="#0f172a" stroke="#ef4444" stroke-width="3" />
            <text y="${isSfHex ? 6 : 8}" text-anchor="middle" font-size="${isSfHex ? 18 : 25}">🏴‍☠️</text>
          </g>`;
      }
      // 航海者版：海賊コマ
      if (isSfGame(g) && hex.id === b.pirateHexId) {
        html += `
          <g transform="translate(${hex.x},${hex.y})" pointer-events="none">
            <circle r="18" fill="#0f172a" stroke="#38bdf8" stroke-width="3" />
            <text y="6" text-anchor="middle" font-size="18">☠️</text>
          </g>`;
      }
      // 騎士カタン：商人コマ（所有者の色で縁取り＋2:1バッジ）
      if (isCkGame(g) && g.ck && hex.id === g.ck.merchantHexId) {
        const mOwner = g.players.find((pl) => pl.id === g.ck.merchantOwnerId);
        const mColor = mOwner ? mOwner.color.hex : '#a855f7';
        html += `
          <g transform="translate(${hex.x - 24},${hex.y - 18})" pointer-events="none">
            <circle r="19" fill="#581c87" stroke="${mColor}" stroke-width="3.5" />
            <text y="6" text-anchor="middle" font-size="20">🧳</text>
            <rect x="-14" y="13" width="28" height="12" rx="4" fill="#fbbf24" stroke="#78350f" stroke-width="1" />
            <text y="22" text-anchor="middle" font-size="9" font-weight="900" fill="#1e293b">2:1</text>
          </g>`;
      }
    }

    // 2.5. 出目が出たターンのヘクスを水色に発光（隣接ヘクスに隠れないよう前面に描画）
    for (const pts of rolledHexPolys) {
      html += `<polygon points="${pts}" fill="none" class="hex-rolled-glow" pointer-events="none" />`;
    }
    // 2.5. 港をヘクスの上に重ねて表示（航海者版の内海港も確実に視認可能）
    html += harborHtml;

    // 3. 既存の街道・船
    for (const e of b.edges) {
      if (!e.owner) continue;
      const pl = playerById.get(e.owner);
      if (e.type === 'ship') {
        const mx = (e.x1 + e.x2) / 2;
        const my = (e.y1 + e.y2) / 2;
        let deg = Math.atan2(e.y2 - e.y1, e.x2 - e.x1) * 180 / Math.PI;
        if (deg > 90) deg -= 180;
        if (deg < -90) deg += 180;
        // 背景線なし・横長＆しっかり太めの船体＋シャープな帆・すべてプレイヤー色の船コマSVG
        html += `<g transform="translate(${mx},${my}) rotate(${deg.toFixed(1)})" pointer-events="none">
          <path d="M -21,0.5 L 21,0.5 L 15,7.2 L -15,7.2 Z" fill="${pl.color.hex}" stroke="#0f172a" stroke-width="2.3" stroke-linejoin="round" />
          <path d="M -0.5,0.5 L -0.5,-10.0 L 8.5,0.5 Z" fill="${pl.color.hex}" stroke="#0f172a" stroke-width="2.0" stroke-linejoin="round" />
          <path d="M -2.8,0.5 L -2.8,-7.5 L -9.5,0.5 Z" fill="${pl.color.hex}" stroke="#0f172a" stroke-width="2.0" stroke-linejoin="round" />
          <line x1="-1.6" y1="-10.5" x2="-1.6" y2="1" stroke="#0f172a" stroke-width="2.0" stroke-linecap="round" />
        </g>`;
      } else {
        html += `<line x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}" stroke="#0f172a" stroke-width="10" stroke-linecap="round" />`;
        html += `<line x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}" stroke="${pl.color.hex}" stroke-width="6.5" stroke-linecap="round" />`;
      }
    }

    // 4. クリック可能な街道・船ターゲット
    let edgeTargets = [];
    if (isMyTurn) {
      if (g.phase === 'setup_road') edgeTargets = va.setupRoads;
      else if (g.phase === 'road_building') edgeTargets = [...new Set([...(va.roads || []), ...(va.ships || [])])];
      else if (g.phase === 'main' && state.buildMode === 'road') edgeTargets = va.roads;
      else if (g.phase === 'main' && state.buildMode === 'sf_ship') edgeTargets = va.ships || [];
      else if (g.phase === 'main' && state.buildMode === 'sf_move_ship_src') edgeTargets = va.movableShips || [];
      else if (g.phase === 'main' && state.buildMode === 'sf_move_ship_dst' && state.moveShipFromId !== null) {
        edgeTargets = (va.shipMoveMap && va.shipMoveMap[state.moveShipFromId]) || [];
      }
      else if (g.phase === 'main' && state.buildMode === 'ck_diplomat') edgeTargets = va.openRoads || [];
    }
    for (const eid of edgeTargets) {
      const e = b.edges[eid];
      let edgeStyle = '';
      if (g.phase === 'main' && state.buildMode === 'ck_diplomat') {
        edgeStyle = e.owner === state.me.id ? ' style="stroke:#34d399;stroke-width:13"' : ' style="stroke:#f87171;stroke-width:13"';
      } else if (g.phase === 'main' && state.buildMode === 'sf_move_ship_src') {
        edgeStyle = ' style="stroke:#38bdf8;stroke-width:14"';
      } else if (g.phase === 'road_building' || state.buildMode === 'sf_ship' || state.buildMode === 'sf_move_ship_dst') {
        edgeStyle = ' style="stroke:#fde047;stroke-width:14"';
      }
      html += `<line x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}" class="edge-target"${edgeStyle} onclick="window._onEdgeClick(${eid})" />`;
    }

    // 5. 既存の開拓地・都市（騎士カタンの城壁・大都市対応）
    for (const v of b.vertices) {
      if (!v.owner) continue;
      const pl = playerById.get(v.owner);
      const isCityTarget = isMyTurn && g.phase === 'main' && state.buildMode === 'city' && va.cities.includes(v.id);
      const isWallTarget = isMyTurn && g.phase === 'main' && state.buildMode === 'ck_wall' && (va.cityWalls || []).includes(v.id);
      const isMetroTarget = isMyTurn && g.phase === 'ck_place_metropolis' && (va.metropolisCities || []).includes(v.id);
      const cityClickable = isWallTarget || isMetroTarget;
      const strokeCol = pl.color.stroke || '#fff';
      const starCol = pl.color.id === 'white' || pl.color.id === 'orange' ? '#0f172a' : '#fff';
      if (v.building === 'settlement' && v.pillagedCity) {
        // 騎士カタン公式ルール：開拓地コマ在庫0で陥落した「横倒し都市」（開拓地扱い・1VP・資源1枚・都市コマは戻らない）
        html += `
          <g transform="translate(${v.x},${v.y})" ${isCityTarget ? `style="cursor:pointer" onclick="window._onVertexClick(${v.id})"` : ''}>
            ${isCityTarget ? '<circle r="19" fill="rgba(250,204,21,0.5)" stroke="#fde047" stroke-width="2.5" />' : ''}
            <circle r="15" fill="rgba(239,68,68,0.18)" stroke="#f87171" stroke-width="1.6" stroke-dasharray="3 2" pointer-events="none" />
            <g transform="rotate(90) scale(0.86)">
              <polygon points="-14,12 -14,-6 -5,-6 -5,-15 14,-15 14,12" fill="${pl.color.hex}" fill-opacity="0.82" stroke="${strokeCol}" stroke-width="2.4" />
            </g>
            <text y="3" text-anchor="middle" font-size="10" pointer-events="none">🔥</text>
          </g>`;
      } else if (v.building === 'settlement') {
        html += `
          <g transform="translate(${v.x},${v.y})" ${isCityTarget ? `style="cursor:pointer" onclick="window._onVertexClick(${v.id})"` : ''}>
            ${isCityTarget ? '<circle r="17" fill="rgba(250,204,21,0.5)" stroke="#fde047" stroke-width="2.5" />' : ''}
            <polygon points="0,-13 12,-3 12,11 -12,11 -12,-3" fill="${pl.color.hex}" stroke="${strokeCol}" stroke-width="2.4" />
          </g>`;
      } else if (v.building === 'city') {
        const metroSpire = v.metropolis
          ? `<g pointer-events="none">
               <polygon points="-2,-15 -2,-24 4.5,-32 11,-24 11,-15" fill="${pl.color.hex}" stroke="${strokeCol}" stroke-width="2.6" stroke-linejoin="round" />
             </g>`
          : '';
        html += `
          <g transform="translate(${v.x},${v.y})" ${cityClickable ? `style="cursor:pointer" onclick="window._onVertexClick(${v.id})"` : ''}>
            ${cityClickable ? '<circle r="21" fill="rgba(250,204,21,0.45)" stroke="#fde047" stroke-width="2.6" />' : ''}
            ${metroSpire}
            <polygon points="-14,12 -14,-6 -5,-6 -5,-15 14,-15 14,12" fill="${pl.color.hex}" stroke="${strokeCol}" stroke-width="2.6" />
            <text y="3" text-anchor="middle" font-size="12" fill="${starCol}" font-weight="900">★</text>
            ${v.cityWall ? `<path d="M-19,15 L-19,4 L-14,4 L-14,8 L-9,8 L-9,4 L-4,4 L-4,8 L4,8 L4,4 L9,4 L9,8 L14,8 L14,4 L19,4 L19,15 Z" fill="${pl.color.hex}" stroke="${strokeCol}" stroke-width="2.6" stroke-linejoin="round" />` : ''}
          </g>`;
      }
    }

    // 5.5. 騎士カタン：盤面上の騎士コマ
    if (isCkGame(g)) {
      const actSet = new Set(isMyTurn && g.phase === 'main' && state.buildMode === 'ck_activate' ? (va.activateKnights || []) : []);
      const proSet = new Set(isMyTurn && g.phase === 'main' && state.buildMode === 'ck_promote' ? (va.promoteKnights || []) : []);
      const chaseSet = new Set(isMyTurn && g.phase === 'main' && state.buildMode === 'ck_chase' ? (va.chaseRobberKnights || []) : []);
      const moveSrcSet = new Set(isMyTurn && g.phase === 'main' && state.buildMode === 'ck_move_src' ? (va.moveKnights || []) : []);
      const moveDstSet = new Set(isMyTurn && g.phase === 'main' && state.buildMode === 'ck_move_dst' ? ((va.knightMoveMap && va.knightMoveMap[state.moveKnightFromId]) || []) : []);
      for (const v of b.vertices) {
        if (!v.knight) continue;
        const pl = playerById.get(v.knight.owner);
        if (!pl) continue;
        const kClick = actSet.has(v.id) || proSet.has(v.id) || chaseSet.has(v.id) || moveSrcSet.has(v.id) || moveDstSet.has(v.id);
        const textCol = pl.color.id === 'white' || pl.color.id === 'orange' ? '#0f172a' : '#fff';
        html += `
          <g transform="translate(${v.x},${v.y})" ${kClick ? `style="cursor:pointer" onclick="window._onVertexClick(${v.id})"` : ''}>
            ${kClick ? '<circle r="18" fill="rgba(250,204,21,0.5)" stroke="#fde047" stroke-width="2.8" />' : ''}
            ${v.knight.active ? '<circle r="14.5" fill="none" stroke="#fde047" stroke-width="2.6" />' : ''}
            <circle r="11.5" fill="${pl.color.hex}" stroke="${v.knight.active ? '#fef08a' : '#94a3b8'}" stroke-width="2.2" opacity="${v.knight.active ? 1 : 0.72}" />
            <text y="4" text-anchor="middle" font-size="11" font-weight="900" fill="${textCol}">⚔${v.knight.level}</text>
          </g>`;
      }
    }

    // 6. クリック可能な頂点ターゲット（開拓地・騎士雇用・騎士移動先・投降兵無料配置）
    let vertexTargets = [];
    if (isMyTurn) {
      if (g.phase === 'setup_settlement') vertexTargets = va.setupSettlements;
      else if (g.phase === 'ck_place_knight') vertexTargets = va.freeKnightSpots || [];
      else if (g.phase === 'main' && state.buildMode === 'settlement') vertexTargets = va.settlements;
      else if (g.phase === 'main' && state.buildMode === 'ck_knight') vertexTargets = va.knights || [];
      else if (g.phase === 'main' && state.buildMode === 'ck_move_dst') {
        vertexTargets = ((va.knightMoveMap && va.knightMoveMap[state.moveKnightFromId]) || []).filter((vid) => !b.vertices[vid]?.knight);
      }
    }
    for (const vid of vertexTargets) {
      const v = b.vertices[vid];
      html += `<circle cx="${v.x}" cy="${v.y}" r="11.5" class="vertex-target" onclick="window._onVertexClick(${vid})" />`;
    }

    // 6.2. 初期配置の仮置きプレビュー描画（「これで確定」押下前）
    if (isMyTurn && state.pendingConfirm) {
      const myPl = playerById.get(state.me.id);
      if (myPl) {
        if (state.pendingConfirm.type === 'setup_settlement' && g.phase === 'setup_settlement') {
          const v = b.vertices[state.pendingConfirm.vertexId];
          if (v) {
            const myOwnedCount = b.vertices.filter((vv) => vv.owner === state.me.id).length;
            const isInitialCity = isCkGame(g) && myOwnedCount >= 1;
            const strokeCol = myPl.color.stroke || '#fff';
            html += `
              <g transform="translate(${v.x},${v.y})" pointer-events="none">
                <circle r="19" fill="rgba(52,211,153,0.32)" stroke="#34d399" stroke-width="3" stroke-dasharray="4 3" />
                ${isInitialCity
                ? `<polygon points="-14,12 -14,-6 -5,-6 -5,-15 14,-15 14,12" fill="${myPl.color.hex}" stroke="${strokeCol}" stroke-width="2.6" opacity="0.88" />`
                : `<polygon points="0,-13 12,-3 12,11 -12,11 -12,-3" fill="${myPl.color.hex}" stroke="${strokeCol}" stroke-width="2.4" opacity="0.88" />`}
              </g>`;
          }
        } else if (state.pendingConfirm.type === 'setup_road' && g.phase === 'setup_road') {
          const e = b.edges[state.pendingConfirm.edgeId];
          if (e) {
            html += `<line x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}" stroke="#34d399" stroke-width="13" stroke-linecap="round" opacity="0.7" pointer-events="none" />`;
            html += `<line x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}" stroke="${myPl.color.hex}" stroke-width="7" stroke-linecap="round" pointer-events="none" />`;
          }
        }
      }
    }

    // 6.5. AIアシストON時：推奨1位の頂点/辺/マスを盤面に緑でリアルタイムガイド
    if (state.showAiAssist && isMyTurn && g.liveAssist && g.liveAssist.items?.length > 0) {
      const topItem = g.liveAssist.items[0];
      const topHl = topItem.highlight;
      if (topHl && topHl.vertexId !== undefined) {
        const v = b.vertices[topHl.vertexId];
        if (v) {
          html += `<circle cx="${v.x}" cy="${v.y}" r="18" fill="none" stroke="#34d399" stroke-width="3.6" stroke-dasharray="5 3" pointer-events="none" />`;
          html += `<text x="${v.x}" y="${v.y - 21}" text-anchor="middle" font-size="12" font-weight="900" fill="#34d399" stroke="#0f172a" stroke-width="3" paint-order="stroke" pointer-events="none">AI ${topItem.recommendPct}%</text>`;
        }
      } else if (topHl && topHl.edgeId !== undefined) {
        const e = b.edges[topHl.edgeId];
        if (e) {
          html += `<line x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}" stroke="#34d399" stroke-width="11" stroke-linecap="round" opacity="0.65" pointer-events="none" />`;
          html += `<text x="${(e.x1 + e.x2) / 2}" y="${(e.y1 + e.y2) / 2 - 10}" text-anchor="middle" font-size="12" font-weight="900" fill="#34d399" stroke="#0f172a" stroke-width="3" paint-order="stroke" pointer-events="none">AI ${topItem.recommendPct}%</text>`;
        }
      } else if (topHl && topHl.hexId !== undefined) {
        const hex = b.hexes[topHl.hexId];
        if (hex) {
          const pts = hex.vertexIds.map((vid) => `${b.vertices[vid].x},${b.vertices[vid].y}`).join(' ');
          html += `<polygon points="${pts}" fill="none" stroke="#34d399" stroke-width="4.5" stroke-dasharray="6 3" pointer-events="none" />`;
          html += `<text x="${hex.x}" y="${hex.y - 34}" text-anchor="middle" font-size="12" font-weight="900" fill="#34d399" stroke="#0f172a" stroke-width="3" paint-order="stroke" pointer-events="none">AI ${topItem.recommendPct}%</text>`;
        }
      }
    }

    // 7. 資源獲得フローティングSVGエフェクト（サイコロ着地直後の1.7秒間）
    if (g.lastDice && g.lastDice.seq === state.activeGainFxSeq && g.lastDice.gainVertices?.length > 0) {
      for (const gv of g.lastDice.gainVertices) {
        const v = b.vertices[gv.vertexId];
        if (!v) continue;
        const txt = gv.items.map((it) => `+${cardMeta(it.key).icon}${it.amt > 1 ? `×${it.amt}` : ''}`).join(' ');
        const isMine = gv.playerId === state.me?.id;
        html += `
          <g transform="translate(${v.x},${v.y - 20})" pointer-events="none">
            <text class="gain-float-svg" text-anchor="middle" font-size="${isMine ? '15' : '12'}" font-weight="900" fill="${isMine ? '#6ee7b7' : '#fde68a'}" stroke="#0f172a" stroke-width="3.2" paint-order="stroke">${txt}</text>
          </g>`;
      }
    }

    svg.innerHTML = html;
  }

  window._onVertexClick = (vid) => {
    const g = state.game;
    if (g.phase === 'setup_settlement') sendAction({ type: 'place_setup_settlement', vertexId: vid });
    else if (g.phase === 'ck_place_knight') sendAction({ type: 'place_free_knight', vertexId: vid });
    else if (g.phase === 'ck_place_metropolis') sendAction({ type: 'choose_metropolis_city', vertexId: vid });
    else if (g.phase === 'main' && state.buildMode === 'settlement') {
      sendAction({ type: 'build_settlement', vertexId: vid }, () => { state.buildMode = null; });
    } else if (g.phase === 'main' && state.buildMode === 'city') {
      sendAction({ type: 'build_city', vertexId: vid }, () => { state.buildMode = null; });
    } else if (g.phase === 'main' && state.buildMode === 'ck_knight') {
      sendAction({ type: 'build_knight', vertexId: vid }, () => { state.buildMode = null; });
    } else if (g.phase === 'main' && state.buildMode === 'ck_activate') {
      sendAction({ type: 'activate_knight', vertexId: vid }, () => { state.buildMode = null; });
    } else if (g.phase === 'main' && state.buildMode === 'ck_promote') {
      sendAction({ type: 'promote_knight', vertexId: vid }, () => { state.buildMode = null; });
    } else if (g.phase === 'main' && state.buildMode === 'ck_chase') {
      sendAction({ type: 'knight_chase_robber', vertexId: vid }, () => { state.buildMode = null; });
    } else if (g.phase === 'main' && state.buildMode === 'ck_wall') {
      sendAction({ type: 'build_city_wall', vertexId: vid }, () => { state.buildMode = null; });
    } else if (g.phase === 'main' && state.buildMode === 'ck_move_src') {
      state.moveKnightFromId = vid;
      state.buildMode = 'ck_move_dst';
      renderAll();
      showToast('🏃 騎士の移動先（光っている頂点・または敵の弱騎士）をタップしてください', true);
    } else if (g.phase === 'main' && state.buildMode === 'ck_move_dst' && state.moveKnightFromId !== null) {
      const fromId = state.moveKnightFromId;
      sendAction({ type: 'move_knight', fromVertexId: fromId, toVertexId: vid }, () => {
        state.buildMode = null;
        state.moveKnightFromId = null;
      });
    }
  };

  window._onEdgeClick = (eid) => {
    const g = state.game;
    if (g.phase === 'setup_road') {
      // 最後の手番プレイヤーの1つ目の街道は続けて自分の2つ目の配置になるため即確定（Undo可）
      const meP = getMePlayer();
      const myBuildings = g.board.vertices.filter((v) => v.owner === state.me.id).length;
      const isLastPlayerFirstRoad = meP && meP.seatIndex === g.players.length - 1 && myBuildings === 1;
      if (isLastPlayerFirstRoad) {
        sendAction({ type: 'place_setup_road', edgeId: eid });
      } else {
        state.pendingConfirm = { type: 'setup_road', edgeId: eid };
        renderAll();
      }
    } else if (g.phase === 'road_building') {
      const va = g.validActions || {};
      const isShipOnly = isSfGame(g) && (va.ships || []).includes(eid) && !(va.roads || []).includes(eid);
      sendAction({ type: isShipOnly ? 'build_ship' : 'build_road', edgeId: eid });
    } else if (g.phase === 'main' && state.buildMode === 'road') {
      // 連続タップでポンポン街道を置けるように buildMode は維持（資源切れ時に自動解除）
      sendAction({ type: 'build_road', edgeId: eid });
    } else if (g.phase === 'main' && state.buildMode === 'sf_ship') {
      sendAction({ type: 'build_ship', edgeId: eid });
    } else if (g.phase === 'main' && state.buildMode === 'sf_move_ship_src') {
      state.moveShipFromId = eid;
      state.buildMode = 'sf_move_ship_dst';
      renderAll();
      showToast('⛵ 移動先の海辺（黄色く光っている辺）をタップしてください', true);
    } else if (g.phase === 'main' && state.buildMode === 'sf_move_ship_dst' && state.moveShipFromId !== null) {
      const fromId = state.moveShipFromId;
      state.buildMode = null;
      state.moveShipFromId = null;
      sendAction({ type: 'move_ship', fromEdgeId: fromId, toEdgeId: eid });
    } else if (g.phase === 'main' && state.buildMode === 'ck_diplomat' && state.pendingProgressCardId) {
      const cid = state.pendingProgressCardId;
      const wasOwn = g.board.edges[eid]?.owner === state.me.id;
      state.buildMode = null;
      state.pendingProgressCardId = null;
      sendAction({ type: 'play_progress_card', cardId: cid, options: { edgeId: eid } }, () => {
        if (wasOwn && state.game?.phase === 'road_building') {
          showToast('🛤️ 自分の街道を回収しました！盤面の光っている辺をタップして無料で1本置き直してください', true);
        }
      });
    }
  };

  window._onHexClick = (hid) => {
    const g = state.game;
    if (g.phase === 'robber_move') {
      sendAction({ type: 'move_robber', hexId: hid });
    } else if (g.phase === 'main' && state.buildMode === 'ck_inventor' && state.pendingProgressCardId) {
      if (state.inventorHex1 === null) {
        state.inventorHex1 = hid;
        renderAll();
        showToast('💡 入れ替える2つ目のヘクスを盤面上でタップしてください', true);
      } else if (state.inventorHex1 === hid) {
        state.inventorHex1 = null;
        renderAll();
      } else {
        const cid = state.pendingProgressCardId;
        const h1 = state.inventorHex1;
        sendAction({ type: 'play_progress_card', cardId: cid, options: { hex1: h1, hex2: hid } }, () => {
          state.buildMode = null;
          state.pendingProgressCardId = null;
          state.inventorHex1 = null;
        });
      }
    }
  };

  // -------------------------------------------------------------------------
  // アクションボタン制御
  // -------------------------------------------------------------------------
  function renderHandAndActions(meP, isMyTurn) {
    const g = state.game;
    const hand = meP?.resources || { wood: 0, brick: 0, sheep: 0, wheat: 0, ore: 0 };

    const isFinished = g.phase === 'finished';
    $('action-bar').classList.toggle('hidden', isFinished);

    // 初期配置・ターン終了の「これで確定」確認バー
    const confirmBar = $('confirm-action-bar');
    if (confirmBar) {
      const pc = isMyTurn && !isFinished ? state.pendingConfirm : null;
      const validPc = pc && (
        (pc.type === 'setup_settlement' && g.phase === 'setup_settlement') ||
        (pc.type === 'setup_road' && g.phase === 'setup_road') ||
        (pc.type === 'buy_dev' && g.phase === 'main' && !isCkGame(g) && g.devDeckCount > 0) ||
        (pc.type === 'end_turn' && g.phase === 'main')
      );
      if (!validPc) {
        confirmBar.classList.add('hidden');
      } else {
        const myOwnedCount = g.board.vertices.filter((vv) => vv.owner === state.me.id).length;
        const pieceLabel = (isCkGame(g) && myOwnedCount >= 1) ? '初期都市' : '初期開拓地';
        const msg = pc.type === 'setup_settlement'
          ? `📍 ${pieceLabel}を仮置き中（別の場所をタップで変更可）`
          : pc.type === 'setup_road'
            ? '🛤️ 初期街道を仮置き中（別の辺をタップで変更可）'
            : pc.type === 'buy_dev'
              ? `🃏 発展カードを1枚購入しますか？（🐑1・🌾1・⛰️1 / 残${g.devDeckCount}枚）`
              : '⏭️ このターンを終了しますか？';
        confirmBar.classList.remove('hidden');
        confirmBar.innerHTML = `
          <span>${msg}</span>
          <div class="confirm-action-btns">
            <button type="button" class="btn btn-sm btn-emerald" onclick="window._confirmPendingAction()">✅ これで確定</button>
            <button type="button" class="btn btn-sm btn-outline" onclick="window._cancelPendingAction()">キャンセル</button>
          </div>`;
      }
    }

    // 麻雀AI（Mortal / NAGA）風 リアルタイム推奨行動バー
    const assistEl = $('ai-assist-bar');
    if (assistEl) {
      const la = state.showAiAssist && isMyTurn && !isFinished ? g.liveAssist : null;
      if (!la || !la.items || la.items.length === 0) {
        assistEl.classList.add('hidden');
      } else {
        assistEl.classList.remove('hidden');
        const medals = ['🥇', '🥈', '🥉'];
        assistEl.innerHTML = `
          <div class="assist-head">${t('aiAssistTitle')}</div>
          <div class="assist-list">
            ${la.items.map((it, i) => `
              <div class="assist-item ${i === 0 ? 'top1' : ''}">
                <div class="assist-row">
                  <span class="assist-lbl">${medals[i] || ''} ${escapeHtml(it.label)}</span>
                  <strong class="assist-pct">${it.recommendPct}%</strong>
                </div>
                <div class="assist-gauge"><div class="assist-fill ${i === 0 ? 'top1' : ''}" style="width:${it.recommendPct}%"></div></div>
              </div>
            `).join('')}
          </div>`;
      }
    }
    const finBar = $('finished-bar');
    finBar.classList.toggle('hidden', !isFinished);
    if (isFinished) {
      finBar.innerHTML = `
        <button class="btn btn-primary" style="flex:1" onclick="window._openVictoryModal()">${t('resultBtn')}</button>
      `;
    }

    const isMain = isMyTurn && g.phase === 'main';
    // 街道連続建設モード中、資源や配置先が尽きたら自動で解除
    if (state.buildMode === 'road' && !(isMain && g.validActions.roads.length > 0)) {
      state.buildMode = null;
    }

    const canRoll = isMyTurn && (g.phase === 'pre_roll' || g.phase === 'order_roll');
    $('act-roll').disabled = !canRoll;
    $('act-roll').textContent = g.phase === 'order_roll' ? t('actOrder') : t('actRoll');
    $('act-road').disabled = !(isMain && g.validActions.roads.length > 0);
    $('act-settlement').disabled = !(isMain && g.validActions.settlements.length > 0);
    $('act-city').disabled = !(isMain && g.validActions.cities.length > 0);
    if (meP) {
      const rLeft = meP.roadsLeft ?? 15;
      const sLeft = meP.settlementsLeft ?? 5;
      const cLeft = meP.citiesLeft ?? 4;
      $('act-road').innerHTML = `${t('actRoad')} <small>${t('costRoad')} (${rLeft})</small>`;
      $('act-settlement').innerHTML = `${t('actSettlement')} <small>${t('costSettlement')} (${sLeft})</small>`;
      $('act-city').innerHTML = `${t('actCity')} <small>${t('costCity')} (${cLeft})</small>`;
    }
    const isCk = isCkGame(g);
    const isSf = isSfGame(g);
    if (state.buildMode === 'sf_ship' && !(isMain && (g.validActions.ships || []).length > 0)) {
      state.buildMode = null;
    }
    if ($('act-sf-ship')) {
      $('act-sf-ship').classList.toggle('hidden', !isSf);
      $('act-sf-ship').disabled = !(isMain && (g.validActions.ships || []).length > 0);
      if (meP) $('act-sf-ship').innerHTML = `${L('⛵ 船', '⛵ Ship', '⛵ Barco')} <small>🌲🐑 (${meP.shipsLeft ?? 15})</small>`;
    }
    if ($('act-sf-move-ship')) {
      $('act-sf-move-ship').classList.toggle('hidden', !isSf);
      $('act-sf-move-ship').disabled = !(isMain && (g.validActions.movableShips || []).length > 0);
    }
    $('act-buy-dev').classList.toggle('hidden', isCk);
    if ($('act-ck-knight')) {
      $('act-ck-knight').classList.toggle('hidden', !isCk);
      $('act-ck-knight').disabled = !isMain;
    }
    if ($('act-ck-dev')) {
      const hasMyCity = g.board.vertices.some((v) => v.owner === state.me.id && v.building === 'city');
      $('act-ck-dev').classList.toggle('hidden', !isCk);
      $('act-ck-dev').disabled = !(isMain && hasMyCity);
    }
    $('act-buy-dev').disabled = !(isMain && !isCk && g.devDeckCount > 0 && hand.sheep >= 1 && hand.wheat >= 1 && hand.ore >= 1);
    $('act-buy-dev').innerHTML = g.devDeckCount > 0
      ? `${t('actBuyDev')} <small>${t('costDev')}(${g.devDeckCount})</small>`
      : `${t('actBuyDev')} <small>(0)</small>`;
    $('act-bank-trade').disabled = !isMain;
    $('act-player-trade').disabled = !(g.phase === 'main' && !g.activeTrade);
    const undoBtn = $('act-undo');
    undoBtn.disabled = !g.canUndo;
    undoBtn.textContent = t('actUndo');
    $('act-end-turn').disabled = !isMain;

    document.querySelectorAll('.btn-build').forEach((btn) => {
      btn.classList.toggle('active-mode', state.buildMode === btn.dataset.mode);
    });
  }

  window._openVictoryModal = () => openVictoryModal();
  window._openLuckModal = () => openLuckModal();
  window._returnToLobby = () => {
    socket.emit('return_to_lobby', {}, (res) => {
      if (!res?.ok) showToast(res?.error || 'ロビーに戻れません');
      else closeModal();
    });
  };
  window._rematch = (sameMap = false) => {
    socket.emit('rematch', { sameMap: !!sameMap }, (res) => {
      if (!res?.ok) showToast(res?.error || '再戦できません');
      else closeModal();
    });
  };
  window._openRematchChoice = () => {
    openModal('rematch_choice', `
      <h3>${t('rematchTitle')}</h3>
      <p class="muted" style="font-size:0.84rem;margin-bottom:12px">${t('rematchDesc')}</p>
      <div style="display:flex;flex-direction:column;gap:8px">
        <button class="btn btn-emerald" onclick="window._returnToLobby()">${t('rematchLobby')}</button>
        <button class="btn btn-primary" onclick="window._rematch(false)">${t('rematchNewMap')}</button>
        <button class="btn btn-outline" onclick="window._rematch(true)">${t('rematchSameMap')}</button>
      </div>
      <div class="modal-actions">
        <button class="btn btn-outline" onclick="window._openVictoryModal()">${t('backToResult')}</button>
      </div>
    `);
  };

  window._openDevCardDetail = (cardId) => {
    const g = state.game;
    const meP = getMePlayer();
    const card = (meP?.devCards || []).find((c) => c.id === cardId && !c.played);
    if (!card) return;

    const isMyTurn = g.currentPlayerId === state.me.id;
    const rightPhase = g.phase === 'pre_roll' || g.phase === 'main';
    let reason = '';
    let canUseNow = false;

    if (card.type === 'vp') {
      reason = '🏆 勝利点カードは持っているだけで自動的に勝利点（+1点）に加算されます。';
    } else if (!isMyTurn || !rightPhase) {
      reason = '⏳ 自分のターン（サイコロ前またはメインフェーズ）に使用できます。';
    } else if (g.devCardPlayedThisTurn) {
      reason = '⚠️ 同じターンに発展カードは2回使えません（1ターン1枚まで）。';
      showToast('同じターンに発展カードは2回使えません');
    } else if (card.boughtTurn === g.turnNumber) {
      reason = '⏳ 購入した同じターンには使えません（次のターンから使用可能）。';
    } else {
      canUseNow = true;
    }

    openModal('dev_detail', `
      <h3>${card.meta.icon} 発展カード：${escapeHtml(card.meta.name)}</h3>
      <div class="luck-section" style="margin-bottom:10px;font-size:0.9rem;line-height:1.6">
        <div><strong>効果：</strong>${escapeHtml(card.meta.desc)}</div>
        <div class="muted" style="margin-top:6px;font-size:0.8rem">※公式ルール：サイコロを振る前にも使用できます（購入ターンは不可／1ターン1枚まで）</div>
      </div>
      ${reason ? `<div style="color:${g.devCardPlayedThisTurn ? '#fca5a5' : '#fde68a'};font-weight:700;font-size:0.86rem;margin-bottom:8px">${reason}</div>` : ''}
      <div class="modal-actions">
        <button class="btn btn-outline" onclick="window._closeModal()">閉じる</button>
        ${canUseNow ? `<button class="btn btn-primary" onclick="window._confirmPlayDevCard(${card.id}, '${card.type}')">✨ このカードを使う</button>` : ''}
      </div>
    `);
  };

  window._confirmPlayDevCard = (cardId, type) => {
    if (type === 'knight' || type === 'road_building') {
      sendAction({ type: 'play_dev_card', cardId }, closeModal);
    } else if (type === 'year_of_plenty') {
      openYearOfPlentyModal(cardId);
    } else if (type === 'monopoly') {
      openMonopolyModal(cardId);
    }
  };

  // -------------------------------------------------------------------------
  // プレイヤー一覧（右サイドバー上部）
  // -------------------------------------------------------------------------
  function renderPlayersPanel() {
    const g = state.game;
    $('players-panel').innerHTML = g.players.map((p) => {
      const isActive = p.id === g.currentPlayerId;
      const isSelf = p.id === state.me.id;
      const wpa = p.luck.wpaTotal ?? 0;
      const lkCls = wpa > 1.5 ? 'luck-pos' : (wpa < -1.5 ? 'luck-neg' : 'luck-zero');
      const lkSign = wpa > 0 ? `+${wpa}%` : `${wpa}%`;
      const badges = [
        p.hasLongestRoad ? t('longestBadge') : '',
        p.hasLargestArmy ? t('armyBadge') : '',
      ].filter(Boolean).join(' ');

      const vb = p.vpBreakdown || { settlements: 0, cities: 0, longestRoad: 0, largestArmy: 0, vpCards: 0 };
      const vpParts = [];
      if (vb.settlements > 0) vpParts.push(`<span class="vp-item">🏠 ${vb.settlements}${t('vpUnit')}</span>`);
      if (vb.cities > 0) vpParts.push(`<span class="vp-item">🏰 ${vb.cities * 2}${t('vpUnit')}(${vb.cities})</span>`);
      if (vb.longestRoad > 0) vpParts.push(`<span class="vp-item">${t('longestBadge')}</span>`);
      if (vb.largestArmy > 0) vpParts.push(`<span class="vp-item">${t('armyBadge')}</span>`);
      if (vb.vpCards > 0) vpParts.push(`<span class="vp-item">🏆 +${vb.vpCards}${t('vpUnit')}</span>`);
      if (vb.metropolisVP > 0) vpParts.push(`<span class="vp-item">👑 +${vb.metropolisVP}${t('vpUnit')}</span>`);
      if (vb.defenderVP > 0) vpParts.push(`<span class="vp-item">🛡️ +${vb.defenderVP}${t('vpUnit')}</span>`);
      if (vb.progressVP > 0) vpParts.push(`<span class="vp-item">📖 +${vb.progressVP}${t('vpUnit')}</span>`);
      if (vb.merchantVP > 0) vpParts.push(`<span class="vp-item">🧳 +${vb.merchantVP}${t('vpUnit')}</span>`);
      const isVpOpen = state.openVpPlayerId === p.id;
      const vpBreakHtml = isVpOpen && vpParts.length > 0 ? `<div class="vp-breakdown">${vpParts.join('')}</div>` : '';

      const burstLimit = p.handLimit || (7 + (isCkGame(g) ? (p.cityWalls || 0) * 2 : 0));
      const pBurstWarn = p.resourceCount > burstLimit;
      const totalChipHtml = `
        <span class="res-chip res-chip-sm res-chip-total ${pBurstWarn ? 'burst-warn' : ''}">
          <span>🃏${t('resTotal')}</span><span class="cnt">${p.resourceCount}/${burstLimit}${pBurstWarn ? '⚠️' : ''}</span>
        </span>`;
      const resChipsHtml = p.resources
        ? RESOURCES.map((r) => {
          const c = p.resources[r] || 0;
          return `<span class="res-chip res-chip-sm ${c === 0 ? 'zero' : ''}" style="background:${RES_META[r].color}" title="${rName(r)}"><span>${RES_META[r].icon}${rShort(r)}</span><span class="cnt">${c}</span></span>`;
        }).join('')
        : '';
      const commChipsHtml = isCkGame(g) && p.commodities
        ? COMMODITIES.map((cm) => {
          const c = p.commodities[cm] || 0;
          const m = cardMeta(cm);
          return `<span class="res-chip res-chip-sm ${c === 0 ? 'zero' : ''}" style="background:${m.color}" title="${m.name}"><span>${m.icon}${m.short}</span><span class="cnt">${c}</span></span>`;
        }).join('')
        : '';

      const isMyTurnNow = g.currentPlayerId === state.me.id;
      const myUnplayedDevs = isSelf ? (p.devCards || []).filter((c) => !c.played) : [];
      const myDevHtml = isSelf && myUnplayedDevs.length > 0
        ? `<div class="player-dev-row">${myUnplayedDevs.map((c) => {
          const canUse = isMyTurnNow && (g.phase === 'pre_roll' || g.phase === 'main') && c.canPlay;
          return `<button type="button" class="dev-pill ${canUse ? 'playable' : ''}" onclick="window._openDevCardDetail(${c.id})">${c.meta.icon}${c.meta.name}${canUse ? '★' : ''}</button>`;
        }).join('')}</div>`
        : '';
      const myProgHtml = isCkGame(g) && isSelf && (p.progressCards || []).length > 0
        ? `<div class="player-dev-row">${p.progressCards.map((c) => {
          const canUse = isMyTurnNow && (c.type === 'alchemist' ? g.phase === 'pre_roll' : g.phase === 'main');
          const trIcon = c.track === 'trade' ? '🟡' : (c.track === 'science' ? '🟢' : '🔵');
          const info = ckCardInfo(c);
          return `<button type="button" class="dev-pill ${canUse ? 'playable' : ''}" onclick="window._playProgressCard(${c.id})" title="${escapeHtml(info.desc)}">${trIcon}${info.icon}${escapeHtml(info.name)}${canUse ? '★' : ''}</button>`;
        }).join('')}</div>`
        : '';

      const pByTr = p.progressCardsByTrack || { trade: 0, science: 0, politics: 0 };
      const progColorSummary = `📜${t('ckProgLbl')} 🟡${pByTr.trade} 🟢${pByTr.science} 🔵${pByTr.politics}`;
      const showLuck = g.phase === 'finished' || g.showLuckInGame !== false;
      const luckSpan = showLuck ? `<span class="luck-tag ${lkCls}">${t('metaLuck')} ${lkSign}</span>` : '';
      const pieceLeftSpan = `<span title="${L('残りコマ数', 'Pieces left', 'Piezas restantes')}">📦🛤️${p.roadsLeft ?? 0}${isSfGame(g) ? ` ⛵${p.shipsLeft ?? 0}` : ''} 🏠${p.settlementsLeft ?? 0} 🏰${p.citiesLeft ?? 0}</span>${isSfGame(g) && (p.islandBonusVP || 0) > 0 ? ` <span class="luck-tag luck-pos">🏝️+${p.islandBonusVP}</span>` : ''}`;
      const metaHtml = isCkGame(g)
        ? `<span>🏛️🟡${p.cityTracks?.trade || 0} 🟢${p.cityTracks?.science || 0} 🔵${p.cityTracks?.politics || 0}</span>
           <span>🛡️${t('ckStrength')} ${p.activeKnightStrength || 0}</span>
           <span>${progColorSummary}</span>
           <span>🛤️${t('metaRoad')} ${p.longestRoadLength}</span>
           ${pieceLeftSpan}
           ${luckSpan}`
        : `<span>📜${t('metaDev')} ${p.devCardCount}</span>
           <span>⚔️${t('metaKnight')} ${p.knightsPlayed}</span>
           <span>🛤️${t('metaRoad')} ${p.longestRoadLength}</span>
           ${pieceLeftSpan}
           ${luckSpan}
           ${p.luck.stolenFromCards > 0 ? `<span class="luck-tag luck-neg">🏴‍☠️${t('metaStolen')} ${p.luck.stolenFromCards}</span>` : ''}`;

      const burstNeed = (g.phase === 'discard' && (g.pendingDiscards?.[p.id] || 0) > 0) ? g.pendingDiscards[p.id] : 0;
      const isBurstPending = burstNeed > 0;
      const burstBadge = isBurstPending ? `<span class="badge-burst">💥 -${burstNeed}</span>` : '';

      return `
        <div class="player-card ${isBurstPending ? 'burst-pending' : (isActive ? 'active-turn' : '')}" style="border-left-color:${p.color.hex}">
          <div class="player-top">
            <span>${escapeHtml(p.name)}${isSelf ? ' ⭐️' : ''}${p.isBot ? ' 🤖' : ''} ${badges}${burstBadge}</span>
            <button type="button" class="player-vp ${isVpOpen ? 'vp-open' : ''}" onclick="window._toggleVpBreakdown('${p.id}')">🏆 ${isSelf || g.phase === 'finished' ? p.totalVP : p.publicVP} ${t('vpUnit')}${p.winProbPct !== null && p.winProbPct !== undefined ? ` <small style="opacity:0.85">(${p.winProbPct}%)</small>` : ''}</button>
          </div>
          ${vpBreakHtml}
          <div class="player-res-row">${totalChipHtml}${resChipsHtml}${commChipsHtml}</div>
          ${myDevHtml}${myProgHtml}
          <div class="player-meta">${metaHtml}</div>
        </div>`;
    }).join('');
  }

  window._toggleVpBreakdown = (playerId) => {
    state.openVpPlayerId = state.openVpPlayerId === playerId ? null : playerId;
    renderPlayersPanel();
  };

  function translateLogText(text) {
    const lang = i18n ? i18n.getLang() : 'ja';
    if (lang === 'ja' || !text) return text;
    let s = String(text);
    const rules = lang === 'en' ? [
      [/^🏝️ カタン開拓スタート！まずはサイコロを振って順番を決めます（(.+?) の番）。$/, '🏝️ Game started! Roll dice to determine turn order ($1\'s turn).'],
      [/^🎲【順番決め】(.+?)：(\d+) ＋ (\d+) ＝ 【(\d+)】$/, '🎲 [Order] $1: $2 + $3 = [$4]'],
      [/^👑 先手決定！(.+?) が1番手です（(.+?)）$/, '👑 Turn order decided! $1 goes first ($2)'],
      [/^(.+?) が(\d+)つ目の開拓地を配置/, '$1 placed initial settlement #$2'],
      [/^(.+?) が初期街道を配置/, '$1 placed an initial road'],
      [/^(.+?) が初期船を配置/, '$1 placed an initial ship'],
      [/^(.+?) が初期都市を配置/, '$1 placed an initial city'],
      [/^🎲 (.+?) の出目：(.+)$/, '🎲 $1 rolled: $2'],
      [/^⏭️ (.+?) がターン終了/, '⏭️ $1 ended their turn'],
      [/^🏠 (.+?) が開拓地を建設/, '🏠 $1 built a settlement'],
      [/^🏰 (.+?) が都市を建設/, '🏰 $1 built a city'],
      [/^🛤️ (.+?) が街道を建設/, '🛤️ $1 built a road'],
      [/^⛵ (.+?) が船を建造/, '⛵ $1 built a ship'],
      [/^🧭 (.+?) が船を移動/, '🧭 $1 moved a ship'],
      [/^🃏 (.+?) が発展カードを購入/, '🃏 $1 bought a development card'],
      [/^⚓ (.+?) が銀行貿易/, '⚓ $1 made a bank trade'],
      [/^🏴‍☠️ (.+?) が盗賊を移動/, '🏴‍☠️ $1 moved the robber'],
      [/^☠️ (.+?) が海賊を移動/, '☠️ $1 moved the pirate'],
      [/^⚔️ (.+?) が騎士を雇用/, '⚔️ $1 hired a knight'],
      [/^⚡ (.+?) が騎士を活性化/, '⚡ $1 activated a knight'],
      [/^🏛️ (.+?) が(.+?)を開発/, '🏛️ $1 upgraded $2'],
      [/^🏆 (.+?) が勝利/, '🏆 $1 won the game!'],
    ] : [
      [/^🏝️ カタン開拓スタート！まずはサイコロを振って順番を決めます（(.+?) の番）。$/, '🏝️ ¡Comienza Catan! Tiren los dados para decidir el orden (turno de $1).'],
      [/^🎲【順番決め】(.+?)：(\d+) ＋ (\d+) ＝ 【(\d+)】$/, '🎲 [Orden] $1: $2 + $3 = [$4]'],
      [/^👑 先手決定！(.+?) が1番手です（(.+?)）$/, '👑 ¡Orden decidido! $1 va primero ($2)'],
      [/^(.+?) が(\d+)つ目の開拓地を配置/, '$1 colocó su poblado inicial #$2'],
      [/^(.+?) が初期街道を配置/, '$1 colocó una carretera inicial'],
      [/^(.+?) が初期船を配置/, '$1 colocó un barco inicial'],
      [/^(.+?) が初期都市を配置/, '$1 colocó una ciudad inicial'],
      [/^🎲 (.+?) の出目：(.+)$/, '🎲 $1 sacó: $2'],
      [/^⏭️ (.+?) がターン終了/, '⏭️ $1 terminó su turno'],
      [/^🏠 (.+?) が開拓地を建設/, '🏠 $1 construyó un poblado'],
      [/^🏰 (.+?) が都市を建設/, '🏰 $1 construyó una ciudad'],
      [/^🛤️ (.+?) が街道を建設/, '🛤️ $1 construyó una carretera'],
      [/^⛵ (.+?) が船を建造/, '⛵ $1 construyó un barco'],
      [/^🧭 (.+?) が船を移動/, '🧭 $1 movió un barco'],
      [/^🃏 (.+?) が発展カードを購入/, '🃏 $1 compró una carta de desarrollo'],
      [/^⚓ (.+?) が銀行貿易/, '⚓ $1 hizo un cambio con el banco'],
      [/^🏴‍☠️ (.+?) が盗賊を移動/, '🏴‍☠️ $1 movió al ladrón'],
      [/^☠️ (.+?) が海賊を移動/, '☠️ $1 movió al pirata'],
      [/^⚔️ (.+?) が騎士を雇用/, '⚔️ $1 contrató un caballero'],
      [/^⚡ (.+?) が騎士を活性化/, '⚡ $1 activó un caballero'],
      [/^🏛️ (.+?) が(.+?)を開発/, '🏛️ $1 mejoró $2'],
      [/^🏆 (.+?) が勝利/, '🏆 ¡$1 ganó la partida!'],
    ];
    for (const [re, rep] of rules) {
      if (re.test(s)) return s.replace(re, rep);
    }
    return s;
  }

  function renderLogs() {
    if (state.modalType !== 'log') return;
    const logEl = $('modal-game-log');
    if (!logEl) return;
    logEl.innerHTML = state.game.logs.map((l) => `<div class="log-item">${escapeHtml(translateLogText(l.text))}</div>`).join('');
    logEl.scrollTop = logEl.scrollHeight;
  }

  // -------------------------------------------------------------------------
  // プレイヤー間交渉バナー
  // -------------------------------------------------------------------------
  function renderTradeBanner() {
    const banner = $('trade-banner');
    const tr = state.game.activeTrade;
    if (!tr) {
      banner.classList.add('hidden');
      return;
    }
    banner.classList.remove('hidden');
    const keys = activeCardKeys();
    const giveStr = keys.filter((k) => (tr.give[k] || 0) > 0).map((k) => `${cardMeta(k).icon}×${tr.give[k]}`).join(' ');
    const wantStr = keys.filter((k) => (tr.want[k] || 0) > 0).map((k) => `${cardMeta(k).icon}×${tr.want[k]}`).join(' ');

    const targetLabel = tr.targetName ? `（${escapeHtml(tr.targetName)} 宛）` : '（誰でもOK）';

    if (tr.fromId === state.me.id) {
      const targetPlayers = tr.targetId
        ? state.game.players.filter((p) => p.id === tr.targetId)
        : state.game.players.filter((p) => p.id !== state.me.id);
      const partners = targetPlayers.map((p) => {
        const st = tr.responses[p.id];
        if (st === 'accepted') {
          return `<button class="btn btn-sm btn-emerald" onclick="window._confirmTrade('${p.id}')">✅ ${escapeHtml(p.name)}と交換</button>`;
        }
        return `<span class="muted">${escapeHtml(p.name)}: ${st === 'declined' ? '❌辞退' : '⏳待機'}</span>`;
      }).join(' ');
      banner.innerHTML = `
        <div>🤝 <strong>あなたの交渉${targetLabel}</strong>：【出す】${giveStr} ⇄ 【希望】${wantStr}</div>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
          ${partners}
          <button class="btn btn-sm btn-danger" onclick="window._cancelTrade()">取消</button>
        </div>`;
    } else if (tr.targetId && tr.targetId !== state.me.id) {
      banner.innerHTML = `
        <div>🤝 <strong>${escapeHtml(tr.fromName)} → ${escapeHtml(tr.targetName)} 宛の交渉</strong>：【出す】${giveStr} ⇄ 【希望】${wantStr}</div>
        <span class="muted">（別のプレイヤー宛の提案）</span>`;
    } else {
      const myResp = tr.responses[state.me.id];
      const btns = myResp === 'pending'
        ? `<button class="btn btn-sm btn-emerald" onclick="window._respondTrade(true)">承諾する</button>
           <button class="btn btn-sm btn-danger" onclick="window._respondTrade(false)">辞退</button>`
        : `<span>${myResp === 'accepted' ? '✅ 承諾済み（提案者の確定待ち）' : '❌ 辞退済み'}</span>`;
      banner.innerHTML = `
        <div>🤝 <strong>${escapeHtml(tr.fromName)}からの提案${targetLabel}</strong>：【相手が出す】${giveStr} ⇄ 【あなたが渡す】${wantStr}</div>
        <div style="display:flex;gap:6px">${btns}</div>`;
    }
  }

  window._respondTrade = (accept) => sendAction({ type: 'respond_trade', accept });
  window._confirmTrade = (targetId) => sendAction({ type: 'confirm_trade', targetId });
  window._cancelTrade = () => sendAction({ type: 'cancel_trade' });

  // =========================================================================
  // 🍀 運カウンター HTML ビルダー（サイドバー ＆ モーダル共通）
  // =========================================================================
  function buildWinProbChartInnerHtml(g, selectedIdx) {
    const hist = g.luckStats?.winProbHistory || [];
    if (hist.length < 2) return '';

    const W = 440, H = 170, padL = 32, padR = 12, padT = 12, padB = 22;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const n = hist.length;
    const sel = (selectedIdx !== null && selectedIdx >= 0 && selectedIdx < n) ? selectedIdx : n - 1;

    let grid = '';
    for (const pct of [0, 25, 50, 75, 100]) {
      const y = padT + plotH * (1 - pct / 100);
      grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#2a4361" stroke-width="1" stroke-dasharray="3 3" />`;
      grid += `<text x="${padL - 4}" y="${y + 3}" text-anchor="end" font-size="9" fill="#94a3b8">${pct}%</text>`;
    }

    let lines = '';
    for (const p of g.players) {
      const pts = hist.map((pt, i) => {
        const x = padL + (i / (n - 1)) * plotW;
        const val = pt.probs[p.id] ?? 25;
        const y = padT + plotH * (1 - Math.max(0, Math.min(100, val)) / 100);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      }).join(' ');
      lines += `<polyline fill="none" stroke="${p.color.hex}" stroke-width="2.4" stroke-linejoin="round" points="${pts}" />`;
    }

    // 選択中ポイントの縦ガイド線＆各プレイヤーのマーカー
    const selX = padL + (sel / (n - 1)) * plotW;
    let markerSvg = `<line x1="${selX.toFixed(1)}" y1="${padT}" x2="${selX.toFixed(1)}" y2="${H - padB}" stroke="#fde047" stroke-width="1.5" stroke-dasharray="3 2" pointer-events="none" />`;
    for (const p of g.players) {
      const val = hist[sel].probs[p.id] ?? 25;
      const y = padT + plotH * (1 - Math.max(0, Math.min(100, val)) / 100);
      markerSvg += `<circle cx="${selX.toFixed(1)}" cy="${y.toFixed(1)}" r="4.2" fill="${p.color.hex}" stroke="#fff" stroke-width="1.5" pointer-events="none" />`;
    }

    // タップ用の透明ヒット領域（各ステップごと）
    const stepW = plotW / n;
    let hitRects = '';
    for (let i = 0; i < n; i++) {
      const cx = padL + (i / (n - 1)) * plotW;
      const rx = Math.max(padL, cx - stepW / 2);
      const rw = Math.min(W - padR, cx + stepW / 2) - rx;
      hitRects += `<rect x="${rx.toFixed(1)}" y="${padT}" width="${Math.max(4, rw).toFixed(1)}" height="${plotH}" fill="transparent" style="cursor:pointer" onclick="window._selectChartPoint(${i})" />`;
    }

    const legend = g.players.map((p) =>
      `<span style="display:inline-flex;align-items:center;gap:4px;font-size:0.74rem;font-weight:700">
        <span style="width:10px;height:10px;border-radius:3px;background:${p.color.hex};display:inline-block;border:1px solid #475569"></span>
        ${escapeHtml(p.name)}
      </span>`
    ).join(' ');

    // 選択中ポイントの詳細カード（原因・各プレイヤーの勝率増減・同ターンの出来事）
    const curPt = hist[sel];
    const deltaBadges = g.players.map((p) => {
      const val = curPt.probs[p.id] ?? 0;
      const d = curPt.deltas?.[p.id] || 0;
      const col = d >= 2 ? '#6ee7b7' : (d <= -2 ? '#fca5a5' : '#e2e8f0');
      const dStr = d > 0 ? `+${d}%` : (d < 0 ? `${d}%` : '±0%');
      return `<span class="wp-delta-chip" style="border-left:3px solid ${p.color.hex};color:${col}">
        ${escapeHtml(p.name)} <strong>${val}%</strong> <small>(${dStr})</small>
      </span>`;
    }).join('');

    // 同じターンに起きた全イベントを一覧表示（クリックでジャンプ可能）
    const sameTurnEvents = hist
      .map((pt, idx) => ({ pt, idx }))
      .filter(({ pt }) => pt.turn === curPt.turn)
      .map(({ pt, idx }) => {
        const isCur = idx === sel;
        const maxMover = g.players
          .map((p) => ({ name: p.name, d: pt.deltas?.[p.id] || 0 }))
          .sort((a, b) => Math.abs(b.d) - Math.abs(a.d))[0];
        const moveTxt = maxMover && Math.abs(maxMover.d) >= 0.5
          ? ` <small style="color:${maxMover.d > 0 ? '#6ee7b7' : '#fca5a5'}">(${escapeHtml(maxMover.name)} ${maxMover.d > 0 ? '+' : ''}${maxMover.d}%)</small>`
          : '';
        return `<button type="button" class="wp-turn-ev ${isCur ? 'active' : ''}" onclick="window._selectChartPoint(${idx})">
          #${idx} ${escapeHtml(pt.actor)}：${escapeHtml(pt.action)}${moveTxt}
        </button>`;
      }).join('');

    return `
      <h4>📈 勝利確率の推移 <small class="muted" style="font-weight:400">（グラフをタップで原因を確認）</small></h4>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:6px">${legend}</div>
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;background:#0b1622;border-radius:10px;border:1px solid #2a4361;touch-action:manipulation">
        ${grid}
        ${lines}
        ${markerSvg}
        ${hitRects}
        <text x="${padL}" y="${H - 5}" font-size="9" fill="#94a3b8">開始</text>
        <text x="${W - padR}" y="${H - 5}" text-anchor="end" font-size="9" fill="#94a3b8">決着 / 現在 (計${n}手)</text>
      </svg>
      <div class="wp-detail-box">
        <div class="wp-detail-head">
          <span><strong>第${curPt.turn}ターン</strong> <small class="muted">(#${sel} / ${n - 1})</small></span>
          <div style="display:flex;gap:4px">
            <button type="button" class="btn btn-sm btn-outline" ${sel <= 0 ? 'disabled' : ''} onclick="window._selectChartPoint(${sel - 1})">◀</button>
            <button type="button" class="btn btn-sm btn-outline" ${sel >= n - 1 ? 'disabled' : ''} onclick="window._selectChartPoint(${sel + 1})">▶</button>
          </div>
        </div>
        <div class="wp-detail-cause">📌 <strong>${escapeHtml(curPt.actor)}</strong>：${escapeHtml(curPt.action)}</div>
        <div class="wp-delta-row">${deltaBadges}</div>
        <div class="wp-turn-list">
          <div class="muted" style="font-size:0.7rem;margin-bottom:3px">第${curPt.turn}ターンの出来事（タップで切替）</div>
          ${sameTurnEvents}
        </div>
      </div>`;
  }

  window._selectChartPoint = (idx) => {
    if (!state.game) return;
    state.selectedChartIdx = idx;
    const root = $('wp-chart-root');
    if (root) {
      root.innerHTML = buildWinProbChartInnerHtml(state.game, idx);
    }
  };

  function buildWinProbChartHtml(g) {
    const hist = g.luckStats?.winProbHistory || [];
    if (hist.length < 2) {
      if (g.phase !== 'finished' && !g.showWinProbInGame) {
        return `<div class="luck-section"><h4>${L('📈 勝利確率の推移グラフ', '📈 Win Probability Chart', '📈 Gráfico de Probabilidad de Victoria')}</h4><p class="muted" style="font-size:0.78rem">${L('🔒 試合中の勝率表示はOFFです。ゲーム終了後の詳細リザルトで全ターンの推移グラフと行動別変化を公開します。', '🔒 Live win probability is OFF. Full turn-by-turn chart will be revealed in the post-game results.', '🔒 Probabilidad en vivo desactivada. El gráfico completo se mostrará al finalizar la partida.')}</p></div>`;
      }
      return '';
    }
    return `<div class="luck-section" id="wp-chart-root">${buildWinProbChartInnerHtml(g, state.selectedChartIdx)}</div>`;
  }

  function buildLuckHtml(g) {
    const ls = g.luckStats;
    const maxCnt = Math.max(1, ...Object.values(ls.diceCounts), Math.ceil(ls.totalRolls * (6 / 36)));

    const barsHtml = [];
    for (let n = 2; n <= 12; n++) {
      const cnt = ls.diceCounts[n] || 0;
      const hPct = Math.round((cnt / maxCnt) * 100);
      const exp = ls.totalRolls * (DICE_PIPS[n] / 36);
      const expPct = Math.min(100, Math.round((exp / maxCnt) * 100));
      const cls = n === 7 ? 'seven' : (n === 6 || n === 8 ? 'red-num' : '');
      barsHtml.push(`
        <div class="dice-col" title="${L(`出目${n}: 実際${cnt}回 / 理論期待${exp.toFixed(1)}回`, `Roll ${n}: ${cnt} actual / ${exp.toFixed(1)} expected`, `Tirada ${n}: ${cnt} real / ${exp.toFixed(1)} esperado`)}">
          <div class="dice-cnt">${cnt}</div>
          <div class="dice-bar-wrap">
            ${ls.totalRolls > 0 ? `<div class="dice-exp-dot" style="bottom:${expPct}%"></div>` : ''}
            <div class="dice-bar ${cls}" style="height:${hPct}%"></div>
          </div>
          <div class="dice-lbl">${n}</div>
        </div>`);
    }

    const sortedByLuck = [...g.players].sort((a, b) => (b.luck.wpaTotal ?? 0) - (a.luck.wpaTotal ?? 0));
    const fmtPct = (v) => `${v > 0 ? '+' : ''}${v ?? 0}%`;
    const playersHtml = sortedByLuck.map((p, idx) => {
      const lk = p.luck;
      const wpa = lk.wpaTotal ?? 0;
      const cls = wpa > 1.5 ? 'luck-pos' : (wpa < -1.5 ? 'luck-neg' : 'luck-zero');
      const judge = wpa >= 8
        ? L('🔥 豪運', '🔥 Lucky', '🔥 Gran Suerte')
        : (wpa <= -8 ? L('💀 不運', '💀 Unlucky', '💀 Mala Suerte') : L('⚖️ 普通', '⚖️ Neutral', '⚖️ Normal'));
      const unit = L('枚', '', '');
      return `
        <div class="luck-player-row" style="border-left:4px solid ${p.color.hex}">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong>#${idx + 1} ${escapeHtml(p.name)}${p.winProbPct !== null && p.winProbPct !== undefined ? ` <small class="muted">(${L('現在勝率', 'Win%', 'Prob.')} ${p.winProbPct}%)</small>` : ''}</strong>
            <span class="luck-tag ${cls}">${judge} (${fmtPct(wpa)})</span>
          </div>
          <div class="luck-grid">
            <span>${L('🎲 ダイス運：', '🎲 Dice Luck: ', '🎲 Dados: ')}<strong>${fmtPct(lk.wpaDice)}</strong></span>
            <span>${L('🏴‍☠️ 強奪・被奪運：', '🏴‍☠️ Robber Luck: ', '🏴‍☠️ Ladrón: ')}<strong>${fmtPct(lk.wpaSteal)}</strong></span>
            <span>${L('💥 バースト運：', '💥 7-Burst Luck: ', '💥 Descarte 7: ')}<strong>${fmtPct(lk.wpaBurst)}</strong></span>
            <span>${L('🃏 発展カード運：', '🃏 Card Draw Luck: ', '🃏 Cartas: ')}<strong>${fmtPct(lk.wpaDevDraw)}</strong></span>
            <span>${L('📦 実獲得 / 期待：', '📦 Actual / Exp: ', '📦 Real / Esp: ')}<strong>${lk.actualGainedByDice}</strong> / ${lk.expectedGainedByDice.toFixed(1)}${unit}</span>
            <span>${L('🏴‍☠️ 被奪/バースト：', '🏴‍☠️ Stolen/Lost: ', '🏴‍☠️ Rob./Desc.: ')}<strong>${lk.stolenFromCards}${unit} / ${lk.burstLostCards}${unit}</strong></span>
          </div>
        </div>`;
    }).join('');

    const tpHtml = (ls.turningPoints || []).length > 0
      ? `<div class="luck-section">
          <h4>${L('⚡ 勝率を大きく動かした「運のターニングポイント」', '⚡ Key Luck Turning Points', '⚡ Puntos Clave de Suerte')}</h4>
          ${ls.turningPoints.slice(0, 6).map((tp) => `
            <div style="font-size:0.76rem;margin-bottom:4px;color:${tp.deltaPct > 0 ? '#6ee7b7' : '#fca5a5'}">
              ${tp.deltaPct > 0 ? '📈' : '📉'} ${escapeHtml(tp.desc)}
            </div>`).join('')}
        </div>`
      : '';

    return `
      <div class="luck-section">
        <h4>${L(`🎲 サイコロ出目分布（計 ${ls.totalRolls} 回 / 黄点線＝理論期待値）`, `🎲 Dice Distribution (${ls.totalRolls} rolls · Yellow dot = Expected)`, `🎲 Distribución de Dados (${ls.totalRolls} tiradas · Punto amarillo = Esperado)`)}</h4>
        <div class="dice-chart">${barsHtml.join('')}</div>
      </div>
      <div class="luck-section">
        <h4>${L('🍀 勝利期待値差分（運WPA）ランキング', '🍀 Win Probability Added (Luck WPA) Ranking', '🍀 Ranking de Suerte (WPA)')}</h4>
        <p class="muted" style="font-size:0.74rem;margin-bottom:6px">${L('学習済み勝率予測モデル V(s) による、サイコロ・強奪・バースト・カード引きでの勝率変動の合計', 'Total win-probability shift from dice, robber, 7-bursts, and card draws via trained model V(s).', 'Cambio total de probabilidad por dados, ladrón, descartes de 7 y cartas según el modelo V(s).')}</p>
        ${playersHtml}
      </div>
      ${tpHtml}
      ${buildWinProbChartHtml(g)}`;
  }

  function openLuckModal() {
    if (!state.game) return;
    state.selectedChartIdx = null;
    const isHost = state.lobby && state.lobby.hostId === state.me.id;
    const wpOn = !!state.game.showWinProbInGame;
    openModal('luck', `
      <h3>${t('luckTitle')}</h3>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
        ${isHost ? `<button id="btn-modal-toggle-winprob" type="button" class="btn btn-sm ${wpOn ? 'btn-emerald' : 'btn-outline'}" style="flex:1" onclick="window._toggleWinProbMidGame()">${wpOn ? t('winProbOn') : t('winProbOff')}</button>` : ''}
        <button id="btn-modal-toggle-action-eval" type="button" class="btn btn-sm ${state.showActionEval ? 'btn-emerald' : 'btn-outline'}" style="flex:1" onclick="window._toggleActionEval()">
          ${state.showActionEval ? t('actionEvalShortOn') : t('actionEvalShortOff')}
        </button>
        <button id="btn-modal-toggle-ai-assist" type="button" class="btn btn-sm ${state.showAiAssist ? 'btn-emerald' : 'btn-outline'}" style="flex:1" onclick="window._toggleAiAssist()">
          ${state.showAiAssist ? t('aiAssistOn') : t('aiAssistOff')}
        </button>
        ${(state.game.reviewMoments || []).length > 0 ? `<button type="button" class="btn btn-sm btn-purple" onclick="window._openReviewModal()">${t('reviewBtn')}</button>` : ''}
      </div>
      ${buildLuckHtml(state.game)}
      <div class="modal-actions">
        <button class="btn btn-primary" onclick="window._closeModal()">${t('close')}</button>
      </div>
    `);
  }

  function openSettingsModal() {
    const g = state.game;
    const lb = state.lobby;
    if (!g || !lb) return;
    const isHost = lb.hostId === state.me?.id;
    const wpOn = !!g.showWinProbInGame;
    const luckOn = g.showLuckInGame !== false;
    const aiOn = !!g.allowAiAssist;
    const evalOn = !!g.allowActionEval;
    const lang = i18n ? i18n.getLang() : 'ja';

    openModal('settings', `
      <h3>${L('⚙️ 試合設定', '⚙️ Match Settings', '⚙️ Ajustes de la Partida')}</h3>
      <div class="luck-section" style="margin-bottom:10px">
        <h4 style="margin-bottom:8px">🌐 言語 / Language / Idioma</h4>
        <div class="lang-bar" style="justify-content:flex-start;margin:0">
          <button type="button" class="lang-btn ${lang === 'ja' ? 'active' : ''}" data-lang="ja" onclick="window._setLang('ja')">🇯🇵 日本語</button>
          <button type="button" class="lang-btn ${lang === 'en' ? 'active' : ''}" data-lang="en" onclick="window._setLang('en')">🇺🇸 English</button>
          <button type="button" class="lang-btn ${lang === 'es' ? 'active' : ''}" data-lang="es" onclick="window._setLang('es')">🇲🇽 Español</button>
        </div>
      </div>
      <div class="luck-section" style="margin-bottom:10px">
        <h4 style="margin-bottom:8px">${L('👑 ルームマスター設定（全員に即時反映）', '👑 Host Settings (applies to all players)', '👑 Ajustes del Anfitrión (aplica a todos)')}</h4>
        ${!isHost ? `<p class="muted" style="font-size:0.78rem;margin-bottom:8px">${L('※ルームマスターのみ変更できます（現在の部屋設定を表示中）', '* Only the host can change these settings.', '* Solo el anfitrión puede cambiar estos ajustes.')}</p>` : ''}
        <div style="display:flex;flex-direction:column;gap:8px">
          <button class="btn ${wpOn ? 'btn-emerald' : 'btn-outline'}" ${isHost ? '' : 'disabled'} onclick="window._toggleWinProbFromSettings()">
            ${wpOn ? t('winProbOn') : t('winProbOff')}
          </button>
          <button class="btn ${luckOn ? 'btn-emerald' : 'btn-outline'}" ${isHost ? '' : 'disabled'} onclick="window._toggleLuckFromSettings()">
            ${luckOn ? L('🍀 試合中の運カウンター表示：ON（表示中）', '🍀 Live Luck Counter: ON (Visible)', '🍀 Contador de Suerte en Vivo: ON') : L('🍀 試合中の運カウンター表示：OFF（終了後公開）', '🍀 Live Luck Counter: OFF (Post-game only)', '🍀 Contador de Suerte en Vivo: OFF')}
          </button>
          <button class="btn ${aiOn ? 'btn-emerald' : 'btn-outline'}" ${isHost ? '' : 'disabled'} onclick="window._toggleAiAssist()">
            ${aiOn ? t('aiAssistOn') : t('aiAssistOff')}
          </button>
          <button class="btn ${evalOn ? 'btn-emerald' : 'btn-outline'}" ${isHost ? '' : 'disabled'} onclick="window._toggleActionEval()">
            ${evalOn ? t('actionEvalOn') : t('actionEvalOff')}
          </button>
        </div>
      </div>
      ${isHost ? `<div style="margin-top:8px">
        <button class="btn btn-outline btn-sm" style="width:100%" onclick="window._returnToLobby()">${L('🗺️ ロビーへ戻ってマップを作り直す', '🗺️ Return to Lobby & Remake Map', '🗺️ Volver al Lobby y Rehacer Mapa')}</button>
      </div>` : ''}
      <div class="modal-actions">
        <button class="btn btn-primary" onclick="window._closeModal()">${t('close')}</button>
      </div>
    `);
  }

  window._openSettingsModal = openSettingsModal;

  window._toggleWinProbFromSettings = () => {
    socket.emit('toggle_win_prob', {}, (res) => {
      if (!res?.ok) showToast(res?.error || '変更できません');
      else {
        showToast(res.showWinProbInGame ? '📊 試合中の勝率表示をONにしました' : '📊 試合中の勝率表示をOFFにしました', res.showWinProbInGame);
        setTimeout(() => { if (state.modalType === 'settings') openSettingsModal(); }, 120);
      }
    });
  };

  window._toggleLuckFromSettings = () => {
    socket.emit('toggle_luck_display', {}, (res) => {
      if (!res?.ok) showToast(res?.error || '変更できません');
      else {
        showToast(res.showLuckInGame ? '🍀 試合中の運カウンター表示をONにしました' : '🍀 試合中の運カウンター表示をOFFにしました', res.showLuckInGame);
        setTimeout(() => { if (state.modalType === 'settings') openSettingsModal(); }, 120);
      }
    });
  };

  window._toggleWinProbMidGame = () => {
    socket.emit('toggle_win_prob', {}, (res) => {
      if (!res?.ok) showToast(res?.error || '変更できません');
      else {
        showToast(res.showWinProbInGame ? t('winProbOn') : t('winProbOff'), res.showWinProbInGame);
        if (state.modalType === 'luck') openLuckModal();
      }
    });
  };

  window._sendQuickChat = (text) => {
    if (!text) return;
    socket.emit('chat_message', { text });
  };

  function openLogModal() {
    if (!state.game) return;
    const quickReacts = [
      '👍',
      '👎',
      '👏',
      '😱',
      '😂',
      '🙏',
      '🔥',
      '🐮',
      '🐒',
      '🌱',
    ];
    const quickHtml = `
      <div style="display:flex;gap:6px;flex-wrap:wrap;padding:8px 0 6px;border-top:1px solid var(--border)">
        ${quickReacts.map((txt) => `<button type="button" class="btn btn-sm btn-outline" style="padding:4px 10px;font-size:1.05rem" onclick="window._sendQuickChat('${txt}')">${txt}</button>`).join('')}
      </div>`;
    openModal('log', `
      <h3>${t('logTitle')}</h3>
      <div id="modal-game-log" class="modal-log-list"></div>
      ${quickHtml}
      <form class="chat-form" style="padding:4px 0 0" onsubmit="window._submitChat(event)">
        <input id="modal-chat-input" type="text" maxlength="100" placeholder="${t('chatPh')}" autocomplete="off" />
        <button type="submit" class="btn btn-sm btn-primary">${t('send')}</button>
      </form>
      <div class="modal-actions" style="margin-top:10px">
        <button class="btn btn-outline" onclick="window._closeModal()">${t('close')}</button>
      </div>
    `);
    renderLogs();
  }

  let helpTab = 'main';
  function openRulesModal(tab) {
    const isCk = isCkGame(state.game) || state.lobby?.gameMode === 'ck' || state.lobby?.gameMode === 'ck_seafarers';
    const isSf = isSfGame(state.game) || state.lobby?.gameMode === 'seafarers' || state.lobby?.gameMode === 'ck_seafarers';
    const lang = i18n ? i18n.getLang() : 'ja';
    const TL = {
      ja: { mainStd: '🏝️ ルール・コスト', mainCk: '⚔️ 騎士カタン', sf: '⛵ 航海者ルール', cardsStd: '🃏 発展カード(25)', cardsCk: '📜 進歩カード(17種)', tips: '⚙️ 操作・AI' },
      en: { mainStd: '🏝️ Rules & Costs', mainCk: '⚔️ Cities & Knights', sf: '⛵ Seafarers', cardsStd: '🃏 Dev Cards (25)', cardsCk: '📜 Progress Cards', tips: '⚙️ Controls & AI' },
      es: { mainStd: '🏝️ Reglas y Costos', mainCk: '⚔️ Ciudades y Caballeros', sf: '⛵ Navegantes', cardsStd: '🃏 Desarrollo (25)', cardsCk: '📜 Cartas Progreso', tips: '⚙️ Controles e IA' },
    }[lang] || { mainStd: '🏝️ ルール・コスト', mainCk: '⚔️ 騎士カタン', sf: '⛵ 航海者ルール', cardsStd: '🃏 発展カード(25)', cardsCk: '📜 進歩カード(17種)', tips: '⚙️ 操作・AI' };

    const validTabs = [
      { id: 'main', label: isCk ? TL.mainCk : TL.mainStd },
      ...(isSf ? [{ id: 'seafarers', label: TL.sf }] : []),
      { id: 'cards', label: isCk ? TL.cardsCk : TL.cardsStd },
      ...(!isSf ? [{ id: 'seafarers', label: TL.sf }] : []),
      { id: 'tips', label: TL.tips },
    ];
    if (tab && validTabs.some((tb) => tb.id === tab)) helpTab = tab;
    else if (!validTabs.some((tb) => tb.id === helpTab)) helpTab = 'main';

    const tabBar = `<div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:10px">
      ${validTabs.map((tb) => `<button type="button" class="btn btn-sm ${helpTab === tb.id ? 'btn-primary' : 'btn-outline'}" onclick="window._openRulesTab('${tb.id}')">${tb.label}</button>`).join('')}
    </div>`;

    let bodyHtml = '';
    if (helpTab === 'seafarers') {
      if (lang === 'en') {
        bodyHtml = `
          <div class="luck-section" style="font-size:0.82rem;line-height:1.65;margin-bottom:8px">
            <h4 style="margin-bottom:4px">⛵ Seafarers Core Rules & Victory Points</h4>
            <div>・<strong>Victory Goal</strong>: <strong>13 VP</strong> in Seafarers / <strong>15 VP</strong> in Cities & Knights + Seafarers.</div>
            <div>・<strong>⛵ Build Ship (max 15)</strong>: <strong>🌲 1 Wood + 🐑 1 Sheep</strong>. Placed on sea or coastal edges connected to your coastal settlement/city or another ship.</div>
            <div>・<strong>Road ↔ Ship Connection</strong>: Roads and ships cannot connect directly—you need a <strong>coastal settlement/city</strong> between them. Both count together toward <strong>Longest Trade Route (+2 VP)</strong>.</div>
            <div>・<strong>🧭 Move Ship (1 per turn)</strong>: Once per turn, you may move 1 open-end ship built on a <strong>previous turn</strong> (not adjacent to the Pirate) to another valid sea edge.</div>
          </div>
          <div class="luck-section" style="font-size:0.82rem;line-height:1.65;margin-bottom:8px">
            <h4 style="margin-bottom:4px">☠️ The Pirate, 🪙 Gold Field & 🏝️ New Island Bonus</h4>
            <div>・<strong>☠️ Pirate</strong>: On a <strong>7</strong> (or Knight / Bishop), you may move either the Robber (land) or the <strong>Pirate (sea hex)</strong>. Moving the Pirate steals 1 random card from a player with an adjacent ship, and blocks building/moving ships along that sea hex.</div>
            <div>・<strong>🪙 Gold Field</strong>: When its number is rolled, adjacent settlements gain <strong>1 resource of your choice</strong> (cities gain 2!).</div>
            <div>・<strong>🏝️ New Island Bonus (+2 VP)</strong>: The first time you build a settlement on an island other than your starting island, you immediately gain <strong>+2 VP</strong> (once per island per player).</div>
          </div>
          <div class="luck-section" style="font-size:0.82rem;line-height:1.65">
            <h4 style="margin-bottom:4px">🗺️ 8 Official Seafarers Scenario Maps</h4>
            <div>・<strong>🏝️ New Shores</strong>: Main island + 3 distant gold islands (+2 VP per new island).</div>
            <div>・<strong>⛵ Four Islands</strong>: 4 separate islands around a central sea (+2 VP per new island).</div>
            <div>・<strong>🏜️ Through the Desert</strong>: Desert belt splits the landmass; cross it or sail to the gold island (+2 VP).</div>
            <div>・<strong>🌫️ Fog Islands</strong>: Central sea hidden under fog; reaching a fog hex reveals a random tile + instant resource!</div>
            <div>・<strong>🗿 Forgotten Tribe</strong>: Long central island + 4 outer tribal islands with gold (+2 VP each).</div>
            <div>・<strong>🧵 Cloth for Catan</strong>: Twin east/west main islands + 2 rich central trade islands (+2 VP).</div>
            <div>・<strong>☠️ Pirate Islands</strong>: Western mainland + 3 eastern pirate stronghold islands (3 gold fields!).</div>
            <div>・<strong>🌍 New World</strong>: Fully randomized archipelago with fog hexes every game!</div>
          </div>`;
      } else if (lang === 'es') {
        bodyHtml = `
          <div class="luck-section" style="font-size:0.82rem;line-height:1.65;margin-bottom:8px">
            <h4 style="margin-bottom:4px">⛵ Reglas de Navegantes y Puntos de Victoria</h4>
            <div>・<strong>Meta de victoria</strong>: <strong>13 PV</strong> en Navegantes / <strong>15 PV</strong> en Caballeros × Navegantes.</div>
            <div>・<strong>⛵ Construir Barco (máx. 15)</strong>: <strong>🌲 1 Madera + 🐑 1 Oveja</strong>. Se coloca en aristas de mar o costa conectadas a tu poblado/ciudad costera u otro barco.</div>
            <div>・<strong>Camino ↔ Barco</strong>: No se conectan directamente; necesitas un <strong>poblado o ciudad en la costa</strong> entre ambos. Juntos cuentan para la <strong>Ruta Comercial más Larga (+2 PV)</strong>.</div>
            <div>・<strong>🧭 Mover Barco (1 por turno)</strong>: Una vez por turno puedes mover 1 barco en extremo libre construido en un <strong>turno anterior</strong> (sin adyacencia al Pirata) a otra arista marítima válida.</div>
          </div>
          <div class="luck-section" style="font-size:0.82rem;line-height:1.65;margin-bottom:8px">
            <h4 style="margin-bottom:4px">☠️ El Pirata, 🪙 Río de Oro e 🏝️ Islas Nuevas</h4>
            <div>・<strong>☠️ Pirata</strong>: Al salir <strong>7</strong> (o jugar Caballero / Obispo), puedes mover al Ladrón (tierra) o al <strong>Pirata (hexágono de mar)</strong>. Robas 1 carta al azar a un jugador con barco adyacente y bloqueas construir/mover barcos en ese mar.</div>
            <div>・<strong>🪙 Río de Oro</strong>: Cuando sale su número, cada poblado adyacente elige <strong>1 recurso cualquiera</strong> (ciudad: 2).</div>
            <div>・<strong>🏝️ Bono de Isla Nueva (+2 PV)</strong>: La primera vez que fundas un poblado en una isla distinta a tu isla inicial ganas <strong>+2 PV</strong> por cada isla nueva.</div>
          </div>
          <div class="luck-section" style="font-size:0.82rem;line-height:1.65">
            <h4 style="margin-bottom:4px">🗺️ 8 Mapas Oficiales de Navegantes</h4>
            <div>・<strong>🏝️ Nuevas Costas</strong>: Isla principal + 3 islas con oro (+2 PV por isla nueva).</div>
            <div>・<strong>⛵ Cuatro Islas</strong>: 4 islas separadas por mar (+2 PV por isla nueva).</div>
            <div>・<strong>🏜️ Por el Desierto</strong>: Una franja de desierto divide la isla principal (+2 PV al cruzar o navegar).</div>
            <div>・<strong>🌫️ Islas de Niebla</strong>: El mar central está cubierto de niebla; al llegar revelas un hexágono al azar + 1 recurso.</div>
            <div>・<strong>🗿 Tribu Olvidada</strong>: Isla central alargada + 4 islas tribales exteriores con oro (+2 PV c/u).</div>
            <div>・<strong>🧵 Telas para Catan</strong>: 2 grandes islas (este/oeste) + 2 islas comerciales centrales con oro (+2 PV).</div>
            <div>・<strong>☠️ Islas Pirata</strong>: Continente oeste + 3 islas pirata al este (¡3 ríos de oro!).</div>
            <div>・<strong>🌍 Nuevo Mundo</strong>: Archipiélago 100% aleatorio con niebla en cada partida.</div>
          </div>`;
      } else {
        bodyHtml = `
          <div class="luck-section" style="font-size:0.82rem;line-height:1.65;margin-bottom:8px">
            <h4 style="margin-bottom:4px">⛵ 航海者版（Seafarers）基本ルール・コスト</h4>
            <div>・<strong>勝利条件</strong>：航海者版は <strong>13点先取</strong> ／ 騎士×航海者モードは <strong>15点先取</strong>。</div>
            <div>・<strong>⛵ 船の建造（上限15隻）</strong>：<strong>🌲木1 ＋ 🐑羊1</strong>。沿岸の開拓地・都市または自分の船に隣接する海・海岸辺に配置できます（街道建設カードでも無料建造可）。</div>
            <div>・<strong>街道と船の接続</strong>：街道と船は直接つなげられず、間に<strong>沿岸の開拓地・都市</strong>が必要です。つながった街道＋船の連続本数が<strong>最長交易路（+2VP）</strong>になります。</div>
            <div>・<strong>🧭 船の移動（1ターン1隻）</strong>：前のターン以前に建造した「開いた先端」の船（海賊に隣接していないもの）を1隻だけ別の海辺へ移動できます。</div>
          </div>
          <div class="luck-section" style="font-size:0.82rem;line-height:1.65;margin-bottom:8px">
            <h4 style="margin-bottom:4px">☠️ 海賊・🪙 黄金の川・🏝️ 新島ボーナス</h4>
            <div>・<strong>☠️ 海賊（Pirate）</strong>：7が出た時（または騎士・司教使用時）、陸の盗賊だけでなく<strong>海ヘクスへ海賊を移動</strong>できます。隣接する船の持ち主1人からランダムに1枚奪い、海賊のいる海辺では船の建造・移動がブロックされます。</div>
            <div>・<strong>🪙 黄金の川（金鉱）</strong>：出目が当たると、隣接する開拓地なら<strong>好きな資源を1枚</strong>（都市なら2枚）銀行から選んで獲得できます！</div>
            <div>・<strong>🏝️ 新島開拓ボーナス（+2VP）</strong>：初期配置した島以外の新しい島に初めて開拓地を建てると、その島ごとに<strong>即時 +2VP</strong> を獲得します！</div>
          </div>
          <div class="luck-section" style="font-size:0.82rem;line-height:1.65">
            <h4 style="margin-bottom:4px">🗺️ 8つの公式シナリオマップ（ロビーで選択可能）</h4>
            <div>・<strong>🏝️ 新天地へ</strong>：本島＋海を隔てた3つの小島（黄金の川×2）。海を渡って新島を開拓しよう！</div>
            <div>・<strong>⛵ 四つの島</strong>：四隅に独立した4つの島。他の島へ渡って開拓するたびに+2VP！</div>
            <div>・<strong>🏜️ 砂漠を越えて</strong>：本島を分断する砂漠帯の向こう側や黄金小島を開拓すると+2VP！</div>
            <div>・<strong>🌫️ 霧の島</strong>：中央の未開エリアが霧に包まれています。船や街道で到達すると霧が晴れてランダム地形が公開され、陸地なら探検ボーナスで資源1枚を即獲得！</div>
            <div>・<strong>🗿 忘却の部族</strong>：細長い中央本島＋外周の4つの部族小島（黄金の川×2・各+2VP）。</div>
            <div>・<strong>🧵 カタンの布</strong>：東西2つの大きな本島＋中央海峡の交易小島2つ（黄金の川×2・各+2VP）。</div>
            <div>・<strong>☠️ 海賊の島</strong>：西の本島＋東の海賊諸島3つ（黄金の川×3・鉄豊富！）。</div>
            <div>・<strong>🌍 新世界（ランダム）</strong>：毎回島の形そのものがランダムに生成される霧あり諸島マップ！</div>
          </div>`;
      }
    } else if (helpTab === 'main' && !isCk) {
      if (lang === 'en') {
        bodyHtml = `
          <div class="luck-section" style="font-size:0.82rem;line-height:1.65;margin-bottom:8px">
            <h4 style="margin-bottom:4px">🏆 Victory & Turn Flow</h4>
            <div>・<strong>Victory</strong>: <strong>${isSf ? '13 VP (Seafarers)' : '10 VP'}</strong> on your turn (hidden VP cards count automatically).</div>
            <div>・<strong>Turn</strong>: ① Roll Dice (Dev cards can be played before rolling) → ② Production (7 = discard & Robber/Pirate) → ③ Build / Trade → ④ End Turn.</div>
          </div>
          <div class="luck-section" style="font-size:0.82rem;line-height:1.65;margin-bottom:8px">
            <h4 style="margin-bottom:4px">🔨 Building Costs</h4>
            <div>🛤️ <strong>Road</strong> (15): 🌲1 + 🧱1 (5+ = Longest Road +2VP)</div>
            ${isSf ? '<div>⛵ <strong>Ship</strong> (15): 🌲1 + 🐑1 (1 ship move/turn)</div>' : ''}
            <div>🏠 <strong>Settlement</strong> (5): 🌲1 + 🧱1 + 🐑1 + 🌾1 (+1VP)</div>
            <div>🏰 <strong>City</strong> (4): 🌾2 + ⛰️3 (+2VP, 2× production)</div>
            <div>🃏 <strong>Dev Card</strong> (25): 🐑1 + 🌾1 + ⛰️1</div>
          </div>
          <div class="luck-section" style="font-size:0.82rem;line-height:1.65">
            <h4 style="margin-bottom:4px">🏴‍☠️ Robber, Ports & Undo</h4>
            <div>・<strong>On 7</strong>: Players with <strong>8+ cards</strong> discard half (rounded down). Active player moves the Robber${isSf ? ' or Pirate' : ''} and steals 1 random card.</div>
            <div>・<strong>Ports</strong>: Coastal ports grant <strong>3:1</strong> or specific <strong>2:1</strong> bank trades immediately.</div>
            <div>・<strong>↩️ Undo</strong>: Reversible before any random event (dice, card draw, steal, trade).</div>
          </div>`;
      } else if (lang === 'es') {
        bodyHtml = `
          <div class="luck-section" style="font-size:0.82rem;line-height:1.65;margin-bottom:8px">
            <h4 style="margin-bottom:4px">🏆 Victoria y Flujo del Turno</h4>
            <div>・<strong>Victoria</strong>: <strong>${isSf ? '13 PV (Navegantes)' : '10 PV'}</strong> en tu turno.</div>
            <div>・<strong>Turno</strong>: ① Tirar dados → ② Producción (7 = descarte y Ladrón/Pirata) → ③ Construir / Comerciar → ④ Terminar turno.</div>
          </div>
          <div class="luck-section" style="font-size:0.82rem;line-height:1.65;margin-bottom:8px">
            <h4 style="margin-bottom:4px">🔨 Costos de Construcción</h4>
            <div>🛤️ <strong>Camino</strong> (15): 🌲1 + 🧱1 (5+ = Ruta más Larga +2PV)</div>
            ${isSf ? '<div>⛵ <strong>Barco</strong> (15): 🌲1 + 🐑1 (1 movimiento/turno)</div>' : ''}
            <div>🏠 <strong>Poblado</strong> (5): 🌲1 + 🧱1 + 🐑1 + 🌾1 (+1PV)</div>
            <div>🏰 <strong>Ciudad</strong> (4): 🌾2 + ⛰️3 (+2PV, doble producción)</div>
            <div>🃏 <strong>Carta de Desarrollo</strong> (25): 🐑1 + 🌾1 + ⛰️1</div>
          </div>
          <div class="luck-section" style="font-size:0.82rem;line-height:1.65">
            <h4 style="margin-bottom:4px">🏴‍☠️ Ladrón, Puertos y Deshacer</h4>
            <div>・<strong>Al salir 7</strong>: Quien tenga <strong>8+ cartas</strong> descarta la mitad. El jugador activo mueve al Ladrón${isSf ? ' o al Pirata' : ''} y roba 1 carta al azar.</div>
            <div>・<strong>Puertos</strong>: Ofrecen intercambio <strong>3:1</strong> o <strong>2:1</strong> con la banca desde el mismo turno.</div>
            <div>・<strong>↩️ Deshacer</strong>: Disponible antes de eventos aleatorios o intercambios.</div>
          </div>`;
      } else {
        bodyHtml = `
        <div class="luck-section" style="font-size:0.82rem;line-height:1.65;margin-bottom:8px">
          <h4 style="margin-bottom:4px">🏆 勝利条件とターンの流れ（${isSf ? '航海者版' : '通常カタン'}）</h4>
          <div>・<strong>勝利条件：${isSf ? '13点先取' : '10点先取'}</strong>（自分のターンに到達で即勝利。秘密の勝利点カードも自動加算）</div>
          <div>・ターンの流れ：①サイコロを振る（振る前に発展カード使用可） → ②資源生産（7ならバースト＆盗賊${isSf ? '・海賊' : ''}） → ③建設・貿易・交渉 → ④ターン終了</div>
          <div>・<strong>相手ターン中の交渉</strong>：相手のメインフェーズ中でも「🤝 交渉」から手番プレイヤーへ交換を提案できます。</div>
        </div>
        <div class="luck-section" style="font-size:0.82rem;line-height:1.65;margin-bottom:8px">
          <h4 style="margin-bottom:4px">🔨 建設コスト ＆ 細かい配置ルール</h4>
          <div>🛤️ <strong>街道</strong>（上限15本）：🌲木1 ＋ 🧱煉1（5本以上で最長交易路 +2VP／上回られると移動）</div>
          ${isSf ? '<div>⛵ <strong>船</strong>（上限15隻）：🌲木1 ＋ 🐑羊1（海・海岸辺に配置、1ターン1隻移動可）</div>' : ''}
          <div>🏠 <strong>開拓地</strong>（上限5個）：🌲木1 ＋ 🧱煉1 ＋ 🐑羊1 ＋ 🌾麦1（+1VP）</div>
          <div>🏰 <strong>都市</strong>（上限4個）：🌾麦2 ＋ ⛰️鉄3（開拓地を昇格 +2VP・生産2倍）</div>
          <div>🃏 <strong>発展カード</strong>（山札25枚）：🐑羊1 ＋ 🌾麦1 ＋ ⛰️鉄1</div>
          <div style="margin-top:4px;color:#fde68a">・<strong>距離ルール</strong>：他の開拓地・都市の隣（1辺隣）には建てられません（最低2辺離す）。</div>
          <div>・<strong>街道の分断</strong>：相手の開拓地・都市がある頂点を通過して街道を伸ばすことはできず、最長交易路もそこで分断されます。</div>
        </div>
        <div class="luck-section" style="font-size:0.82rem;line-height:1.65">
          <h4 style="margin-bottom:4px">🏴‍☠️ 7バースト・銀行枯渇・港・取り消し</h4>
          <div>・<strong>7が出た時</strong>：手札が<strong>8枚以上</strong>の全員が半分（切り捨て）を破棄。その後、手番プレイヤーが盗賊${isSf ? 'または海賊' : ''}を別のマスへ移動し、隣接する他プレイヤー1人からランダムに1枚奪います。</div>
          <div>・<strong>港貿易</strong>：沿岸の港に開拓地・都市を建てると <strong>3:1</strong> や特定資源 <strong>2:1</strong> で銀行と交換可能（建てたターンから即有効）。</div>
          <div>・<strong>銀行の資源枯渇</strong>：配布時に銀行の残りが複数人の合計必要数に足りない場合、その資源は誰ももらえません（対象が1人だけなら残り全て獲得）。</div>
          <div>・<strong>↩️ 取り消し（Undo）</strong>：運要素が起きる前の建設・銀行貿易などは取り消せます。</div>
        </div>`;
      }
    } else if (helpTab === 'cards' && !isCk) {
      if (lang === 'en') {
        bodyHtml = `
          <div class="luck-section" style="font-size:0.82rem;line-height:1.65;margin-bottom:8px">
            <h4 style="margin-bottom:4px">⚠️ Development Card Rules (Important)</h4>
            <div>• <strong>Cannot be played on the same turn bought</strong> (usable from your next turn). *Victory Point cards count automatically the moment drawn.</div>
            <div>• You may play <strong>at most 1 card per turn</strong>.</div>
            <div>• <strong>Can be played before rolling dice</strong> (e.g., play Knight to move the robber before rolling).</div>
            <div>• The deck has 25 cards total; once empty, no more can be bought.</div>
          </div>
          <div class="luck-section" style="font-size:0.82rem;line-height:1.65">
            <h4 style="margin-bottom:4px">🃏 All 25 Development Cards &amp; Effects</h4>
            <div>⚔️ <strong>Knight (14)</strong>: Move the robber and steal 1 random card from an adjacent opponent. Play 3+ knights to claim <strong>Largest Army (+2 VP)</strong>.</div>
            <div>🏆 <strong>Victory Point (5)</strong>: Secretly worth <strong>+1 VP</strong>. Automatically revealed when you reach winning VP.</div>
            <div>🛤️ <strong>Road Building (2)</strong>: Build 2 roads (or ships in Seafarers) for free.</div>
            <div>🌾 <strong>Year of Plenty (2)</strong>: Take any 2 resources of your choice from the bank.</div>
            <div>👑 <strong>Monopoly (2)</strong>: Name 1 resource; every other player must give you <strong>all</strong> of their cards of that type.</div>
          </div>`;
      } else if (lang === 'es') {
        bodyHtml = `
          <div class="luck-section" style="font-size:0.82rem;line-height:1.65;margin-bottom:8px">
            <h4 style="margin-bottom:4px">⚠️ Reglas de Cartas de Desarrollo (Importante)</h4>
            <div>• <strong>No se pueden jugar en el mismo turno en que se compran</strong> (desde tu siguiente turno). *Las cartas de Punto de Victoria cuentan al instante.</div>
            <div>• Solo puedes jugar <strong>1 carta por turno</strong>.</div>
            <div>• <strong>Se pueden jugar antes de tirar los dados</strong> (ej. jugar Caballero para mover al ladrón antes de tirar).</div>
            <div>• El mazo tiene 25 cartas en total.</div>
          </div>
          <div class="luck-section" style="font-size:0.82rem;line-height:1.65">
            <h4 style="margin-bottom:4px">🃏 Las 25 Cartas de Desarrollo y Efectos</h4>
            <div>⚔️ <strong>Caballero (14)</strong>: Mueve al ladrón y roba 1 carta al azar a un rival adyacente. Juega 3+ para ganar <strong>Gran Ejército (+2 PV)</strong>.</div>
            <div>🏆 <strong>Punto de Victoria (5)</strong>: Vale <strong>+1 PV</strong> en secreto hasta alcanzar los puntos para ganar.</div>
            <div>🛤️ <strong>Construcción de Carreteras (2)</strong>: Construye 2 carreteras (o barcos en Navegantes) gratis.</div>
            <div>🌾 <strong>Año de la Abundancia (2)</strong>: Toma 2 recursos a elección del banco.</div>
            <div>👑 <strong>Monopolio (2)</strong>: Nombra 1 recurso; todos los demás jugadores te entregan <strong>todas</strong> sus cartas de ese recurso.</div>
          </div>`;
      } else {
        bodyHtml = `
        <div class="luck-section" style="font-size:0.82rem;line-height:1.65;margin-bottom:8px">
          <h4 style="margin-bottom:4px">⚠️ 発展カードの使用ルール（重要）</h4>
          <div>・<strong>購入した同じターンには使えません</strong>（次の自分のターンから使用可能）。※勝利点カードのみ引いた瞬間に自動カウントされます。</div>
          <div>・<strong>1ターンに使用できるのは1枚まで</strong>です。</div>
          <div>・<strong>サイコロを振る前（ロール前）にも使用可能</strong>です（先に騎士で盗賊をどかしてから振る等）。</div>
          <div>・山札は全25枚で、引き切ると購入できなくなります。</div>
        </div>
        <div class="luck-section" style="font-size:0.82rem;line-height:1.65">
          <h4 style="margin-bottom:4px">🃏 発展カード 全25枚の内訳と効果</h4>
          <div>⚔️ <strong>騎士（14枚）</strong>：盗賊を別のマスに移動し、隣接する他プレイヤー1人からランダムに1枚奪う。3枚以上使用で<strong>最大騎士力（+2VP）</strong>を獲得（他プレイヤーに枚数で上回られると移動）。</div>
          <div>🏆 <strong>勝利点（5枚）</strong>：持っているだけで<strong>+1VP</strong>。他プレイヤーには伏せられ、10点到達時に公開されて即勝利。</div>
          <div>🛤️ <strong>街道建設（2枚）</strong>：資源を使わず無料で街道を2本建設できる（残りコマが1本なら1本のみ）。</div>
          <div>🌾 <strong>発見（2枚）</strong>：銀行から好きな資源を合計2枚（同じ種類2枚も可）獲得できる。</div>
          <div>👑 <strong>独占（2枚）</strong>：資源を1種類指定し、他の全プレイヤーの手札からその資源を<strong>すべて</strong>奪い取る。</div>
        </div>`;
      }
    } else if (helpTab === 'main' && isCk) {
      if (lang === 'en') {
        bodyHtml = `
          <div class="luck-section" style="font-size:0.82rem;line-height:1.65;margin-bottom:8px">
            <h4 style="margin-bottom:4px">⚔️ Cities & Knights Core Rules</h4>
            <div>・<strong>Victory</strong>: <strong>${isSf ? '15 VP (C&K + Seafarers)' : '13 VP'}</strong>. Your 2nd initial settlement starts as a <strong>City (2 VP)</strong>.</div>
            <div>・<strong>3 Commodities</strong>: Cities produce 🌲→Wood+<strong>📜Paper</strong>, 🐑→Sheep+<strong>🧣Cloth</strong>, ⛰️→Ore+<strong>🪙Coin</strong>. Commodities count in hand limit, 7-burst, stealing, and trades.</div>
            ${isSf ? '<div>・<strong>⛵ Seafarers Combined</strong>: Build Ships (🌲1+🐑1), move 1 ship/turn, move Pirate on sea hexes, Gold Fields, and +2 VP per new island!</div>' : ''}
          </div>
          <div class="luck-section" style="font-size:0.82rem;line-height:1.65;margin-bottom:8px">
            <h4 style="margin-bottom:4px">⛵ Event Die, Barbarians & Knights</h4>
            <div>・<strong>Barbarians</strong>: Advance on ⛵; attack on step 7. Robber/Pirate cannot move on a 7 until after the 1st Barbarian attack.</div>
            <div>・<strong>Knights</strong>: Hire (🐑1+⛰️1), Activate (🌾1), Promote (🐑1+⛰️1, Lv3 needs Politics Lv3), Move, or Chase Robber.</div>
            <div>・<strong>🧱 City Wall</strong>: 🧱2 on a city (max 3), +2 hand limit each (7→9→11→13).</div>
          </div>
          <div class="luck-section" style="font-size:0.82rem;line-height:1.65">
            <h4 style="margin-bottom:4px">🏛️ City Improvements (Lv1–5) & Metropolis</h4>
            <div>・Pay 1→2→3→4→5 commodities (requires at least 1 city). Lv3 perks: Trade 2:1 commodities / Science Aqueduct / Politics Lv3 Knights. First to Lv4 wins <strong>Metropolis (+2 VP, immune to Barbarians)</strong>.</div>
          </div>`;
      } else if (lang === 'es') {
        bodyHtml = `
          <div class="luck-section" style="font-size:0.82rem;line-height:1.65;margin-bottom:8px">
            <h4 style="margin-bottom:4px">⚔️ Reglas de Ciudades y Caballeros</h4>
            <div>・<strong>Victoria</strong>: <strong>${isSf ? '15 PV (Caballeros × Navegantes)' : '13 PV'}</strong>. Tu 2.º poblado inicial comienza como <strong>Ciudad (2 PV)</strong>.</div>
            <div>・<strong>3 Mercancías</strong>: Ciudades producen 🌲→Madera+<strong>📜Papel</strong>, 🐑→Oveja+<strong>🧣Tela</strong>, ⛰️→Mineral+<strong>🪙Moneda</strong>. Cuentan en el límite de mano, robos e intercambios.</div>
            ${isSf ? '<div>・<strong>⛵ Con Navegantes</strong>: Construye Barcos (🌲1+🐑1), mueve 1 barco/turno, mueve al Pirata en el mar, Río de Oro y +2 PV por isla nueva.</div>' : ''}
          </div>
          <div class="luck-section" style="font-size:0.82rem;line-height:1.65;margin-bottom:8px">
            <h4 style="margin-bottom:4px">⛵ Dado de Eventos, Bárbaros y Caballeros</h4>
            <div>・<strong>Bárbaros</strong>: Avanzan con ⛵ y atacan en el paso 7. Antes del 1.er ataque, el 7 no mueve al Ladrón ni al Pirata.</div>
            <div>・<strong>Caballeros</strong>: Reclutar (🐑1+⛰️1), Activar (🌾1), Ascender (🐑1+⛰️1; Nv3 requiere Política Nv3), Mover o Espantar al Ladrón.</div>
            <div>・<strong>🧱 Muralla</strong>: 🧱2 en una ciudad (máx. 3), +2 límite de mano cada una (7→9→11→13).</div>
          </div>
          <div class="luck-section" style="font-size:0.82rem;line-height:1.65">
            <h4 style="margin-bottom:4px">🏛️ Mejoras de Ciudad (Nv1–5) y Metrópoli</h4>
            <div>・Paga 1→2→3→4→5 mercancías (requiere al menos 1 ciudad). Nv3: Comercio 2:1 / Acueducto / Caballeros Nv3. Quien llega primero a Nv4 gana la <strong>Metrópoli (+2 PV, inmune a Bárbaros)</strong>.</div>
          </div>`;
      } else {
        bodyHtml = `
        <div class="luck-section" style="font-size:0.82rem;line-height:1.65;margin-bottom:8px">
          <h4 style="margin-bottom:4px">⚔️ 騎士カタン（都市と騎士）基本ルール</h4>
          <div>・<strong>勝利条件：${isSf ? '15点先取（騎士×航海者）' : '13点先取'}</strong>。初期配置の<strong>2つ目が最初から都市（2点）</strong>になります（初期資源は隣接ヘクスから各1枚）。</div>
          <div>・<strong>3種の交易品</strong>：都市が生産する際、🌲森→木1＋<strong>📜紙1</strong>、🐑羊→羊1＋<strong>🧣布1</strong>、⛰️山→鉄1＋<strong>🪙貨幣1</strong> を獲得！</div>
          <div>・交易品も<strong>手札合計・7バースト・盗賊強奪・銀行貿易・プレイヤー交渉</strong>すべてに含まれます。</div>
          <div>・通常カタンの発展カード（25枚）や最大騎士力はありません。</div>
        </div>
        <div class="luck-section" style="font-size:0.82rem;line-height:1.65;margin-bottom:8px">
          <h4 style="margin-bottom:4px">⛵ イベントダイス ＆ 蛮族襲来</h4>
          <div>・第3ダイスが <strong>⛵蛮族</strong> なら蛮族船が1歩前進（<strong>7歩目で襲来</strong>）。※<strong>初回の蛮族襲来までは7が出ても盗賊は移動しません</strong>（バースト破棄のみ）。</div>
          <div>・襲来時に <strong>全活性騎士戦力 ≧ 全都市数</strong> なら撃退成功（単独最多に<strong>🛡️カタンの守護者 +1VP</strong>、同率最多は進歩カード1枚）。未満ならメトロポリス以外の都市を持つ最小戦力者全員の都市が1つ開拓地に格下げ（城壁も破壊）！襲来後、全騎士は非活性に戻ります。</div>
          <div>・第3ダイスが <strong>🟡商業 / 🟢科学 / 🔵政治</strong> なら、対応分野がLv1以上で <strong>赤ダイス ≦ 開発Lv＋1</strong>（Lv1:1-2, Lv2:1-3, …, Lv5:1-6）の全員が進歩カードを獲得（手札上限4枚）。</div>
        </div>
        <div class="luck-section" style="font-size:0.82rem;line-height:1.65;margin-bottom:8px">
          <h4 style="margin-bottom:4px">🛡️ 騎士アクション ＆ 🧱 城壁</h4>
          <div>・<strong>雇用(Lv1)</strong>：🐑羊1＋⛰️鉄1 ／ <strong>活性化</strong>：🌾麦1 ／ <strong>昇格(Lv+1)</strong>：🐑羊1＋⛰️鉄1（同じターンに連続昇格不可・<strong>Lv3強騎士は🔵政治Lv3必須</strong>）。</div>
          <div>・<strong>移動</strong>：活性騎士を非活性にして自分の街道沿いに移動（相手のより弱い騎士を追い出し可能）。</div>
          <div>・<strong>盗賊追放</strong>：盗賊に隣接する活性騎士を非活性にして盗賊を移動（配置したターンは不可・初回襲来後のみ）。</div>
          <div>・<strong>街道分断</strong>：相手の騎士がいる頂点を超えて街道を伸ばすことはできず、最長交易路も分断されます。</div>
          <div>・<strong>🧱 城壁</strong>：🧱煉2で都市に建設（最大3つ）。1つにつき<strong>手札バースト上限 +2枚</strong>（7→9→11→13）。</div>
        </div>
        <div class="luck-section" style="font-size:0.82rem;line-height:1.65">
          <h4 style="margin-bottom:4px">🏛️ 都市開発（Lv1〜5）＆ メトロポリス</h4>
          <div>・対応する交易品を 1→2→3→4→5枚 払って開発（盤面に自分の都市が1つ以上必要）。</div>
          <div>・<strong>Lv3特殊能力</strong>：🟡商業＝交易品2:1交換 ／ 🟢科学＝<strong>水道橋</strong>（7以外の出目で生産0なら好きな資源1枚獲得）／ 🔵政治＝強騎士(Lv3)解放</div>
          <div>・<strong>メトロポリス（+2VP）</strong>：各分野で最初にLv4到達で獲得（Lv5で奪取可能）。都市の上に同色の塔が立ち、蛮族に破壊されません！</div>
        </div>`;
      }
    } else if (helpTab === 'cards' && isCk) {
      if (lang === 'en') {
        bodyHtml = `
          <div class="luck-section" style="font-size:0.81rem;line-height:1.6;margin-bottom:8px">
            <h4 style="margin-bottom:4px">⚠️ Progress Card Rules (Official)</h4>
            <div>• Hand limit is <strong>4 cards</strong>. If you draw a 5th on another player's turn, discard 1 to the bottom of its deck immediately (Printer &amp; Constitution give instant +1 VP and do not count).</div>
            <div>• You may play <strong>any number of cards per turn</strong> (even the turn drawn). Only <strong>⚗️ Alchemist</strong> must be played before rolling dice.</div>
          </div>
          <div class="luck-section" style="font-size:0.81rem;line-height:1.6;margin-bottom:8px">
            <h4 style="margin-bottom:4px">🟡 Trade Progress Cards (18)</h4>
            <div>🧳 <strong>Merchant (6)</strong>: Place Merchant on a hex adjacent to your building. Gain <strong>+1 VP &amp; 2:1 bank trade</strong> for that resource while you hold it.</div>
            <div>⛵ <strong>Merchant Fleet (2)</strong>: Trade 1 chosen resource or commodity at 2:1 with the bank for the rest of your turn.</div>
            <div>👑 <strong>Resource Monopoly (4)</strong>: Name 1 resource; each other player gives you up to 2 of it.</div>
            <div>💰 <strong>Trade Monopoly (2)</strong>: Name 1 commodity; each other player gives you 1 of it.</div>
            <div>⚖️ <strong>Master Merchant (2)</strong>: Look at the hand of a player with more VP than you and take any 2 cards.</div>
            <div>⚓ <strong>Commercial Harbor (2)</strong>: Force a player with commodities to trade 1 commodity for 1 of your resources.</div>
          </div>
          <div class="luck-section" style="font-size:0.81rem;line-height:1.6;margin-bottom:8px">
            <h4 style="margin-bottom:4px">🟢 Science Progress Cards (18)</h4>
            <div>⚗️ <strong>Alchemist (2)</strong>: <strong>Before rolling only.</strong> Choose both red &amp; yellow die values (1–6)!</div>
            <div>🏗️ <strong>Crane (2)</strong>: Reduce the commodity cost of 1 city improvement by 1 (Lv1 becomes free).</div>
            <div>🧱 <strong>Engineer (1)</strong>: Build 1 City Wall on your city for free.</div>
            <div>💡 <strong>Inventor (2)</strong>: Swap any two number tokens on the board (except 2, 6, 8, 12).</div>
            <div>🌾 <strong>Irrigation (2)</strong> / ⛏️ <strong>Mining (2)</strong>: Gain 2 wheat / 2 ore per adjacent wheat/ore hex.</div>
            <div>💊 <strong>Medicine (2)</strong>: Upgrade a settlement to a city for 2 Ore + 1 Wheat.</div>
            <div>🛤️ <strong>Road Building (2)</strong>: Build 2 roads (or ships in Seafarers) for free.</div>
            <div>🔨 <strong>Smith (2)</strong>: Promote up to 2 of your knights by 1 level for free.</div>
            <div>🖨️ <strong>Printer (1)</strong>: Instant +1 VP (does not count toward hand limit).</div>
          </div>
          <div class="luck-section" style="font-size:0.81rem;line-height:1.6">
            <h4 style="margin-bottom:4px">🔵 Politics Progress Cards (18)</h4>
            <div>⛪ <strong>Bishop (2)</strong>: Move the robber and steal 1 random card from <strong>every</strong> adjacent opponent.</div>
            <div>🏳️ <strong>Deserter (2)</strong>: Choose an opponent; they pick 1 of their knights to remove, and you place your own of matching strength/state for free.</div>
            <div>🤝 <strong>Diplomat (2)</strong>: Remove an open road (if it's yours, relocate it anywhere for free!).</div>
            <div>🗡️ <strong>Intrigue (2)</strong>: Displace an opponent's knight touching your road (removed if no escape).</div>
            <div>💣 <strong>Saboteur (2)</strong>: All opponents with ≥ your VP must discard half their hand.</div>
            <div>🕵️ <strong>Spy (3)</strong>: View an opponent's progress cards and steal 1 of your choice.</div>
            <div>⚔️ <strong>Warlord (2)</strong>: Activate all of your inactive knights for free.</div>
            <div>💍 <strong>Wedding (2)</strong>: Every opponent with more VP than you gives you up to 2 cards.</div>
            <div>🏛️ <strong>Constitution (1)</strong>: Instant +1 VP (does not count toward hand limit).</div>
          </div>`;
      } else if (lang === 'es') {
        bodyHtml = `
          <div class="luck-section" style="font-size:0.81rem;line-height:1.6;margin-bottom:8px">
            <h4 style="margin-bottom:4px">⚠️ Reglas de Cartas de Progreso (Oficial)</h4>
            <div>• Límite de mano: <strong>4 cartas</strong>. Si robas una 5ª en turno ajeno, descarta 1 al fondo del mazo (Imprenta y Constitución dan +1 PV inmediato y no cuentan).</div>
            <div>• Puedes jugar <strong>cualquier cantidad por turno</strong> (incluso recién robadas). Solo <strong>⚗️ Alquimista</strong> se juega antes de tirar dados.</div>
          </div>
          <div class="luck-section" style="font-size:0.81rem;line-height:1.6;margin-bottom:8px">
            <h4 style="margin-bottom:4px">🟡 Cartas de Comercio (18)</h4>
            <div>🧳 <strong>Mercader (6)</strong>: Coloca el Mercader en un hexágono adyacente. Da <strong>+1 PV y cambio 2:1</strong> de ese recurso mientras lo tengas.</div>
            <div>⛵ <strong>Flota Mercante (2)</strong>: Cambia 1 recurso o mercancía elegida a 2:1 con el banco este turno.</div>
            <div>👑 <strong>Monopolio de Recursos (4)</strong>: Elige 1 recurso; cada rival te da hasta 2 cartas de ese tipo.</div>
            <div>💰 <strong>Monopolio Comercial (2)</strong>: Elige 1 mercancía; cada rival te da 1 carta de ese tipo.</div>
            <div>⚖️ <strong>Maestro Mercader (2)</strong>: Mira la mano de un rival con más PV que tú y roba 2 cartas.</div>
            <div>⚓ <strong>Puerto Comercial (2)</strong>: Obliga a un rival con mercancías a cambiar 1 mercancía por 1 recurso tuyo.</div>
          </div>
          <div class="luck-section" style="font-size:0.81rem;line-height:1.6;margin-bottom:8px">
            <h4 style="margin-bottom:4px">🟢 Cartas de Ciencia (18)</h4>
            <div>⚗️ <strong>Alquimista (2)</strong>: <strong>Solo antes de tirar.</strong> ¡Elige el valor (1–6) de ambos dados!</div>
            <div>🏗️ <strong>Grúa (2)</strong>: Reduce en 1 el costo de mercancías de una mejora urbana (Nv1 gratis).</div>
            <div>🧱 <strong>Ingeniero (1)</strong>: Construye 1 Muralla gratis en una de tus ciudades.</div>
            <div>💡 <strong>Inventor (2)</strong>: Intercambia dos fichas de número (excepto 2, 6, 8 y 12).</div>
            <div>🌾 <strong>Irrigación (2)</strong> / ⛏️ <strong>Minería (2)</strong>: Recibe 2 de trigo / mineral por cada hexágono adyacente.</div>
            <div>💊 <strong>Medicina (2)</strong>: Mejora un poblado a ciudad por 2 Mineral + 1 Trigo.</div>
            <div>🛤️ <strong>Carreteras (2)</strong>: Construye 2 carreteras (o barcos en Navegantes) gratis.</div>
            <div>🔨 <strong>Herrero (2)</strong>: Asciende hasta 2 caballeros tuyos 1 nivel gratis.</div>
            <div>🖨️ <strong>Imprenta (1)</strong>: +1 PV inmediato (no cuenta para el límite).</div>
          </div>
          <div class="luck-section" style="font-size:0.81rem;line-height:1.6">
            <h4 style="margin-bottom:4px">🔵 Cartas de Política (18)</h4>
            <div>⛪ <strong>Obispo (2)</strong>: Mueve al ladrón y roba 1 carta al azar a <strong>cada</strong> rival adyacente.</div>
            <div>🏳️ <strong>Desertor (2)</strong>: Elige a un rival; él elige 1 caballero suyo para retirar y tú colocas uno del mismo nivel/estado gratis.</div>
            <div>🤝 <strong>Diplomático (2)</strong>: Retira una carretera abierta (¡si es tuya, recolócala gratis!).</div>
            <div>🗡️ <strong>Intriga (2)</strong>: Desplaza un caballero rival unido a tu carretera (se retira si no tiene salida).</div>
            <div>💣 <strong>Saboteador (2)</strong>: Rivales con ≥ tus PV descartan la mitad de su mano.</div>
            <div>🕵️ <strong>Espía (3)</strong>: Mira las cartas de progreso de un rival y roba 1 a elección.</div>
            <div>⚔️ <strong>Señor de la Guerra (2)</strong>: Activa todos tus caballeros inactivos gratis.</div>
            <div>💍 <strong>Boda (2)</strong>: Cada rival con más PV que tú te entrega hasta 2 cartas.</div>
            <div>🏛️ <strong>Constitución (1)</strong>: +1 PV inmediato (no cuenta para el límite).</div>
          </div>`;
      } else {
        bodyHtml = `
        <div class="luck-section" style="font-size:0.81rem;line-height:1.6;margin-bottom:8px">
          <h4 style="margin-bottom:4px">⚠️ 進歩カードの使用ルール（公式準拠）</h4>
          <div>・手札上限は<strong>4枚</strong>。5枚目を引いた場合、他人のターンなら即座に好きな1枚を選んで山札の底へ戻し、自分のターンならターン終了時までに4枚以下にします（印刷機・憲法は即時+1VPで上限外）。</div>
          <div>・<strong>1ターンに何枚でも使用可能</strong>（引いたターンでも使用可）。ただし<strong>⚗️錬金術師のみサイコロを振る前専用</strong>です。</div>
        </div>
        <div class="luck-section" style="font-size:0.81rem;line-height:1.6;margin-bottom:8px">
          <h4 style="margin-bottom:4px">🟡 商業（Trade）の進歩カード（全18枚）</h4>
          <div>🧳 <strong>商人（6枚）</strong>：自分の建物に隣接する資源タイルに商人駒を置く。所有中は<strong>＋1VP＆その資源を2:1で銀行交換</strong>（他人が使うと移動）。</div>
          <div>⛵ <strong>交易船団（2枚）</strong>：選んだ資源または交易品1種を、このターン中ずっと銀行と2:1交換。</div>
          <div>👑 <strong>資源の独占（4枚）</strong>：選んだ資源1種を、他全員から最大2枚ずつ奪う。</div>
          <div>💰 <strong>交易の独占（2枚）</strong>：選んだ交易品1種を、他全員から最大1枚ずつ奪う。</div>
          <div>⚖️ <strong>大商人（2枚）</strong>：自分よりVPが高い相手1人の手札を見て、好きな2枚を選んで奪う。</div>
          <div>⚓ <strong>商業港（2枚）</strong>：交易品を持つ相手1人を選び、自分の資源1枚と相手の交易品1枚を強制交換。</div>
        </div>
        <div class="luck-section" style="font-size:0.81rem;line-height:1.6;margin-bottom:8px">
          <h4 style="margin-bottom:4px">🟢 科学（Science）の進歩カード（全18枚）</h4>
          <div>⚗️ <strong>錬金術師（2枚）</strong>：<strong>サイコロを振る前専用</strong>。赤・黄ダイスの出目をそれぞれ1〜6で自由指定！</div>
          <div>🏗️ <strong>クレーン（2枚）</strong>：都市開発1回の交易品コストを1枚軽減して即開発（Lv1は無料）。</div>
          <div>🧱 <strong>技術者（1枚）</strong>：自分の都市1つに無料で城壁を建設。</div>
          <div>💡 <strong>発明家（2枚）</strong>：地図上の2・6・8・12以外の数字チップ2つを選んで入れ替え。</div>
          <div>🌾 <strong>灌漑（2枚）</strong> / ⛏️ <strong>鉱業（2枚）</strong>：自分の建物が隣接する小麦/鉄ヘクス1枚につき各2枚獲得。</div>
          <div>💊 <strong>薬学（2枚）</strong>：鉄2＋麦1の割引コストで開拓地1つを都市化。</div>
          <div>🛤️ <strong>街道建設（2枚）</strong>：無料で街道を2本建設。</div>
          <div>🔨 <strong>鍛冶屋（2枚）</strong>：自分の騎士を最大2体まで無料で1段階昇格。</div>
          <div>🖨️ <strong>印刷機（1枚）</strong>：引いた瞬間に即時 +1VP（手札上限外）。</div>
        </div>
        <div class="luck-section" style="font-size:0.81rem;line-height:1.6">
          <h4 style="margin-bottom:4px">🔵 政治（Politics）の進歩カード（全18枚）</h4>
          <div>⛪ <strong>司教（2枚）</strong>：盗賊を移動し、隣接する<strong>他プレイヤー全員</strong>からランダムに1枚ずつ奪う。</div>
          <div>🏳️ <strong>投降兵（2枚）</strong>：他プレイヤー1人を指名し、相手が選んだ騎士1体を除去。同じ強さ・活性状態の自分の騎士を無料配置（同Lvの駒在庫がない場合は下位Lv）。</div>
          <div>🤝 <strong>外交官（2枚）</strong>：端の街道を1本選んで除去（自分の街道なら無料で別の場所に置き直し可能！）。</div>
          <div>🗡️ <strong>陰謀（2枚）</strong>：自分の街道に接する相手の騎士1体を強制移動（移動先がなければ除去）。</div>
          <div>💣 <strong>妨害（2枚）</strong>：自分よりVPが同点以上の他プレイヤー全員の手札を半分捨てさせる。</div>
          <div>🕵️ <strong>スパイ（3枚）</strong>：他プレイヤーの進歩カードを見て1枚選んで奪う。</div>
          <div>⚔️ <strong>将軍（2枚）</strong>：盤面上の自分の非活性騎士すべてを無料で活性化。</div>
          <div>💍 <strong>結婚式（2枚）</strong>：自分よりVPが高い他プレイヤー全員から手札を最大2枚ずつ受け取る。</div>
          <div>🏛️ <strong>憲法（1枚）</strong>：引いた瞬間に即時 +1VP（手札上限外）。</div>
        </div>`;
      }
    } else {
      bodyHtml = `
        <div class="luck-section" style="font-size:0.82rem;line-height:1.65">
          <h4 style="margin-bottom:4px">${L('⚙️ 便利機能・AIツール', '⚙️ Controls & AI Tools', '⚙️ Controles y Herramientas IA')}</h4>
          <div>・<strong>${L('⚙️ 歯車ボタン', '⚙️ Settings Button', '⚙️ Botón de Ajustes')}</strong>：${L('言語切替（日本語 / EN / ES）のほか、ルームマスターは試合途中でも「勝率表示」「運カウンター」「AIアシスト」「行動評価」を全員一括でON/OFF切替できます。', 'Switch language (JA / EN / ES). The host can also toggle Win%, Luck Counter, AI Assist, and Action Eval live for all players.', 'Cambia idioma (JA / EN / ES). El anfitrión también puede activar/desactivar Probabilidad, Suerte, Asistente IA y Evaluación en vivo.')}</div>
          <div>・<strong>${L('運カウンター', 'Luck Counter', 'Contador de Suerte')}</strong>：${L('サイコロ・盗賊・バーストによる勝率増減（WPA）をリアルタイム集計。', 'Tracks win-probability shift (WPA) from dice, robber, and 7-bursts in real time.', 'Calcula en tiempo real el impacto de la suerte (WPA) en dados, ladrón y descartes de 7.')}</div>
          <div>・<strong>${L('💬 ログ・リアクション', '💬 Log & Reactions', '💬 Registro y Reacciones')}</strong>：${L('チャット入力や絵文字ボタンで全員にポップアップ通知を送れます。', 'Send chat messages or quick emoji popups to all players.', 'Envía mensajes de chat o emojis emergentes a todos los jugadores.')}</div>
          <div>・<strong>${L('🚪 退出 ＆ 再入室', '🚪 Leave & Rejoin', '🚪 Salir y Volver')}</strong>：${L('途中で抜けても同じ部屋コードと同じ名前でいつでも元の席へ復帰できます。', 'Rejoin your exact seat anytime using the same room code and player name.', 'Vuelve a tu asiento en cualquier momento usando el mismo código de sala y nombre.')}</div>
        </div>`;
    }

    openModal('rules', `
      <h3>${t('helpTitle')}</h3>
      ${tabBar}
      <div style="max-height:60vh;overflow-y:auto;padding-right:2px">
        ${bodyHtml}
      </div>
      <div class="modal-actions">
        <button class="btn btn-primary" onclick="window._closeModal()">${t('close')}</button>
      </div>
    `);
  }
  window._openRulesTab = (tab) => openRulesModal(tab);

  // =========================================================================
  // 自動ポップアップモーダル（バースト破棄・強奪選択・勝利画面）
  // =========================================================================
  function checkAutoModals() {
    const g = state.game;
    const isMyTurn = g.currentPlayerId === state.me.id;

    // フェーズと矛盾して残っている必須モーダルを必ず先に掃除（フリーズ完全防止）
    const discardNeed = g.pendingDiscards?.[state.me.id] || 0;
    if (state.modalType === 'discard' && !(g.phase === 'discard' && discardNeed > 0)) closeModal('discard');
    if (state.modalType === 'barbarian_city' && !(g.phase === 'ck_barbarian_city' && (g.ck?.pendingBarbarianCity || []).includes(state.me.id))) closeModal('barbarian_city');
    if (state.modalType === 'rejoin_approval' && !(state.lobby?.hostId === state.me.id && (state.lobby?.pendingRejoins || []).length > 0)) closeModal('rejoin_approval');
    if (state.modalType === 'deserter_choose' && !(g.phase === 'ck_deserter_choose' && g.ck?.deserterTargetId === state.me.id)) closeModal('deserter_choose');
    if (state.modalType === 'spy_steal' && !(g.phase === 'ck_spy_steal' && isMyTurn)) closeModal('spy_steal');
    if (state.modalType === 'progress_discard' && !(g.phase === 'ck_discard_progress' && (g.ck?.pendingProgressDiscard || []).includes(state.me.id))) closeModal('progress_discard');
    if (state.modalType === 'sf_gold' && !(g.phase === 'sf_gold' && (g.sf?.pendingGold?.[state.me.id] || 0) > 0)) closeModal('sf_gold');
    if (state.modalType === 'aqueduct' && !(g.phase === 'ck_aqueduct' && (g.ck?.pendingAqueduct || []).includes(state.me.id))) closeModal('aqueduct');
    if (state.modalType === 'steal' && !state.stealAnimating && !(g.phase === 'robber_steal' && isMyTurn && g.stealTargets.length > 0)) closeModal('steal');

    // 0. ホスト用：再入室リクエスト承認モーダル（試合中のなりすまし防止）
    const pendingRejoins = (state.lobby?.hostId === state.me.id) ? (state.lobby?.pendingRejoins || []) : [];
    if (pendingRejoins.length > 0) {
      const req = pendingRejoins[0];
      if (state.modalType !== 'rejoin_approval' || state.activeRejoinReqId !== req.reqId) {
        state.activeRejoinReqId = req.reqId;
        openModal('rejoin_approval', `
          <h3>${L('🔑 再入室リクエスト', '🔑 Rejoin Request', '🔑 Solicitud de Reingreso')}</h3>
          <p style="font-size:0.88rem;line-height:1.6;margin-bottom:12px">
            <strong>${escapeHtml(req.requesterName)}</strong> ${L(`さんが「${escapeHtml(req.targetPlayerName)}」の席への再入室を申請しています。許可しますか？`, `wants to rejoin seat "${escapeHtml(req.targetPlayerName)}". Approve?`, `solicita volver al asiento "${escapeHtml(req.targetPlayerName)}". ¿Aprobar?`)}
          </p>
          <div class="modal-actions">
            <button class="btn btn-danger" onclick="window._respondRejoin('${req.reqId}', false)">${L('❌ 拒否する', '❌ Reject', '❌ Rechazar')}</button>
            <button class="btn btn-emerald" onclick="window._respondRejoin('${req.reqId}', true)">${L('✅ 許可する', '✅ Approve', '✅ Aprobar')}</button>
          </div>
        `);
      }
      return;
    } else if (state.modalType === 'rejoin_approval') {
      state.activeRejoinReqId = null;
      closeModal('rejoin_approval');
    }

    // 1. 7バースト破棄（サイコロが7に止まって見えるまで待ってから開く）
    if (g.phase === 'discard' && discardNeed > 0) {
      if (state.diceRolling) return;
      if (state.modalType !== 'discard') openDiscardModal(discardNeed);
      return;
    }

    // 1.25. 騎士カタン：投降兵（指名された側が除去する自分の騎士を選択）
    if (g.phase === 'ck_deserter_choose' && g.ck?.deserterTargetId === state.me.id) {
      if (state.modalType !== 'deserter_choose') openDeserterChooseModal();
      return;
    } else if (state.modalType === 'deserter_choose') {
      closeModal('deserter_choose');
    }

    // 1.3. 騎士カタン：蛮族襲来で破壊する都市を自分で選択
    if (g.phase === 'ck_barbarian_city' && (g.ck?.pendingBarbarianCity || []).includes(state.me.id)) {
      if (state.diceRolling) return;
      if (state.modalType !== 'barbarian_city') openBarbarianCityModal();
      return;
    } else if (state.modalType === 'barbarian_city') {
      closeModal();
    }

    // 1.35. 騎士カタン：スパイ（指定した相手1人の進歩カードを見て1枚奪う）
    if (g.phase === 'ck_spy_steal' && g.currentPlayerId === state.me.id) {
      if (state.modalType !== 'spy_steal') openSpyStealModal();
      return;
    } else if (state.modalType === 'spy_steal') {
      closeModal();
    }

    // 1.4. 騎士カタン：進歩カード5枚以上所持時の破棄選択（公式ルール）
    if (g.phase === 'ck_discard_progress' && (g.ck?.pendingProgressDiscard || []).includes(state.me.id)) {
      if (state.diceRolling) return;
      if (state.modalType !== 'progress_discard') openProgressDiscardModal();
      return;
    } else if (state.modalType === 'progress_discard') {
      closeModal();
    }

    // 1.45. 航海者版：黄金の川（好きな資源を選択）
    if (g.phase === 'sf_gold' && (g.sf?.pendingGold?.[state.me.id] || 0) > 0) {
      if (state.diceRolling) return;
      if (state.modalType !== 'sf_gold') openGoldModal(g.sf.pendingGold[state.me.id]);
      return;
    } else if (state.modalType === 'sf_gold') {
      closeModal('sf_gold');
    }

    // 1.5. 騎士カタン：科学Lv3（水道橋）好きな資源1枚選択
    if (g.phase === 'ck_aqueduct' && (g.ck?.pendingAqueduct || []).includes(state.me.id)) {
      if (state.diceRolling) return;
      if (state.modalType !== 'aqueduct') openAqueductModal();
      return;
    } else if (state.modalType === 'aqueduct') {
      closeModal();
    }

    // 2. 盗賊強奪相手・カード選択（司教時は全員から1人ずつ連続で引く）
    if (g.phase === 'robber_steal' && isMyTurn && g.stealTargets.length > 0) {
      if (state.modalType !== 'steal') openStealModal(g.stealTargets);
      return;
    } else if (state.modalType === 'steal' && !state.stealAnimating) {
      closeModal();
    }

    // 3. ゲーム終了
    if (g.phase === 'finished' && !state.finishedShown) {
      state.finishedShown = true;
      openVictoryModal();
    }
  }

  function openDiscardModal(need) {
    const meP = getMePlayer();
    const g = state.game;
    const keys = activeCardKeys();
    const totalNow = keys.reduce((s, k) => s + cardCount(meP, k), 0);
    const limit = meP.handLimit || (7 + (isCkGame(g) ? (meP.cityWalls || 0) * 2 : 0));
    const roller = g.lastDice?.rollerName || g.currentPlayerName;
    const counts = {};
    keys.forEach((k) => { counts[k] = 0; });
    let minimized = false;

    const aiPlan = state.showAiAssist && g.liveAssist?.phase === 'discard' ? g.liveAssist.discardPlan : null;
    const aiPlanText = aiPlan
      ? keys.filter((k) => (aiPlan[k] || 0) > 0).map((k) => `${cardMeta(k).icon}${cardMeta(k).short}×${aiPlan[k]}`).join(' ')
      : '';

    const render = () => {
      const sum = keys.reduce((s, k) => s + counts[k], 0);
      const isSaboteur = g.discardReason === 'saboteur';
      if (minimized) {
        openModal('discard', `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <span style="font-size:0.86rem;font-weight:800">${isSaboteur ? '💣 妨害破棄中' : '💥 バースト破棄中'}（${sum} / ${need}枚）</span>
            <button class="btn btn-sm btn-danger" onclick="window._toggleDiscardMin()">🃏 破棄画面を開く</button>
          </div>
        `);
        return;
      }
      const titleText = isSaboteur ? `💣 妨害（手札半減：${need}枚破棄）` : `💥 7バースト（${need}枚破棄）`;
      const descHtml = isSaboteur
        ? `${escapeHtml(g.currentPlayerName)}が【妨害】を発動しました。手札 <strong>${totalNow}枚</strong> の半分を破棄 → 選択中：<strong>${sum} / ${need}枚</strong>`
        : `${escapeHtml(roller)}が7を出しました。手札 <strong>${totalNow}/${limit}枚</strong> → 選択中：<strong>${sum} / ${need}枚</strong>`;
      openModal('discard', `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px">
          <h3 style="margin:0;font-size:1rem">${titleText}</h3>
          <button class="btn btn-sm btn-outline" onclick="window._toggleDiscardMin()">🗺️ 盤面を見る</button>
        </div>
        <p class="muted" style="margin-bottom:8px;font-size:0.8rem">${descHtml}</p>
        ${aiPlanText ? `<div style="background:rgba(6,78,59,0.45);border:1px solid #34d399;border-radius:8px;padding:5px 8px;margin-bottom:8px;font-size:0.76rem;color:#d1fae5">🤖 <strong>AIおすすめ</strong>：${aiPlanText}</div>` : ''}
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
          ${keys.filter((k) => cardCount(meP, k) > 0).map((k) => `
            <div class="res-picker-row" style="margin:0;padding:5px 7px">
              <span style="font-size:0.82rem">${cardMeta(k).icon}${cardMeta(k).short}(${cardCount(meP, k)})</span>
              <div class="stepper">
                <button onclick="window._stepDiscard('${k}', -1)">−</button>
                <span>${counts[k]}</span>
                <button onclick="window._stepDiscard('${k}', 1)">＋</button>
              </div>
            </div>`).join('')}
        </div>
        <div class="modal-actions" style="margin-top:10px">
          <button class="btn btn-danger" style="width:100%" ${sum !== need ? 'disabled' : ''} onclick="window._submitDiscard()">選んだ ${need} 枚を破棄する</button>
        </div>
      `);
    };

    let submitting = false;
    window._toggleDiscardMin = () => {
      if (!state.game || state.game.phase !== 'discard' || !(state.game.pendingDiscards?.[state.me.id] > 0)) {
        closeModal('discard');
        return;
      }
      minimized = !minimized;
      render();
    };
    window._stepDiscard = (k, d) => {
      if (!state.game || state.game.phase !== 'discard' || !(state.game.pendingDiscards?.[state.me.id] > 0)) {
        closeModal('discard');
        return;
      }
      const next = counts[k] + d;
      if (next < 0 || next > cardCount(meP, k)) return;
      counts[k] = next;
      render();
    };
    window._submitDiscard = () => {
      if (submitting) return;
      if (!state.game || state.game.phase !== 'discard' || !(state.game.pendingDiscards?.[state.me.id] > 0)) {
        closeModal('discard');
        checkAutoModals();
        return;
      }
      submitting = true;
      sendAction(
        { type: 'discard_resources', discards: counts },
        () => { submitting = false; closeModal('discard'); },
        () => {
          submitting = false;
          if (!state.game || state.game.phase !== 'discard' || !(state.game.pendingDiscards?.[state.me.id] > 0)) {
            closeModal('discard');
            checkAutoModals();
          }
        }
      );
    };
    render();
  }

  function openBarbarianCityModal() {
    const g = state.game;
    const cities = (g?.board?.vertices || []).filter((v) => v.owner === state.me.id && v.building === 'city' && !v.metropolis);
    const btns = cities.map((v, i) => {
      const hexTxt = v.hexIds.map((hid) => {
        const h = g.board.hexes[hid];
        return h && h.number ? `${RES_META[h.terrain].icon}${h.number}` : '';
      }).filter(Boolean).join(' ');
      const wallTxt = v.cityWall ? ' 🧱' : '';
      return `<button class="btn btn-sm btn-danger" style="text-align:left;padding:8px 10px" onclick="window._chooseBarbarianCity(${v.id})">
        🔥 🏰 #${i + 1} (${hexTxt}${wallTxt})
      </button>`;
    }).join('');
    openModal('barbarian_city', `
      <h3>${t('ckBarbCityTitle')}</h3>
      <p class="muted" style="font-size:0.84rem;margin-bottom:10px">${t('ckBarbCityDesc')}</p>
      <div style="display:flex;flex-direction:column;gap:6px">${btns}</div>
      <div class="modal-actions">
        <button class="btn btn-outline btn-sm" onclick="window._togglePeekBoard()">${t('seeBoardBtn')}</button>
      </div>
    `);
  }
  window._chooseBarbarianCity = (vertexId) => {
    sendAction({ type: 'choose_barbarian_city', vertexId }, () => closeModal('barbarian_city'));
  };
  function openDeserterChooseModal() {
    const g = state.game;
    const myKnights = (g?.board?.vertices || [])
      .filter((v) => v.knight && v.knight.owner === state.me.id)
      .sort((a, b) => a.knight.level - b.knight.level || (a.knight.active ? 1 : 0) - (b.knight.active ? 1 : 0));
    const btns = myKnights.map((v, i) => {
      const hexTxt = v.hexIds.map((hid) => {
        const h = g.board.hexes[hid];
        return h && h.number ? `${RES_META[h.terrain].icon}${h.number}` : '';
      }).filter(Boolean).join(' ');
      const st = v.knight.active
        ? L('⚡活性', '⚡Active', '⚡Activo')
        : L('💤非活性', '💤Inactive', '💤Inactivo');
      return `<button class="btn btn-sm btn-danger" style="text-align:left;padding:8px 10px" onclick="window._chooseDeserterKnight(${v.id})">
        🏳️ #${i + 1} Lv${v.knight.level} (${st}) ${hexTxt ? `— ${hexTxt}` : ''}
      </button>`;
    }).join('');
    openModal('deserter_choose', `
      <h3>${t('ckDeserterChooseTitle')}</h3>
      <p class="muted" style="font-size:0.84rem;margin-bottom:10px">${t('ckDeserterChooseDesc')}</p>
      <div style="display:flex;flex-direction:column;gap:6px">${btns}</div>
      <div class="modal-actions">
        <button class="btn btn-outline btn-sm" onclick="window._togglePeekBoard()">${t('seeBoardBtn')}</button>
      </div>
    `);
  }
  window._chooseDeserterKnight = (vertexId) => {
    sendAction({ type: 'choose_deserter_knight', vertexId }, () => closeModal('deserter_choose'));
  };
  window._respondRejoin = (reqId, approve) => {
    socket.emit('respond_rejoin', { reqId, approve: !!approve }, (res) => {
      if (!res?.ok) showToast(res?.error || '操作に失敗しました');
      else {
        state.activeRejoinReqId = null;
        closeModal('rejoin_approval');
        showToast(approve ? L('✅ 再入室を許可しました', '✅ Rejoin approved', '✅ Reingreso aprobado') : L('❌ 再入室を拒否しました', '❌ Rejoin rejected', '❌ Reingreso rechazado'), true);
      }
    });
  };

  window._togglePeekBoard = () => {
    const ov = $('modal-overlay');
    if (ov) ov.classList.toggle('peek-board');
  };

  function openSpyStealModal() {
    const g = state.game;
    const target = g?.players?.find((pl) => pl.id === g.ck?.spyTargetId);
    const cards = target?.progressCards || [];
    const btns = cards.map((c) => {
      const info = ckCardInfo(c);
      return `<button class="btn btn-sm btn-primary" style="text-align:left;padding:8px 10px" onclick="window._stealSpyCard(${c.id})">
        <strong>${info.icon} ${escapeHtml(info.name)}</strong><br>
        <small style="opacity:0.85">${escapeHtml(info.desc)}</small>
      </button>`;
    }).join('');
    openModal('spy_steal', `
      <h3>🕵️ ${escapeHtml(target?.name || '')} — Progress Cards</h3>
      <div style="display:flex;flex-direction:column;gap:6px">${btns}</div>
    `);
  }
  window._stealSpyCard = (targetCardId) => {
    sendAction({ type: 'steal_spy_card', targetCardId }, () => closeModal('spy_steal'));
  };

  function openProgressDiscardModal() {
    const meP = getMePlayer();
    const cards = meP?.progressCards || [];
    const needDrop = Math.max(1, cards.length - 4);
    const btns = cards.map((c) => {
      const info = ckCardInfo(c);
      return `<button class="btn btn-sm btn-danger" style="text-align:left;padding:8px 10px" onclick="window._discardProgressCard(${c.id})">
        <strong>${info.icon} ${escapeHtml(info.name)}</strong><br>
        <small style="opacity:0.85">${escapeHtml(info.desc)}</small>
      </button>`;
    }).join('');
    openModal('progress_discard', `
      <h3>${t('ckProgDiscardTitle')}</h3>
      <p class="muted" style="font-size:0.84rem;margin-bottom:10px">${t('ckProgDiscardDesc', { have: cards.length, need: needDrop })}</p>
      <div style="display:flex;flex-direction:column;gap:6px">${btns}</div>
    `);
  }
  window._discardProgressCard = (cardId) => {
    sendAction({ type: 'discard_progress_card', cardId }, () => {
      closeModal('progress_discard');
      setTimeout(() => {
        const g = state.game;
        if (g && g.phase === 'ck_discard_progress' && (g.ck?.pendingProgressDiscard || []).includes(state.me.id)) {
          openProgressDiscardModal();
        }
      }, 60);
    });
  };

  function openGoldModal(remain) {
    const g = state.game;
    const btns = RESOURCES.map((r) => {
      const stock = g.bank?.[r] ?? 19;
      return `<button class="btn btn-sm btn-emerald" ${stock <= 0 ? 'disabled' : ''} onclick="window._chooseGold('${r}')">${RES_META[r].icon} ${rName(r)} (残${stock})</button>`;
    }).join('');
    openModal('sf_gold', `
      <h3>🪙 黄金の川！好きな資源を選択（残り ${remain} 枚）</h3>
      <p class="muted" style="font-size:0.84rem;margin-bottom:10px">黄金の川から好きな資源を銀行から受け取れます（騎士×航海者でも交易品は不可・資源のみ）。</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">${btns}</div>
    `);
  }
  window._chooseGold = (resource) => {
    sendAction({ type: 'choose_gold', resource }, () => {
      closeModal('sf_gold');
      setTimeout(() => {
        const g = state.game;
        const rem = g?.sf?.pendingGold?.[state.me.id] || 0;
        if (g && g.phase === 'sf_gold' && rem > 0) openGoldModal(rem);
      }, 30);
    });
  };

  function openAqueductModal() {
    const btns = RESOURCES.map((r) =>
      `<button class="btn btn-sm btn-emerald" onclick="window._chooseAqueduct('${r}')">${RES_META[r].icon} ${rName(r)}</button>`
    ).join('');
    openModal('aqueduct', `
      <h3>${t('ckAqueductTitle')}</h3>
      <p class="muted" style="font-size:0.84rem;margin-bottom:10px">${t('ckAqueductDesc')}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">${btns}</div>
    `);
  }
  window._chooseAqueduct = (resource) => {
    sendAction({ type: 'choose_aqueduct', resource }, () => closeModal('aqueduct'));
  };

  function openStealModal(targetIds) {
    const g = state.game;
    const stealAssistMap = new Map();
    if (state.showAiAssist && g.liveAssist?.phase === 'robber_steal' && g.liveAssist.items) {
      for (const it of g.liveAssist.items) {
        if (it.targetId) stealAssistMap.set(it.targetId, it.recommendPct);
      }
    }
    let selectedTargetId = (state.showAiAssist && g.liveAssist?.phase === 'robber_steal' && g.liveAssist.items?.[0]?.targetId) || targetIds[0];
    let pickedIdx = -1;
    let revealedRes = null;

    const render = () => {
      const target = g.players.find((pl) => pl.id === selectedTargetId);
      const cardCount = Math.min(target?.resourceCount || 1, 12);
      const tabsHtml = targetIds.length > 1
        ? `<div class="steal-target-tabs">
            ${targetIds.map((tid) => {
          const p = g.players.find((pl) => pl.id === tid);
          const aiPct = stealAssistMap.get(tid);
          return `<button class="btn btn-sm ${tid === selectedTargetId ? 'btn-primary' : 'btn-outline'}"
                ${pickedIdx >= 0 ? 'disabled' : ''}
                onclick="window._selectStealTarget('${tid}')">
                👤 ${escapeHtml(p.name)}（${p.resourceCount}枚）${aiPct ? ` <strong style="color:#6ee7b7">🤖${aiPct}%</strong>` : ''}
              </button>`;
        }).join('')}
          </div>`
        : `<p class="muted" style="margin-bottom:6px">対象：<strong>${escapeHtml(target?.name || '')}</strong>（手札 ${target?.resourceCount || 0}枚）</p>`;

      const fanCards = [];
      for (let i = 0; i < cardCount; i++) {
        const isPicked = i === pickedIdx;
        const angle = cardCount > 1 ? ((i / (cardCount - 1)) - 0.5) * Math.min(28, cardCount * 5) : 0;
        const meta = revealedRes ? cardMeta(revealedRes) : null;
        fanCards.push(`
          <div class="steal-card ${isPicked ? 'picked flipped' : ''} ${pickedIdx >= 0 && !isPicked ? 'disabled' : ''}"
               style="transform:rotate(${isPicked ? 0 : angle}deg)"
               onclick="window._pickStealCard(${i})">
            <div class="steal-card-inner">
              <div class="steal-card-face steal-card-back">
                <span>🃏</span>
                <small>引く</small>
              </div>
              <div class="steal-card-face steal-card-front" style="background:${meta ? meta.color : '#334155'}">
                <span class="big-ico">${meta ? meta.icon : '❓'}</span>
                <span class="res-lbl">${meta ? meta.name : ''}</span>
              </div>
            </div>
          </div>`);
      }

      const revealMsg = revealedRes
        ? `🎉 ${escapeHtml(target?.name || '')} から【${cardMeta(revealedRes).icon} ${cardMeta(revealedRes).name}】を奪いました！`
        : '👆 裏向きのカードから1枚クリックして引き抜いてください';

      const isBishop = !!g.ck?.bishopActive;
      const canCancel = pickedIdx < 0 && g.canCancelRobber !== false && (!isBishop || g.canCancelRobber === true);
      openModal('steal', `
        <h3>${isBishop ? `⛪ 司教：残り ${targetIds.length}人 から1枚ずつ奪う` : '🏴‍☠️ 盗賊でカードを1枚奪う'}</h3>
        ${tabsHtml}
        <div class="steal-fan">${fanCards.join('')}</div>
        <div class="steal-reveal-msg">${revealMsg}</div>
        ${canCancel ? `<div class="modal-actions">
          <button class="btn btn-outline" onclick="window._cancelRobberMove()">↩️ 盗賊の場所を置き直す</button>
        </div>` : ''}
      `);
    };

    window._cancelRobberMove = () => {
      if (pickedIdx >= 0) return;
      sendAction({ type: 'cancel_robber_move' }, () => closeModal('steal'));
    };

    window._selectStealTarget = (tid) => {
      if (pickedIdx >= 0) return;
      selectedTargetId = tid;
      render();
    };
    window._pickStealCard = (idx) => {
      if (pickedIdx >= 0) return;
      pickedIdx = idx;
      state.stealAnimating = true;
      sendAction(
        { type: 'steal_from', targetId: selectedTargetId },
        (res) => {
          revealedRes = res?.stolenResource || 'wood';
          render();
          setTimeout(() => {
            state.stealAnimating = false;
            if (state.game?.phase === 'robber_steal' && state.game.stealTargets?.length > 0) {
              openStealModal(state.game.stealTargets);
            } else {
              closeModal();
            }
          }, 1100);
        },
        () => {
          state.stealAnimating = false;
          pickedIdx = -1;
          render();
        }
      );
    };
    render();
  }

  function openBankTradeModal(preferredGive = null) {
    const meP = getMePlayer();
    const keys = activeCardKeys();
    const ratios = state.game.myTradeRatios;
    let give = (typeof preferredGive === 'string' && keys.includes(preferredGive))
      ? preferredGive
      : (keys.find((k) => cardCount(meP, k) >= (ratios[k] || 4)) || 'wood');
    let want = keys.find((k) => k !== give) || 'brick';

    const ck = isCkGame(state.game) ? state.game.ck : null;
    const bonusTags = [];
    if (ck) {
      const fleetCards = Array.isArray(ck.merchantFleetCards) && ck.merchantFleetCards.length > 0
        ? ck.merchantFleetCards
        : (ck.merchantFleetCard ? [ck.merchantFleetCard] : []);
      if (state.game.currentPlayerId === state.me.id && fleetCards.length > 0) {
        bonusTags.push(`⛵ ${ckCardInfo({ type: 'merchant_fleet' }).name} (2:1): ${fleetCards.map((c) => `${cardMeta(c).icon}${cardMeta(c).name}`).join(' / ')}`);
      }
      if (ck.merchantOwnerId === state.me.id && ck.merchantHexId !== null && ck.merchantHexId !== undefined) {
        const mh = state.game.board.hexes[ck.merchantHexId];
        if (mh && mh.terrain) bonusTags.push(`🧳 ${ckCardInfo({ type: 'merchant' }).name} (2:1): ${cardMeta(mh.terrain).icon}${cardMeta(mh.terrain).name}`);
      }
      if ((meP.cityTracks?.trade || 0) >= 3) {
        bonusTags.push(`💰 ${ckTrackName('trade')} Lv3: 2:1`);
      }
    }

    const render = () => {
      const ratio = ratios[give] || 4;
      const ok = cardCount(meP, give) >= ratio && give !== want && (state.game.bank[want] || 0) > 0;
      openModal('bank_trade', `
        <h3>${t('bankModalTitle')}</h3>
        <p class="muted" style="margin-bottom:8px">${t('bankModalSub')}</p>
        ${bonusTags.length > 0 ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">${bonusTags.map((b) => `<span style="background:rgba(251,191,36,0.18);border:1px solid rgba(251,191,36,0.5);color:#fde68a;border-radius:6px;padding:3px 8px;font-size:0.78rem;font-weight:800">${b}</span>`).join('')}</div>` : ''}
        <div style="margin-bottom:12px">
          <div style="font-weight:700;margin-bottom:6px">${t('bankGiveLabel', { ratio })}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${keys.map((k) => `
              <button class="btn btn-sm ${give === k ? 'btn-primary' : 'btn-outline'}" onclick="window._setBankGive('${k}')">
                ${cardMeta(k).icon}${cardMeta(k).name}(${cardCount(meP, k)}) [${ratios[k] || 4}:1]
              </button>`).join('')}
          </div>
        </div>
        <div>
          <div style="font-weight:700;margin-bottom:6px">${t('bankWantLabel')}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${keys.map((k) => `
              <button class="btn btn-sm ${want === k ? 'btn-emerald' : 'btn-outline'}" ${k === give ? 'disabled' : ''} onclick="window._setBankWant('${k}')">
                ${cardMeta(k).icon}${cardMeta(k).name}
              </button>`).join('')}
          </div>
        </div>
        <div class="modal-actions">
          <button class="btn btn-outline" onclick="window._closeModal()">${t('cancel')}</button>
          <button class="btn btn-primary" ${!ok ? 'disabled' : ''} onclick="window._doBankTrade()">${t('bankDoTrade', { ratio })}</button>
        </div>
      `);
    };

    window._setBankGive = (k) => { give = k; if (want === k) want = keys.find((x) => x !== k); render(); };
    window._setBankWant = (k) => { want = k; render(); };
    window._doBankTrade = () => sendAction({ type: 'bank_trade', give, want }, closeModal);
    render();
  }

  function openPlayerTradeModal() {
    const g = state.game;
    const meP = getMePlayer();
    const isMyTurn = g.currentPlayerId === state.me.id;
    const keys = activeCardKeys();
    const opponents = g.players.filter((p) => p.id !== state.me.id);
    // 相手のターン中は手番プレイヤー宛のみ提案可能（公式ルール）
    let targetId = isMyTurn ? null : g.currentPlayerId;
    const give = {};
    const want = {};
    keys.forEach((k) => { give[k] = 0; want[k] = 0; });

    const render = () => {
      const gSum = keys.reduce((s, k) => s + give[k], 0);
      const wSum = keys.reduce((s, k) => s + want[k], 0);
      const targetHtml = isMyTurn
        ? `<div style="display:flex;gap:6px;flex-wrap:wrap">
            <button class="btn btn-sm ${targetId === null ? 'btn-primary' : 'btn-outline'}" onclick="window._setTradeTarget(null)">
              🌐 誰でもいい（全員）
            </button>
            ${opponents.map((op) => `
              <button class="btn btn-sm ${targetId === op.id ? 'btn-primary' : 'btn-outline'}" onclick="window._setTradeTarget('${op.id}')">
                👤 ${escapeHtml(op.name)} を指定
              </button>`).join('')}
          </div>`
        : `<div class="muted" style="font-size:0.84rem">👤 <strong>${escapeHtml(g.currentPlayerName)}</strong>（現在手番中）に逆提案します</div>`;
      openModal('player_trade', `
        <h3>🤝 プレイヤー間交渉を提案</h3>
        <div style="margin-bottom:12px">
          <div style="font-weight:700;margin-bottom:6px;font-size:0.86rem">提案する相手</div>
          ${targetHtml}
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <div>
            <div style="font-weight:700;margin-bottom:6px;color:#fca5a5">あなたが出す</div>
            ${keys.map((k) => `
              <div class="res-picker-row">
                <span>${cardMeta(k).icon}(${cardCount(meP, k)})</span>
                <div class="stepper">
                  <button onclick="window._stepTrade('g','${k}',-1)">−</button>
                  <span>${give[k]}</span>
                  <button onclick="window._stepTrade('g','${k}',1)">＋</button>
                </div>
              </div>`).join('')}
          </div>
          <div>
            <div style="font-weight:700;margin-bottom:6px;color:#6ee7b7">ほしいカード</div>
            ${keys.map((k) => `
              <div class="res-picker-row">
                <span>${cardMeta(k).icon}</span>
                <div class="stepper">
                  <button onclick="window._stepTrade('w','${k}',-1)">−</button>
                  <span>${want[k]}</span>
                  <button onclick="window._stepTrade('w','${k}',1)">＋</button>
                </div>
              </div>`).join('')}
          </div>
        </div>
        <div class="modal-actions">
          <button class="btn btn-outline" onclick="window._closeModal()">キャンセル</button>
          <button class="btn btn-primary" ${!(gSum > 0 && wSum > 0) ? 'disabled' : ''} onclick="window._submitTrade()">提案を送る</button>
        </div>
      `);
    };

    window._setTradeTarget = (tid) => { targetId = tid; render(); };
    window._stepTrade = (side, k, d) => {
      if (side === 'g') {
        const next = give[k] + d;
        if (next < 0 || next > cardCount(meP, k)) return;
        give[k] = next;
      } else {
        const next = want[k] + d;
        if (next < 0 || next > 9) return;
        want[k] = next;
      }
      render();
    };
    window._submitTrade = () => sendAction({ type: 'propose_trade', give, want, targetId }, closeModal);
    render();
  }

  function openYearOfPlentyModal(cardId) {
    let r1 = 'wood';
    let r2 = 'brick';
    const render = () => {
      openModal('yop', `
        <h3>🎁 収穫：好きな資源を2枚選択</h3>
        <div style="margin-bottom:10px">
          <div style="font-weight:700;margin-bottom:5px">1枚目</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${RESOURCES.map((r) => `<button class="btn btn-sm ${r1 === r ? 'btn-primary' : 'btn-outline'}" onclick="window._setYop(1,'${r}')">${RES_META[r].icon}${RES_META[r].name}</button>`).join('')}
          </div>
        </div>
        <div>
          <div style="font-weight:700;margin-bottom:5px">2枚目</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${RESOURCES.map((r) => `<button class="btn btn-sm ${r2 === r ? 'btn-emerald' : 'btn-outline'}" onclick="window._setYop(2,'${r}')">${RES_META[r].icon}${RES_META[r].name}</button>`).join('')}
          </div>
        </div>
        <div class="modal-actions">
          <button class="btn btn-outline" onclick="window._closeModal()">キャンセル</button>
          <button class="btn btn-primary" onclick="window._submitYop()">発動する</button>
        </div>
      `);
    };
    window._setYop = (idx, r) => { if (idx === 1) r1 = r; else r2 = r; render(); };
    window._submitYop = () => sendAction({ type: 'play_dev_card', cardId, options: { r1, r2 } }, closeModal);
    render();
  }

  function openMonopolyModal(cardId) {
    openModal('monopoly', `
      <h3>👑 独占：全プレイヤーから回収する資源を選択</h3>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
        ${RESOURCES.map((r) => `<button class="btn btn-primary" onclick="window._submitMono('${r}')">${RES_META[r].icon} ${RES_META[r].name}を独占</button>`).join('')}
      </div>
      <div class="modal-actions">
        <button class="btn btn-outline" onclick="window._closeModal()">キャンセル</button>
      </div>
    `);
    window._submitMono = (resource) => sendAction({ type: 'play_dev_card', cardId, options: { resource } }, closeModal);
  }

  function buildPlayerHighlights(p, g, isWinner) {
    const vb = p.vpBreakdown || { settlements: 0, cities: 0, longestRoad: 0, largestArmy: 0, vpCards: 0 };
    const lk = p.luck;
    const devTotal = p.devCards ? p.devCards.length : p.devCardCount;
    const goods = [];
    const bads = [];

    if (vb.cities >= 2) goods.push(`🏰 都市${vb.cities}個建設（1,000試合データで勝率大幅UPの最強行動！）`);
    else if (vb.cities === 1) goods.push(`🏰 都市化に成功（資源生産2倍）`);
    else bads.push(`⚠️ 都市0個（都市化なしは勝率大幅ダウン）`);

    if (vb.largestArmy > 0) goods.push(`⚔️ 最大騎士力(+2点)を獲得（優勝者の約半数が保持）`);
    if (vb.longestRoad > 0) goods.push(`🛣️ 最長交易路(+2点)を獲得（最長${p.longestRoadLength}本）`);
    if (devTotal >= 5) goods.push(`🃏 発展カード${devTotal}枚活用（バースト回避＋騎士・VP確保）`);
    if (lk.stoleCards >= 5) goods.push(`💰 盗賊で${lk.stoleCards}枚強奪（相手への妨害が的確）`);
    if (lk.burstLostCards <= 4) goods.push(`🛡️ バースト被害わずか${lk.burstLostCards}枚（手札管理が優秀）`);

    if (lk.burstLostCards >= 14) bads.push(`💥 7バーストで${lk.burstLostCards}枚破棄（7枚以下管理・早めの貿易が課題）`);
    if (lk.stolenFromCards >= 8) bads.push(`🏴‍☠️ 盗賊に${lk.stolenFromCards}枚奪われた（警戒対象だった）`);
    if (lk.robberBlockedLoss >= 6) bads.push(`🚫 盗賊ブロックで${lk.robberBlockedLoss}枚分取り損ね`);

    const wpa = lk.wpaTotal ?? 0;
    if (wpa >= 8) goods.push(`🔥 勝利期待値運 +${wpa}%（重要な場面で運が味方した豪運！）`);
    else if (wpa <= -8) bads.push(`💀 勝利期待値運 ${wpa}%（痛い場面でのバースト・強奪・出目不運）`);

    return { goods, bads };
  }

  function openVictoryModal() {
    const g = state.game;
    const winner = g.players.find((p) => p.id === g.winnerId);
    const sortedRank = [...g.players].sort((a, b) => b.totalVP - a.totalVP);
    const luckiest = [...g.players].sort((a, b) => (b.luck.wpaTotal ?? 0) - (a.luck.wpaTotal ?? 0))[0];
    const unluckiest = [...g.players].sort((a, b) => (a.luck.wpaTotal ?? 0) - (b.luck.wpaTotal ?? 0))[0];
    const mostRobbed = [...g.players].sort((a, b) => (b.luck.stolenFromCards + b.luck.burstLostCards) - (a.luck.stolenFromCards + a.luck.burstLostCards))[0];
    const isHost = state.lobby.hostId === state.me.id;

    const highlightsHtml = sortedRank.map((p, i) => {
      const vb = p.vpBreakdown || { settlements: 0, cities: 0, longestRoad: 0, largestArmy: 0, vpCards: 0 };
      const { goods, bads } = buildPlayerHighlights(p, g, p.id === g.winnerId);
      return `
        <div class="luck-player-row" style="border-left:4px solid ${p.color.hex}">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
            <strong>${i === 0 ? '👑 ' : `#${i + 1} `}${escapeHtml(p.name)}</strong>
            <span class="player-vp">🏆 ${p.totalVP}点（🏠${vb.settlements} 🏰${vb.cities * 2}${vb.longestRoad ? ' 🛣️+2' : ''}${vb.largestArmy ? ' ⚔️+2' : ''}${vb.vpCards ? ` 🏆+${vb.vpCards}` : ''}）</span>
          </div>
          ${goods.map((t) => `<div style="color:#6ee7b7;font-size:0.77rem">＋ ${t}</div>`).join('')}
          ${bads.map((t) => `<div style="color:#fca5a5;font-size:0.77rem">－ ${t}</div>`).join('')}
        </div>`;
    }).join('');

    const sortedAiRank = [...g.players].sort((a, b) => (b.aiStats?.score ?? 0) - (a.aiStats?.score ?? 0));
    const aiRankHtml = sortedAiRank.map((p, i) => {
      const st = p.aiStats || { score: 0, matchRate: 0, avgRegret: 0, decisions: 0 };
      const medal = i === 0 ? '🥇' : (i === 1 ? '🥈' : (i === 2 ? '🥉' : `#${i + 1}`));
      return `
        <div class="luck-player-row" style="border-left:4px solid ${p.color.hex};display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
          <strong>${medal} ${escapeHtml(p.name)}${p.id === state.me.id ? ' ⭐️' : ''}</strong>
          <span style="font-size:0.78rem">
            AIスコア <strong style="color:#6ee7b7">${st.score}点</strong>
            <small class="muted">（最善一致 ${st.matchRate}% / 平均損失 -${st.avgRegret}% / ${st.decisions}手）</small>
          </span>
        </div>`;
    }).join('');

    openModal('victory', `
      <h3>🏆🎉 優勝：${escapeHtml(winner?.name || '')}（${winner?.totalVP} VP / 第${g.turnNumber}ターン決着）</h3>
      <div class="luck-section" style="margin-bottom:10px">
        <h4>🎯 AI最適行動ランキング（プレイング精度）</h4>
        ${aiRankHtml}
      </div>
      <div class="luck-section" style="margin-bottom:10px">
        <h4>✨ 詳細リザルト ＆ AIプラス行動ハイライト</h4>
        ${highlightsHtml}
      </div>
      <div class="luck-section" style="margin-bottom:10px">
        <h4>🏅 最終運アワード（総ロール ${g.luckStats.totalRolls}回）</h4>
        <div>🔥 <strong>一番豪運だった王</strong>：${escapeHtml(luckiest.name)}（運WPA ${luckiest.luck.wpaTotal >= 0 ? '+' : ''}${luckiest.luck.wpaTotal}%）</div>
        <div>💀 <strong>一番不運だった王</strong>：${escapeHtml(unluckiest.name)}（運WPA ${unluckiest.luck.wpaTotal >= 0 ? '+' : ''}${unluckiest.luck.wpaTotal}%）</div>
        <div>😭 <strong>一番被害を受けた王</strong>：${escapeHtml(mostRobbed.name)}（被強奪 ${mostRobbed.luck.stolenFromCards}枚 / バースト ${mostRobbed.luck.burstLostCards}枚）</div>
      </div>
      <div class="luck-section" style="margin-bottom:10px">
        <h4>${t('matchSummaryTitle')}</h4>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px">
          <button type="button" id="btn-run-match-llm" class="btn btn-sm btn-primary" style="flex:1" onclick="window._runMatchLlmSummary()">${t('matchSummaryBtn')}</button>
        </div>
        <div id="match-llm-out" style="font-size:0.8rem;line-height:1.6;color:#d1fae5;white-space:pre-wrap;${reviewState.matchSummary ? 'background:rgba(6,78,59,0.45);padding:8px;border-radius:8px;border:1px solid #34d399;' : ''}">${escapeHtml(reviewState.matchSummary || '')}</div>
      </div>
      ${buildLuckHtml(g)}
      <div class="modal-actions">
        ${(g.reviewMoments || []).length > 0 ? `<button class="btn btn-purple" onclick="window._openReviewModal()">${t('reviewBtnFull')}</button>` : ''}
        <button class="btn btn-outline" onclick="window._closeModal()">盤面を見る</button>
        ${isHost ? '<button class="btn btn-primary" onclick="window._openRematchChoice()">🔄 再戦する</button>' : ''}
      </div>
    `);
  }

  // =========================================================================
  // 🧠 AI盤面振り返り ＆ LLM解説モーダル
  // =========================================================================
  function renderSnapshotBoardSvg(board, snap, bestHl, chosenHl) {
    const pById = new Map(snap.players.map((p) => [p.id, p]));
    let html = '';

    // 港
    for (const h of board.harbors) {
      const v1 = board.vertices[h.v1];
      const v2 = board.vertices[h.v2];
      html += `<line x1="${h.x}" y1="${h.y}" x2="${v1.x}" y2="${v1.y}" stroke="#cbd5e1" stroke-width="1.6" stroke-dasharray="3 3" opacity="0.55" />`;
      html += `<line x1="${h.x}" y1="${h.y}" x2="${v2.x}" y2="${v2.y}" stroke="#cbd5e1" stroke-width="1.6" stroke-dasharray="3 3" opacity="0.55" />`;
      const fill = h.type === 'any' ? '#1e293b' : RES_META[h.type].color;
      const icon = h.type === 'any' ? '⚓' : RES_META[h.type].icon;
      html += `<g transform="translate(${h.x},${h.y})"><circle r="15" fill="${fill}" stroke="#f8fafc" stroke-width="1.6" /><text y="-1" text-anchor="middle" font-size="10">${icon}</text><text y="10" text-anchor="middle" font-size="8.5" font-weight="800" fill="#fff">${h.ratio}:1</text></g>`;
    }

    // ヘクス
    for (const hex of board.hexes) {
      const pts = hex.vertexIds.map((vid) => `${board.vertices[vid].x},${board.vertices[vid].y}`).join(' ');
      const meta = RES_META[hex.terrain];
      html += `<polygon points="${pts}" fill="${meta.hexFill}" stroke="#f5deb3" stroke-width="2" />`;
      html += `<text x="${hex.x}" y="${hex.y - 16}" text-anchor="middle" font-size="18">${meta.icon}</text>`;
      if (hex.number) {
        const isRed = hex.number === 6 || hex.number === 8;
        html += `<g transform="translate(${hex.x},${hex.y + 11})"><circle r="17" fill="#fef3c7" stroke="${isRed ? '#dc2626' : '#78350f'}" stroke-width="1.8" /><text y="5" text-anchor="middle" font-size="15" font-weight="900" fill="${isRed ? '#dc2626' : '#1e293b'}">${hex.number}</text></g>`;
      }
      if (hex.id === snap.robberHexId) {
        html += `<g transform="translate(${hex.x + 20},${hex.y - 16})"><circle r="14" fill="#0f172a" stroke="#ef4444" stroke-width="2" /><text y="5" text-anchor="middle" font-size="15">🏴‍☠️</text></g>`;
      }
    }

    // 街道
    for (const eInfo of snap.edges) {
      const e = board.edges[eInfo.id];
      const pl = pById.get(eInfo.owner);
      if (!e || !pl) continue;
      html += `<line x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}" stroke="#0f172a" stroke-width="9" stroke-linecap="round" />`;
      html += `<line x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}" stroke="${pl.color.hex}" stroke-width="5.5" stroke-linecap="round" />`;
    }

    // 開拓地・都市
    for (const vInfo of snap.vertices) {
      const v = board.vertices[vInfo.id];
      const pl = pById.get(vInfo.owner);
      if (!v || !pl) continue;
      const strokeCol = pl.color.stroke || '#fff';
      if (vInfo.building === 'settlement') {
        html += `<g transform="translate(${v.x},${v.y})"><polygon points="0,-11 10,-2 10,9 -10,9 -10,-2" fill="${pl.color.hex}" stroke="${strokeCol}" stroke-width="2" /></g>`;
      } else {
        html += `<g transform="translate(${v.x},${v.y})"><polygon points="-12,10 -12,-5 -4,-5 -4,-13 12,-13 12,10" fill="${pl.color.hex}" stroke="${strokeCol}" stroke-width="2.2" /><text y="4" text-anchor="middle" font-size="10" fill="#fff" font-weight="900">★</text></g>`;
      }
    }

    // ハイライト（黄色＝実際の手、緑＝AI最善手）
    const drawHl = (hl, color, badge) => {
      if (!hl) return;
      if (hl.vertexId !== undefined) {
        const v = board.vertices[hl.vertexId];
        if (v) {
          html += `<circle cx="${v.x}" cy="${v.y}" r="18" fill="none" stroke="${color}" stroke-width="4" stroke-dasharray="5 3" />`;
          html += `<text x="${v.x}" y="${v.y - 21}" text-anchor="middle" font-size="13" font-weight="900" fill="${color}" stroke="#0f172a" stroke-width="3" paint-order="stroke">${badge}</text>`;
        }
      } else if (hl.edgeId !== undefined) {
        const e = board.edges[hl.edgeId];
        if (e) {
          html += `<line x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}" stroke="${color}" stroke-width="12" stroke-linecap="round" opacity="0.7" />`;
          html += `<text x="${(e.x1 + e.x2) / 2}" y="${(e.y1 + e.y2) / 2 - 10}" text-anchor="middle" font-size="13" font-weight="900" fill="${color}" stroke="#0f172a" stroke-width="3" paint-order="stroke">${badge}</text>`;
        }
      }
    };
    if (chosenHl && JSON.stringify(chosenHl) !== JSON.stringify(bestHl)) {
      drawHl(chosenHl, '#facc15', '実際');
    }
    drawHl(bestHl, '#34d399', 'AI最善');

    return `<svg viewBox="-286 -276 572 552" style="width:100%;height:auto;max-height:240px;background:radial-gradient(circle,var(--ocean-1),var(--ocean-2));border-radius:10px;border:1px solid #2a4361">${html}</svg>`;
  }

  function buildAutoWeightExplanation(m) {
    const unit = m.mode === 'setup' ? '点' : '%';
    const best = m.best;
    const chosen = m.chosen;
    const same = best.key === chosen.key || m.regret <= 0.1;
    const lines = [];
    if (same) {
      lines.push(`✅ あなたの選択【${chosen.label}】はAI評価でも最善手（${best.winProbPct}${unit}）と一致しています！`);
    } else {
      lines.push(`💡 AIの最善手は【${best.label}】（${best.winProbPct}${unit}）で、実際の手【${chosen.label}】（${chosen.winProbPct}${unit}）より +${m.regret}${unit} 高い評価です。`);
    }
    if (best.breakdown && best.breakdown.length > 0) {
      const reasons = best.breakdown.slice(0, 3).map((b) => {
        const dir = b.impact >= 0 ? '+' : '';
        return `「${b.label}」が ${b.diff > 0 ? '+' : ''}${b.diff}（学習重み ${b.weight} × 変化量 = 寄与 ${dir}${b.impact}）`;
      });
      lines.push(`📊 学習済みモデルの重み分解では、${reasons.join('、')} が最大の決め手になっています。`);
    }
    return lines.join('\n');
  }

  function buildLlmPromptForMoment(m, g) {
    const meSnap = m.snapshot.players.find((p) => p.id === m.playerId);
    const handStr = meSnap
      ? RESOURCES.map((r) => `${RES_META[r].name}:${meSnap.hand[r] || 0}`).join(', ')
      : '';
    const playersStr = m.snapshot.players
      .map((p) => `- ${p.name}: ${p.vp}VP, 手札${p.handTotal}枚, 発展${p.devCount}枚`)
      .join('\n');
    const unit = m.mode === 'setup' ? '評価スコア' : '勝率%';
    const topStr = m.top3.map((c, idx) => {
      const bd = (c.breakdown || []).map((b) => `${b.label}(重み${b.weight}×変化${b.diff}=寄与${b.impact})`).join(', ');
      return `${idx + 1}位: ${c.label} [${c.winProbPct}${unit}] / 重み寄与: ${bd || '現状維持'}`;
    }).join('\n');
    const wEntries = Object.entries(g.learnedValueWeights || {})
      .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
      .slice(0, 8)
      .map(([k, v]) => `${k}=${Number(v).toFixed(3)}`)
      .join(', ');

    return `あなたはカタンのプロ解説者です。以下の実戦盤面データ・AIの数値評価・学習済み価値関数モデルの重みをもとに、「なぜAIの最善手が最適なのか」「実際の手と比べてどこが違うのか」を解説してください。${t('llmLangInstruction')}

【局面情報】
- フェーズ: ${m.mode === 'setup' ? '初期開拓地配置' : `第${m.turn}ターン メインフェーズ`}
- 対象プレイヤー: ${m.playerName}（手札: ${handStr}）
- 全員の状況:
${playersStr}

【実際の手】
- ${m.chosen.label}（${m.chosen.winProbPct}${unit}）

【AI評価 候補手ランキング（数値ベース）】
${topStr}

【AIが数百試合の自己対戦で学習した価値関数の主要重み】
${wEntries}

上記の数値と学習重みを根拠にして、戦略的な理由（生産力・VP効率・バースト回避・テンポ等）を分かりやすく解説してください。`;
  }

  let reviewState = { idx: 0, llmCache: {}, matchSummary: '' };

  async function callLlmApi(prompt) {
    const apiKey = (localStorage.getItem('catan_gemini_key') || '').trim();
    if (apiKey) {
      const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json?.error?.message || `HTTP ${resp.status}`);
      return json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    }
    const sbAnon = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpwZ2d4b3NlbnpiYnh2dHd0Z3JqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMzMDk4NDIsImV4cCI6MjEwODg4NTg0Mn0.8xSevsRv0u42rgyY3mKjHpb5khXeoy6RRwQTvURAH0A';
    const resp = await fetch('https://jpggxosenzbbxvtwtgrj.supabase.co/functions/v1/catan-llm-explain', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${sbAnon}`,
        'apikey': sbAnon,
      },
      body: JSON.stringify({ prompt }),
    });
    const json = await resp.json();
    if (!resp.ok) throw new Error(json?.error || `HTTP ${resp.status}`);
    return json?.text || '';
  }

  function buildMatchSummaryPrompt(g) {
    const winner = g.players.find((p) => p.id === g.winnerId);
    const meP = getMePlayer();
    const isCk = isCkGame(g);
    const playersSummary = [...g.players]
      .sort((a, b) => b.totalVP - a.totalVP)
      .map((p, i) => {
        const vb = p.vpBreakdown || {};
        const lk = p.luck;
        const ckDetail = isCk
          ? `, メトロポリス+${vb.metropolisVP || 0}, 守護者+${vb.defenderVP || 0}, 開発(商${p.cityTracks?.trade || 0}/科${p.cityTracks?.science || 0}/政${p.cityTracks?.politics || 0})`
          : `, 最大騎士${vb.largestArmy ? 'あり' : 'なし'}, 秘密VP${vb.vpCards || 0}`;
        return `${i + 1}位 ${p.name}${p.id === state.me.id ? '(対象プレイヤー)' : ''}: ${p.totalVP}VP [開拓地${vb.settlements || 0}, 都市${vb.cities || 0}, 最長${vb.longestRoad ? 'あり' : 'なし'}${ckDetail}] | 運WPA合計:${lk.wpaTotal}% (出目:${lk.wpaDice}%, 強奪:${lk.wpaSteal}%, バースト:${lk.wpaBurst}%, 発展:${lk.wpaDevDraw}%) | 資源実獲得${lk.actualGainedByDice}/期待${lk.expectedGainedByDice.toFixed(1)} | 被奪${lk.stolenFromCards}枚 / バースト${lk.burstLostCards}枚`;
      }).join('\n');

    const tps = (g.luckStats?.turningPoints || []).slice(0, 6).map((tp) => `- [運] ${tp.desc}`).join('\n');
    // 勝率推移履歴から、勝率が大きく動いた決定的なプレイ局面トップ5を抽出
    const hist = g.luckStats?.winProbHistory || [];
    const playSwings = hist
      .map((pt) => {
        let maxAbs = 0;
        let moverStr = '';
        for (const pl of g.players) {
          const d = pt.deltas?.[pl.id] || 0;
          if (Math.abs(d) > maxAbs) {
            maxAbs = Math.abs(d);
            moverStr = `${pl.name} ${d > 0 ? '+' : ''}${d}%`;
          }
        }
        return { pt, maxAbs, moverStr };
      })
      .filter((x) => x.maxAbs >= 4 && x.pt.action !== '🏆 優勝！')
      .sort((a, b) => b.maxAbs - a.maxAbs)
      .slice(0, 5)
      .map((x) => `- [局面] 第${x.pt.turn}巡 ${x.pt.actor}「${x.pt.action}」（最大勝率変動: ${x.moverStr}）`)
      .join('\n');

    const moments = g.reviewMoments || [];
    const bigMistakes = [...moments]
      .filter((m) => m.regret >= 1.5)
      .sort((a, b) => b.regret - a.regret)
      .slice(0, 3)
      .map((m) => `- ${m.mode === 'setup' ? '初期配置' : `第${m.turn}巡`}: 実際「${m.chosen.label}」 vs AI最善「${m.best.label}」(差-${m.regret}${m.mode === 'setup' ? '点' : '%'})`)
      .join('\n');

    return `あなたはカタンのAI解説者・コーチです。以下の試合全体データをもとに、この試合を振り返って総評してください。${t('llmMatchLangInstruction')}

【重要ルール】
- あなた自身は「AIコーチ」であり、出場プレイヤーの名前（${g.players.map((p) => p.name).join('、')}）を絶対に自分の名前として名乗らないこと。
- 事実データにない架空の出来事やターン数を創作しないこと。

【試合概要】
- モード: ${isCk ? '騎士カタン（都市と騎士・13点先取）' : '通常カタン（10点先取）'}
- 優勝: ${winner?.name || ''}（${winner?.totalVP || (isCk ? 13 : 10)}VP / 第${g.turnNumber}巡目で決着 / サイコロ総ロール数${g.luckStats?.totalRolls || 0}回 / 7の出目:${g.luckStats?.diceCounts?.[7] || 0}回）
- 対象プレイヤー: ${meP?.name || ''}

【全プレイヤー最終成績＆運WPA】
${playersSummary}

【試合を決定づけたターニングポイント（勝率大変動）】
${playSwings || '（大きな局面変動なし）'}
${tps}

【対象プレイヤーの主なAI分岐点】
${bigMistakes || '（大きな悪手なし・AI最善手に近い安定したプレイ）'}`;
  }

  window._runMatchLlmSummary = async () => {
    const g = state.game;
    if (!g) return;
    const outEl = $('match-llm-out');
    const btn = $('btn-run-match-llm');
    if (btn) btn.disabled = true;
    if (outEl) {
      outEl.style.cssText = 'font-size:0.8rem;line-height:1.6;color:#fde68a;background:rgba(30,41,59,0.7);padding:8px;border-radius:8px;';
      outEl.textContent = t('llmLoading');
    }
    try {
      const text = (await callLlmApi(buildMatchSummaryPrompt(g))) || '解説を取得できませんでした';
      reviewState.matchSummary = text;
      if (outEl) {
        outEl.style.cssText = 'font-size:0.8rem;line-height:1.6;color:#d1fae5;white-space:pre-wrap;background:rgba(6,78,59,0.45);padding:8px;border-radius:8px;border:1px solid #34d399;';
        outEl.textContent = text;
      }
    } catch (err) {
      if (outEl) {
        outEl.style.cssText = 'font-size:0.78rem;color:#fca5a5;padding:6px;';
        outEl.textContent = `⚠️ AI分析エラー: ${err.message}`;
      }
    } finally {
      if (btn) btn.disabled = false;
    }
  };

  function openReviewModal(idx = null) {
    const g = state.game;
    const list = g?.reviewMoments || [];
    if (list.length === 0) {
      showToast('振り返り対象の局面がまだありません（ゲームを進めると自動記録されます）');
      return;
    }
    if (idx === null) {
      // デフォルトは一番大きな分岐点（regret最大）を表示！
      let bestI = 0;
      for (let i = 1; i < list.length; i++) {
        if (list[i].regret > list[bestI].regret) bestI = i;
      }
      reviewState.idx = bestI;
    } else {
      reviewState.idx = Math.max(0, Math.min(list.length - 1, idx));
    }

    const m = list[reviewState.idx];
    const unit = m.mode === 'setup' ? '点' : '%';
    const svgHtml = renderSnapshotBoardSvg(g.board, m.snapshot, m.best.highlight, m.chosen.highlight);
    const meSnap = m.snapshot.players.find((p) => p.id === m.playerId);
    const handChips = meSnap
      ? RESOURCES.map((r) => `<span class="res-chip res-chip-sm ${(meSnap.hand[r] || 0) === 0 ? 'zero' : ''}" style="background:${RES_META[r].color}"><span>${RES_META[r].icon}${RES_META[r].short}</span><span class="cnt">${meSnap.hand[r] || 0}</span></span>`).join('')
      : '';

    const candRows = m.top3.map((c, i) => {
      const isChosen = c.key === m.chosen.key;
      const bdHtml = (c.breakdown || []).slice(0, 3).map((b) =>
        `<span class="wp-delta-chip" style="color:${b.impact >= 0 ? '#6ee7b7' : '#fca5a5'}">${b.label} ${b.impact >= 0 ? '+' : ''}${b.impact}</span>`
      ).join('');
      return `
        <div class="luck-player-row" style="border-left:4px solid ${i === 0 ? '#34d399' : '#64748b'};margin-bottom:5px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
            <strong>${i === 0 ? '🥇 AI最善' : `#${i + 1}`} ${escapeHtml(c.label)}${isChosen ? ' <span style="color:#fde047">(実際の手)</span>' : ''}</strong>
            <strong style="color:${i === 0 ? '#6ee7b7' : '#e2e8f0'}">${c.winProbPct}${unit}</strong>
          </div>
          ${bdHtml ? `<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px">${bdHtml}</div>` : ''}
        </div>`;
    }).join('');

    const navChips = list.map((item, i) => {
      const warn = item.regret >= 2.0 ? '⚠️' : (item.regret <= 0.1 ? '✅' : '');
      return `<button type="button" class="btn btn-sm ${i === reviewState.idx ? 'btn-primary' : 'btn-outline'}" onclick="window._openReviewModal(${i})">
        ${item.mode === 'setup' ? '初期' : `T${item.turn}`}${warn}
      </button>`;
    }).join('');

    const savedKey = localStorage.getItem('catan_gemini_key') || '';
    const cachedLlm = reviewState.llmCache[m.id] || '';
    const autoText = buildAutoWeightExplanation(m);

    openModal('review', `
      <h3>${t('reviewTitle')}</h3>
      <div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:8px;max-height:64px;overflow-y:auto">${navChips}</div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:0.82rem">
        <strong>${m.mode === 'setup' ? '🏠 初期開拓地配置' : `第${m.turn}ターン`}（${escapeHtml(m.playerName)}）</strong>
        <div style="display:flex;gap:4px">
          <button class="btn btn-sm btn-outline" ${reviewState.idx <= 0 ? 'disabled' : ''} onclick="window._openReviewModal(${reviewState.idx - 1})">◀ 前</button>
          <button class="btn btn-sm btn-outline" ${reviewState.idx >= list.length - 1 ? 'disabled' : ''} onclick="window._openReviewModal(${reviewState.idx + 1})">次 ▶</button>
        </div>
      </div>
      ${svgHtml}
      <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;margin:6px 0">
        <span class="muted" style="font-size:0.72rem">この瞬間の手札:</span>${handChips}
      </div>
      <div class="luck-section" style="margin-bottom:8px">
        <h4>📊 AI数値評価（🟢最善手 vs 🟡実際の手：${m.regret > 0.1 ? `差 -${m.regret}${unit}` : '最善一致！'}）</h4>
        <div style="font-size:0.78rem;margin-bottom:6px;color:#fde68a">🟡 実際の手：<strong>${escapeHtml(m.chosen.label)}</strong>（${m.chosen.winProbPct}${unit}）</div>
        ${candRows}
      </div>
      <div class="luck-section" style="margin-bottom:8px">
        <h4>🤖 AI解説</h4>
        <div style="font-size:0.78rem;line-height:1.55;white-space:pre-line;margin-bottom:8px;color:#e2e8f0">${escapeHtml(autoText)}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px">
          <button type="button" id="btn-run-llm" class="btn btn-sm btn-primary" style="flex:1" onclick="window._runLlmExplain(${m.id})">${t('llmBtn')}</button>
          <button type="button" class="btn btn-sm btn-outline" onclick="window._copyLlmPrompt(${m.id})">${t('llmCopy')}</button>
        </div>
        <details style="margin-bottom:6px">
          <summary class="muted" style="font-size:0.72rem;cursor:pointer">⚙️ 自前のGemini APIキーを使う場合（任意）</summary>
          <input id="input-gemini-key" type="password" value="${escapeHtml(savedKey)}" placeholder="空欄のままでもサーバー経由で解説できます" style="width:100%;margin-top:4px;background:var(--bg);border:1px solid var(--border);border-radius:8px;padding:6px 8px;color:#fff;font-size:0.76rem" />
        </details>
        <div id="llm-explain-out" style="font-size:0.8rem;line-height:1.6;color:#d1fae5;white-space:pre-wrap;${cachedLlm ? 'background:rgba(6,78,59,0.45);padding:8px;border-radius:8px;border:1px solid #34d399;' : ''}">${escapeHtml(cachedLlm)}</div>
      </div>
      <div class="modal-actions">
        <button class="btn btn-primary" onclick="window._closeModal()">閉じる</button>
      </div>
    `);
  }

  window._openReviewModal = (idx) => openReviewModal(idx ?? null);

  window._copyLlmPrompt = (momentId) => {
    const g = state.game;
    const m = (g?.reviewMoments || []).find((x) => x.id === momentId);
    if (!m) return;
    const prompt = buildLlmPromptForMoment(m, g);
    navigator.clipboard?.writeText(prompt);
    showToast('📋 AI解説用プロンプトをコピーしました！', true);
  };

  window._runLlmExplain = async (momentId) => {
    const g = state.game;
    const m = (g?.reviewMoments || []).find((x) => x.id === momentId);
    if (!m) return;
    const keyInput = $('input-gemini-key');
    const apiKey = (keyInput?.value || '').trim();
    if (apiKey) localStorage.setItem('catan_gemini_key', apiKey);

    const outEl = $('llm-explain-out');
    const btn = $('btn-run-llm');
    if (btn) btn.disabled = true;
    if (outEl) {
      outEl.style.cssText = 'font-size:0.8rem;line-height:1.6;color:#fde68a;background:rgba(30,41,59,0.7);padding:8px;border-radius:8px;';
      outEl.textContent = t('llmLoading');
    }
    try {
      const prompt = buildLlmPromptForMoment(m, g);
      const text = (await callLlmApi(prompt)) || '解説を取得できませんでした';
      reviewState.llmCache[m.id] = text;
      if (outEl) {
        outEl.style.cssText = 'font-size:0.8rem;line-height:1.6;color:#d1fae5;white-space:pre-wrap;background:rgba(6,78,59,0.45);padding:8px;border-radius:8px;border:1px solid #34d399;';
        outEl.textContent = text;
      }
    } catch (err) {
      if (outEl) {
        outEl.style.cssText = 'font-size:0.78rem;color:#fca5a5;padding:6px;';
        outEl.textContent = `⚠️ AI解説エラー: ${err.message}`;
      }
    } finally {
      if (btn) btn.disabled = false;
    }
  };

  // =========================================================================
  // ⚔️ 騎士カタン（Cities & Knights）モーダル（騎士・都市開発・進歩カード）
  // =========================================================================
  function openCkKnightModal() {
    const g = state.game;
    if (!g || !isCkGame(g)) return;
    const va = g.validActions || {};
    const nHire = (va.knights || []).length;
    const nAct = (va.activateKnights || []).length;
    const nMove = (va.moveKnights || []).length;
    const nPro = (va.promoteKnights || []).length;
    const nChase = (va.chaseRobberKnights || []).length;

    openModal('ck_knight', `
      <h3>${t('ckKnightModalTitle')}</h3>
      <p class="muted" style="font-size:0.82rem;margin-bottom:10px">
        ⛵ ${t('ckBarbarian')} ${g.ck?.barbarianPos || 0}/${g.ck?.barbarianMax || 7}
      </p>
      <div style="display:flex;flex-direction:column;gap:8px">
        <button class="btn btn-primary" ${nHire === 0 ? 'disabled' : ''} onclick="window._startCkMode('ck_knight')">
          ${t('ckHireKnight')} <small>🐑1⛰️1 (${nHire})</small>
        </button>
        <button class="btn btn-emerald" ${nAct === 0 ? 'disabled' : ''} onclick="window._startCkMode('ck_activate')">
          ${t('ckActivateKnight')} <small>🌾1 (${nAct})</small>
        </button>
        <button class="btn btn-amber" ${nMove === 0 ? 'disabled' : ''} onclick="window._startCkMode('ck_move_src')">
          ${t('ckMoveKnight')} <small>(${nMove})</small>
        </button>
        <button class="btn btn-outline" ${nPro === 0 ? 'disabled' : ''} onclick="window._startCkMode('ck_promote')">
          ${t('ckPromoteKnight')} <small>🐑1⛰️1 (${nPro})</small>
        </button>
        <button class="btn btn-outline" ${nChase === 0 ? 'disabled' : ''} onclick="window._startCkMode('ck_chase')">
          ${t('ckChaseRobber')} <small>(${nChase})</small>
        </button>
      </div>
      <div class="modal-actions">
        <button class="btn btn-outline" onclick="window._closeModal()">${t('close')}</button>
      </div>
    `);
  }

  function openCkDevelopModal() {
    const g = state.game;
    const meP = getMePlayer();
    if (!g || !isCkGame(g) || !meP) return;
    const va = g.validActions || {};
    const hasCity = g.board.vertices.some((v) => v.owner === meP.id && v.building === 'city');
    const nWall = (va.cityWalls || []).length;

    const rows = CK_TRACK_UI.map((tr) => {
      const lv = meP.cityTracks?.[tr.key] || 0;
      const nextLv = lv + 1;
      const commMeta = cardMeta(tr.comm);
      const have = meP.commodities?.[tr.comm] || 0;
      const canUp = hasCity && lv < 5 && have >= nextLv;
      const metro = g.ck?.metropolis?.[tr.key];
      const metroTxt = metro
        ? (metro.ownerId === meP.id ? ' 🏛️+2VP' : ` 🏛️Lv${metro.level}`)
        : ' (Lv4: +2VP)';
      return `
        <div class="luck-section" style="margin-bottom:8px;padding:10px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
            <div>
              <strong>${tr.icon} ${ckTrackName(tr.key)} Lv.${lv} / 5</strong><small class="muted">${metroTxt}</small>
              <div class="muted" style="font-size:0.76rem;margin-top:2px">Lv3: ${ckTrackLv3(tr.key)} ${lv >= 3 ? '<strong style="color:#6ee7b7">✅</strong>' : ''}</div>
            </div>
            <button class="btn btn-sm ${canUp ? 'btn-emerald' : 'btn-outline'}" ${canUp ? '' : 'disabled'} onclick="window._upgradeCkTrack('${tr.key}')">
              ${lv >= 5 ? 'MAX' : `Lv${nextLv} (${commMeta.icon}×${nextLv})`}
            </button>
          </div>
        </div>`;
    }).join('');

    openModal('ck_dev', `
      <h3>${t('ckDevModalTitle')}</h3>
      ${!hasCity ? `<div class="luck-section" style="margin-bottom:8px;color:#fca5a5;font-weight:700">${t('ckNeedCityWarn')}</div>` : ''}
      ${rows}
      <div style="margin-top:10px">
        <button class="btn btn-primary" style="width:100%" ${nWall === 0 ? 'disabled' : ''} onclick="window._startCkMode('ck_wall')">
          ${t('ckBuildWall')} <small>🧱2 (${nWall})</small>
        </button>
      </div>
      <div class="modal-actions">
        <button class="btn btn-outline" onclick="window._closeModal()">${t('close')}</button>
      </div>
    `);
  }

  window._startCkMode = (mode) => {
    state.buildMode = mode;
    closeModal();
    renderAll();
    const hints = {
      ck_knight: t('hintCkKnight'),
      ck_activate: t('hintCkActivate'),
      ck_move_src: t('hintCkMoveSrc'),
      ck_promote: t('hintCkPromote'),
      ck_chase: t('hintCkChase'),
      ck_wall: t('hintCkWall'),
    };
    showToast(hints[mode] || '', true);
  };

  window._upgradeCkTrack = (track) => {
    sendAction({ type: 'upgrade_city_track', track }, () => {
      closeModal();
    });
  };

  window._playProgressCard = (cardId) => {
    const g = state.game;
    const meP = getMePlayer();
    if (!g || !meP) return;
    const card = (meP.progressCards || []).find((c) => c.id === cardId);
    if (!card) return;

    const showProgInfo = (reason) => {
      const info = ckCardInfo(card);
      openModal('ck_prog', `
        <h3>${info.icon} ${escapeHtml(info.name)}</h3>
        <div class="luck-section" style="margin-bottom:10px;font-size:0.88rem">${escapeHtml(info.desc)}</div>
        ${reason ? `<div class="muted" style="color:#fca5a5;font-size:0.84rem;font-weight:700;margin-bottom:8px">⚠️ ${escapeHtml(reason)}</div>` : ''}
        <div class="modal-actions"><button class="btn btn-outline" onclick="window._closeModal()">${t('close')}</button></div>
      `);
    };

    if (g.currentPlayerId !== state.me.id) {
      showProgInfo('自分のターンでのみ使用できます / Only playable on your turn');
      return;
    }

    if (card.type === 'alchemist') {
      if (g.phase !== 'pre_roll') {
        showProgInfo('サイコロを振る前（ロール前）専用です / Play BEFORE rolling dice');
        return;
      }
      let d1 = 4, d2 = 4;
      const renderAlch = () => {
        const numBtns = (which, curVal) => [1, 2, 3, 4, 5, 6].map((n) =>
          `<button class="btn btn-sm ${curVal === n ? 'btn-primary' : 'btn-outline'}" onclick="window._setAlchDie('${which}', ${n})">${n}</button>`
        ).join('');
        openModal('ck_prog', `
          <h3>⚗️ ${escapeHtml(ckCardInfo(card).name)}（出目指定）</h3>
          <p class="muted" style="font-size:0.82rem;margin-bottom:10px">${escapeHtml(ckCardInfo(card).desc)}</p>
          <div style="margin-bottom:8px"><strong>🔴 赤ダイス：</strong><div style="display:flex;gap:4px;margin-top:4px">${numBtns('d1', d1)}</div></div>
          <div style="margin-bottom:10px"><strong>🟡 黄ダイス：</strong><div style="display:flex;gap:4px;margin-top:4px">${numBtns('d2', d2)}</div></div>
          <div style="font-weight:900;color:#fde68a;margin-bottom:10px">指定合計：${d1} ＋ ${d2} ＝ 【${d1 + d2}】</div>
          <div class="modal-actions">
            <button class="btn btn-outline" onclick="window._closeModal()">キャンセル</button>
            <button class="btn btn-emerald" onclick="window._confirmProgressCard(${cardId}, {d1:${d1}, d2:${d2}})">🎲 この出目で振る</button>
          </div>
        `);
      };
      window._setAlchDie = (which, n) => { if (which === 'd1') d1 = n; else d2 = n; renderAlch(); };
      renderAlch();
      return;
    }

    if (g.phase !== 'main') {
      showProgInfo('メインフェーズでのみ使用できます / Only playable in Main Phase');
      return;
    }

    if (card.type === 'merchant') {
      const validHexIds = (g.ck && Array.isArray(g.ck.validMerchantHexes)) ? g.ck.validMerchantHexes : [];
      if (validHexIds.length === 0) {
        showProgInfo('商人を配置できる隣接資源タイルがありません');
        return;
      }
      const ratios = g.myTradeRatios || {};
      const btns = validHexIds.map((hid) => {
        const h = g.board.hexes[hid];
        const m = RES_META[h.terrain];
        const curR = ratios[h.terrain] || 4;
        return `<button class="btn btn-sm btn-primary" onclick="window._confirmProgressCard(${cardId}, {hexId:${hid}})">${m.icon}${rName(h.terrain)} (${h.number}) [${curR}:1→2:1]</button>`;
      }).join('');
      openModal('ck_prog', `
        <h3>🧳 ${escapeHtml(ckCardInfo(card).name)} (+1 VP & 2:1)</h3>
        <p class="muted" style="font-size:0.84rem;margin-bottom:10px">${escapeHtml(ckCardInfo(card).desc)}<br>${t('merchantPickPrompt')}</p>
        <div style="display:flex;gap:6px;flex-wrap:wrap">${btns}</div>
        <div class="modal-actions"><button class="btn btn-outline" onclick="window._closeModal()">${t('close')}</button></div>
      `);
      return;
    }

    if (card.type === 'merchant_fleet') {
      const keys = activeCardKeys();
      const btns = keys.map((k) =>
        `<button class="btn btn-sm btn-primary" onclick="window._confirmMerchantFleet(${cardId}, '${k}')">${cardMeta(k).icon}${cardMeta(k).name} (${cardCount(meP, k)})</button>`
      ).join('');
      window._confirmMerchantFleet = (cid, chosenKey) => {
        sendAction({ type: 'play_progress_card', cardId: cid, options: { card: chosenKey } }, () => {
          closeModal();
          setTimeout(() => {
            if (state.game && state.game.phase === 'main' && state.game.currentPlayerId === state.me.id) {
              openBankTradeModal(chosenKey);
            }
          }, 80);
        });
      };
      openModal('ck_prog', `
        <h3>⛵ ${escapeHtml(ckCardInfo(card).name)} (2:1)</h3>
        <p class="muted" style="font-size:0.84rem;margin-bottom:10px">${escapeHtml(ckCardInfo(card).desc)}<br>${t('merchantFleetPickPrompt')}</p>
        <div style="display:flex;gap:6px;flex-wrap:wrap">${btns}</div>
        <div class="modal-actions"><button class="btn btn-outline" onclick="window._closeModal()">${t('close')}</button></div>
      `);
      return;
    }

    if (card.type === 'resource_monopoly') {
      const btns = RESOURCES.map((r) =>
        `<button class="btn btn-sm btn-primary" onclick="window._confirmProgressCard(${cardId}, {resource:'${r}'})">${RES_META[r].icon}${rName(r)}</button>`
      ).join('');
      openModal('ck_prog', `
        <h3>${ckCardInfo(card).icon} ${escapeHtml(ckCardInfo(card).name)}</h3>
        <p class="muted" style="font-size:0.84rem;margin-bottom:10px">${escapeHtml(ckCardInfo(card).desc)}<br>奪う資源を選んでください：</p>
        <div style="display:flex;gap:6px;flex-wrap:wrap">${btns}</div>
        <div class="modal-actions"><button class="btn btn-outline" onclick="window._closeModal()">キャンセル</button></div>
      `);
      return;
    }

    if (card.type === 'trade_monopoly') {
      const btns = COMMODITIES.map((cm) =>
        `<button class="btn btn-sm btn-primary" onclick="window._confirmProgressCard(${cardId}, {commodity:'${cm}'})">${COMM_META[cm].icon}${COMM_META[cm].name}</button>`
      ).join('');
      openModal('ck_prog', `
        <h3>${ckCardInfo(card).icon} ${escapeHtml(ckCardInfo(card).name)}</h3>
        <p class="muted" style="font-size:0.84rem;margin-bottom:10px">${escapeHtml(ckCardInfo(card).desc)}<br>奪う交易品を選んでください：</p>
        <div style="display:flex;gap:6px;flex-wrap:wrap">${btns}</div>
        <div class="modal-actions"><button class="btn btn-outline" onclick="window._closeModal()">キャンセル</button></div>
      `);
      return;
    }

    if (card.type === 'master_merchant') {
      const eligible = g.players.filter((op) => op.id !== meP.id && op.publicVP > meP.publicVP && op.resourceCount > 0);
      if (eligible.length === 0) {
        showProgInfo('自分よりVPが高く手札を持つ相手がいません');
        return;
      }
      let targetId = eligible[0].id;
      let picked = [];
      const renderMM = () => {
        const target = eligible.find((op) => op.id === targetId) || eligible[0];
        const maxPick = Math.min(2, target.resourceCount);
        const keys = activeCardKeys().filter((k) => cardCount(target, k) > 0);
        const targetTabs = eligible.map((op) =>
          `<button class="btn btn-sm ${op.id === target.id ? 'btn-primary' : 'btn-outline'}" onclick="window._mmSelectTarget('${op.id}')">👤${escapeHtml(op.name)}(${op.publicVP}点)</button>`
        ).join('');
        const cardBtns = keys.map((k) => {
          const used = picked.filter((x) => x === k).length;
          const rem = cardCount(target, k) - used;
          return `<button class="btn btn-sm btn-emerald" ${rem <= 0 || picked.length >= maxPick ? 'disabled' : ''} onclick="window._mmPickCard('${k}')">${cardMeta(k).icon}${cardMeta(k).name} (残${rem})</button>`;
        }).join('');
        const pickedTxt = picked.length > 0 ? picked.map((k) => `${cardMeta(k).icon}${cardMeta(k).name}`).join(' / ') : '未選択';
        openModal('ck_prog', `
          <h3>⚖️ ${escapeHtml(ckCardInfo(card).name)}（手札から2枚選択奪取）</h3>
          <p class="muted" style="font-size:0.82rem;margin-bottom:8px">${escapeHtml(ckCardInfo(card).desc)}</p>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">${targetTabs}</div>
          <div style="font-size:0.82rem;margin-bottom:6px">選択中 (${picked.length}/${maxPick})：<strong>${pickedTxt}</strong> ${picked.length > 0 ? '<button class="btn btn-sm btn-outline" onclick="window._mmReset()">リセット</button>' : ''}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">${cardBtns}</div>
          <div class="modal-actions">
            <button class="btn btn-outline" onclick="window._closeModal()">キャンセル</button>
            <button class="btn btn-primary" ${picked.length < maxPick ? 'disabled' : ''} onclick="window._mmConfirm()">奪う</button>
          </div>
        `);
      };
      window._mmSelectTarget = (tid) => { targetId = tid; picked = []; renderMM(); };
      window._mmPickCard = (k) => { picked.push(k); renderMM(); };
      window._mmReset = () => { picked = []; renderMM(); };
      window._mmConfirm = () => window._confirmProgressCard(cardId, { targetId, cards: picked });
      renderMM();
      return;
    }

    if (card.type === 'crane') {
      const hasCity = g.board.vertices.some((v) => v.owner === meP.id && v.building === 'city');
      if (!hasCity) {
        showProgInfo(t('ckNeedCityWarn'));
        return;
      }
      const btns = CK_TRACK_UI.filter((tr) => (meP.cityTracks?.[tr.key] || 0) < 5).map((tr) => {
        const lv = meP.cityTracks?.[tr.key] || 0;
        const cost = Math.max(0, lv); // クレーンで1枚軽減 (lv+1 - 1 = lv)
        const have = meP.commodities?.[tr.comm] || 0;
        return `<button class="btn btn-sm btn-emerald" ${have < cost ? 'disabled' : ''} onclick="window._confirmProgressCard(${cardId}, {track:'${tr.key}'})">${tr.icon}${ckTrackName(tr.key)} Lv${lv + 1} (${cost === 0 ? 'FREE' : `${COMM_META[tr.comm].icon}×${cost}`})</button>`;
      }).join('');
      openModal('ck_prog', `
        <h3>🏗️ ${escapeHtml(ckCardInfo(card).name)} (-1)</h3>
        <p class="muted" style="font-size:0.84rem;margin-bottom:10px">${escapeHtml(ckCardInfo(card).desc)}</p>
        <div style="display:flex;gap:6px;flex-wrap:wrap">${btns || '<span class="muted">-</span>'}</div>
        <div class="modal-actions"><button class="btn btn-outline" onclick="window._closeModal()">${t('cancel')}</button></div>
      `);
      return;
    }

    if (card.type === 'inventor') {
      openModal('ck_prog', `
        <h3>💡 ${escapeHtml(ckCardInfo(card).name)}（地図上で数字チップ交換）</h3>
        <div class="luck-section" style="margin-bottom:10px;font-size:0.86rem">
          ${escapeHtml(ckCardInfo(card).desc)}<br>
          <small class="muted">※ボタンを押すと地図上の交換可能なヘクスが光るので、入れ替える2つを直接タップしてください。</small>
        </div>
        <div class="modal-actions">
          <button class="btn btn-outline" onclick="window._closeModal()">キャンセル</button>
          <button class="btn btn-primary" onclick="window._startInventorMode(${cardId})">🗺️ 地図で2つ選ぶ</button>
        </div>
      `);
      window._startInventorMode = (cid) => {
        state.pendingProgressCardId = cid;
        state.inventorHex1 = null;
        state.buildMode = 'ck_inventor';
        closeModal();
        renderAll();
        showToast('💡 入れ替える1つ目のヘクスを地図上でタップしてください（2・6・8・12以外）', true);
      };
      return;
    }

    if (card.type === 'diplomat') {
      const openRoads = g.validActions?.openRoads || [];
      if (openRoads.length === 0) {
        showProgInfo('除去できる端の街道がありません');
        return;
      }
      const myOpenCount = openRoads.filter((eid) => g.board.edges[eid]?.owner === meP.id).length;
      const oppOpenCount = openRoads.length - myOpenCount;
      openModal('ck_prog', `
        <h3>🤝 ${escapeHtml(ckCardInfo(card).name)}（端の街道を除去・付け替え）</h3>
        <div class="luck-section" style="margin-bottom:10px;font-size:0.86rem">
          ${escapeHtml(ckCardInfo(card).desc)}<br>
          <small class="muted">🟢 自分の端の街道（${myOpenCount}本）：回収して無料で別の場所に置き直し<br>🔴 相手の端の街道（${oppOpenCount}本）：除去のみ（自分の街道は置けません）</small>
        </div>
        <div class="modal-actions">
          <button class="btn btn-outline" onclick="window._closeModal()">キャンセル</button>
          <button class="btn btn-primary" onclick="window._startDiplomatMode(${cardId})">盤面で街道を選ぶ</button>
        </div>
      `);
      window._startDiplomatMode = (cid) => {
        state.pendingProgressCardId = cid;
        state.buildMode = 'ck_diplomat';
        closeModal('ck_prog');
        renderAll();
        showToast(myOpenCount > 0
          ? '🤝 🟢緑＝自分の街道(無料で置き直し) / 🔴赤＝相手の街道(除去のみ) をタップ！'
          : '🤝 🔴赤＝相手の端の街道をタップして除去してください', true);
      };
      return;
    }

    if (card.type === 'spy') {
      const targets = g.players.filter((op) => op.id !== meP.id && (op.progressCardCount || 0) > 0);
      if (targets.length === 0) {
        showProgInfo('進歩カードを持っている相手がいません / No opponent holds progress cards');
        return;
      }
      // 公式2ステップ：まず対象プレイヤーを指定（中身はまだ見せない！）
      const btns = targets.map((op) => {
        const tr = op.progressCardsByTrack || {};
        return `<button class="btn btn-sm btn-primary" style="text-align:left;padding:8px 10px" onclick="window._confirmProgressCard(${cardId}, {targetId:'${op.id}'})">
          👤 <strong>${escapeHtml(op.name)}</strong> (${op.progressCardCount}) — 🟡${tr.trade || 0} 🟢${tr.science || 0} 🔵${tr.politics || 0}
        </button>`;
      }).join('');
      openModal('ck_prog', `
        <h3>🕵️ ${escapeHtml(ckCardInfo(card).name)}</h3>
        <p class="muted" style="font-size:0.82rem;margin-bottom:8px">${escapeHtml(ckCardInfo(card).desc)}</p>
        <div style="display:flex;flex-direction:column;gap:6px">${btns}</div>
        <div class="modal-actions"><button class="btn btn-outline" onclick="window._closeModal()">${t('cancel')}</button></div>
      `);
      return;
    }

    if (card.type === 'commercial_harbor') {
      const myRes = RESOURCES.filter((r) => (meP.resources?.[r] || 0) > 0);
      const ops = g.players.filter((op) => op.id !== meP.id && COMMODITIES.some((cm) => (op.commodities?.[cm] || 0) > 0));
      if (myRes.length === 0) { showProgInfo('相手に渡せる資源カードが手札にありません / No resources to offer'); return; }
      if (ops.length === 0) { showProgInfo('交易品を持っている他プレイヤーがいません / No opponent holds commodities'); return; }
      let targetId = ops[0].id;
      let giveRes = myRes[0];
      let wantComm = COMMODITIES.find((cm) => (ops[0].commodities?.[cm] || 0) > 0);
      const renderCH = () => {
        const tgt = ops.find((o) => o.id === targetId) || ops[0];
        const opComms = COMMODITIES.filter((cm) => (tgt.commodities?.[cm] || 0) > 0);
        if (!opComms.includes(wantComm)) wantComm = opComms[0];
        openModal('ck_prog', `
          <h3>⚓ ${escapeHtml(ckCardInfo(card).name)}</h3>
          <p class="muted" style="font-size:0.82rem;margin-bottom:8px">${escapeHtml(ckCardInfo(card).desc)}</p>
          <div style="margin-bottom:8px"><strong>① Target:</strong>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">${ops.map((o) => `<button class="btn btn-sm ${o.id === targetId ? 'btn-primary' : 'btn-outline'}" onclick="window._chSetT('${o.id}')">${escapeHtml(o.name)}</button>`).join('')}</div>
          </div>
          <div style="margin-bottom:8px"><strong>② Give (1):</strong>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">${myRes.map((r) => `<button class="btn btn-sm ${r === giveRes ? 'btn-primary' : 'btn-outline'}" onclick="window._chSetG('${r}')">${RES_META[r].icon}${rName(r)}(${meP.resources[r]})</button>`).join('')}</div>
          </div>
          <div style="margin-bottom:10px"><strong>③ Receive (1):</strong>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">${opComms.map((cm) => `<button class="btn btn-sm ${cm === wantComm ? 'btn-emerald' : 'btn-outline'}" onclick="window._chSetW('${cm}')">${COMM_META[cm].icon}${cardMeta(cm).name}(${tgt.commodities[cm]})</button>`).join('')}</div>
          </div>
          <div class="modal-actions">
            <button class="btn btn-outline" onclick="window._closeModal()">${t('close')}</button>
            <button class="btn btn-primary" onclick="window._confirmProgressCard(${cardId}, {targetId:'${targetId}', giveResource:'${giveRes}', wantCommodity:'${wantComm}'})">⚓ Trade</button>
          </div>
        `);
      };
      window._chSetT = (id) => { targetId = id; renderCH(); };
      window._chSetG = (r) => { giveRes = r; renderCH(); };
      window._chSetW = (cm) => { wantComm = cm; renderCH(); };
      renderCH();
      return;
    }

    if (card.type === 'engineer') {
      const spots = (meP.cityWalls || 0) >= 3 ? [] : g.board.vertices
        .filter((v) => v.owner === meP.id && v.building === 'city' && !v.cityWall)
        .map((v) => v.id);
      if (spots.length === 0) { showProgInfo('無料で城壁を建てられる都市がありません / No eligible city for a free wall'); return; }
      const btns = spots.map((vid, i) => `<button class="btn btn-sm btn-emerald" onclick="window._confirmProgressCard(${cardId}, {vertexId:${vid}})">🧱 都市#${i + 1} (頂点${vid}) に無料建設</button>`).join('');
      openModal('ck_prog', `
        <h3>🧱 ${escapeHtml(ckCardInfo(card).name)}（無料城壁建設）</h3>
        <p class="muted" style="font-size:0.82rem;margin-bottom:10px">${escapeHtml(ckCardInfo(card).desc)}</p>
        <div style="display:flex;gap:6px;flex-wrap:wrap">${btns}</div>
        <div class="modal-actions"><button class="btn btn-outline" onclick="window._closeModal()">${t('close')}</button></div>
      `);
      return;
    }

    if (card.type === 'medicine') {
      const spots = (meP.citiesLeft ?? 4) <= 0 ? [] : g.board.vertices
        .filter((v) => v.owner === meP.id && v.building === 'settlement')
        .map((v) => v.id);
      if (spots.length === 0) { showProgInfo('都市化できる開拓地がありません'); return; }
      if ((meP.resources?.ore || 0) < 2 || (meP.resources?.wheat || 0) < 1) {
        showProgInfo('薬学での都市化には鉄鉱石2枚＋小麦1枚が必要です');
        return;
      }
      const btns = spots.map((vid, i) => {
        const v = g.board.vertices[vid];
        const hexLabel = v.hexIds.map((hid) => { const h = g.board.hexes[hid]; return h.number ? `${RES_META[h.terrain].icon}${h.number}` : ''; }).filter(Boolean).join(' ');
        return `<button class="btn btn-sm btn-emerald" onclick="window._confirmProgressCard(${cardId}, {vertexId:${vid}})">💊 開拓地#${i + 1} (${hexLabel}) を都市化</button>`;
      }).join('');
      openModal('ck_prog', `
        <h3>💊 ${escapeHtml(ckCardInfo(card).name)}（鉄2＋麦1で都市化）</h3>
        <p class="muted" style="font-size:0.82rem;margin-bottom:10px">${escapeHtml(ckCardInfo(card).desc)}</p>
        <div style="display:flex;flex-direction:column;gap:6px">${btns}</div>
        <div class="modal-actions"><button class="btn btn-outline" onclick="window._closeModal()">${t('close')}</button></div>
      `);
      return;
    }

    if (card.type === 'smith') {
      const validIds = g.ck?.validSmithKnights || [];
      if (validIds.length === 0) { showProgInfo('昇格できる自分の騎士がいません'); return; }
      let picked = validIds.slice(0, 2);
      const renderSm = () => {
        const btns = validIds.map((vid) => {
          const kn = g.board.vertices[vid]?.knight;
          const sel = picked.includes(vid);
          return `<button class="btn btn-sm ${sel ? 'btn-emerald' : 'btn-outline'}" onclick="window._smToggle(${vid})">
            ${sel ? '✅ ' : ''}⚔️ Lv${kn.level}→Lv${kn.level + 1} 騎士 (頂点${vid})
          </button>`;
        }).join('');
        openModal('ck_prog', `
          <h3>🔨 ${escapeHtml(ckCardInfo(card).name)}（騎士を最大2体無料昇格）</h3>
          <p class="muted" style="font-size:0.82rem;margin-bottom:10px">${escapeHtml(ckCardInfo(card).desc)}（選択中: ${picked.length}/2体）</p>
          <div style="display:flex;flex-direction:column;gap:6px">${btns}</div>
          <div class="modal-actions">
            <button class="btn btn-outline" onclick="window._closeModal()">${t('close')}</button>
            <button class="btn btn-primary" ${picked.length === 0 ? 'disabled' : ''} onclick="window._smConfirm()">🔨 昇格する</button>
          </div>
        `);
      };
      window._smToggle = (vid) => {
        if (picked.includes(vid)) picked = picked.filter((x) => x !== vid);
        else if (picked.length < 2) picked.push(vid);
        renderSm();
      };
      window._smConfirm = () => window._confirmProgressCard(cardId, { vertexIds: picked });
      renderSm();
      return;
    }

    if (card.type === 'intrigue') {
      const targets = g.ck?.validIntrigueTargets || [];
      if (targets.length === 0) { showProgInfo('自分の街道に接している相手の騎士がいません'); return; }
      const playerMap = new Map(g.players.map((pl) => [pl.id, pl]));
      const btns = targets.map((vid) => {
        const kn = g.board.vertices[vid]?.knight;
        const owner = playerMap.get(kn?.owner);
        return `<button class="btn btn-sm btn-danger" onclick="window._confirmProgressCard(${cardId}, {vertexId:${vid}})">
          🗡️ ${escapeHtml(owner?.name || '')} の Lv${kn?.level}騎士 (頂点${vid}) を追放
        </button>`;
      }).join('');
      openModal('ck_prog', `
        <h3>🗡️ ${escapeHtml(ckCardInfo(card).name)}（相手の騎士を強制移動）</h3>
        <p class="muted" style="font-size:0.82rem;margin-bottom:10px">${escapeHtml(ckCardInfo(card).desc)}</p>
        <div style="display:flex;flex-direction:column;gap:6px">${btns}</div>
        <div class="modal-actions"><button class="btn btn-outline" onclick="window._closeModal()">${t('close')}</button></div>
      `);
      return;
    }

    if (card.type === 'deserter') {
      const enemyKnights = g.board.vertices.filter((v) => v.knight && v.knight.owner !== meP.id);
      if (enemyKnights.length === 0) {
        showProgInfo(L('盤面に他プレイヤーの騎士がいません', 'No opponent knights on the board', 'No hay caballeros rivales en el tablero'));
        return;
      }
      const byOwner = new Map();
      for (const v of enemyKnights) {
        const oid = v.knight.owner;
        if (!byOwner.has(oid)) byOwner.set(oid, []);
        byOwner.get(oid).push(v.knight);
      }
      const playerMap = new Map(g.players.map((pl) => [pl.id, pl]));
      const btns = [...byOwner.entries()].map(([oid, ks]) => {
        const owner = playerMap.get(oid);
        const summary = ks
          .sort((a, b) => b.level - a.level)
          .map((k) => `Lv${k.level}${k.active ? '⚡' : '💤'}`)
          .join(', ');
        return `<button class="btn btn-sm btn-danger" style="text-align:left;padding:8px 10px" onclick="window._confirmProgressCard(${cardId}, {targetId:'${oid}'})">
          🏳️ ${escapeHtml(owner?.name || '')}（${summary}）
        </button>`;
      }).join('');
      openModal('ck_prog', `
        <h3>🏳️ ${escapeHtml(ckCardInfo(card).name)}</h3>
        <p class="muted" style="font-size:0.82rem;margin-bottom:10px">${escapeHtml(ckCardInfo(card).desc)}<br>${L('対象プレイヤーを選んでください（どの騎士を取り除くかは相手が選びます）：', 'Choose a target opponent (they will choose which of their knights to remove):', 'Elige un rival objetivo (él elegirá cuál de sus caballeros retirar):')}</p>
        <div style="display:flex;flex-direction:column;gap:6px">${btns}</div>
        <div class="modal-actions"><button class="btn btn-outline" onclick="window._closeModal()">${t('cancel')}</button></div>
      `);
      return;
    }

    openModal('ck_prog', `
      <h3>${ckCardInfo(card).icon} ${escapeHtml(ckCardInfo(card).name)}</h3>
      <div class="luck-section" style="margin-bottom:10px;font-size:0.88rem">${escapeHtml(ckCardInfo(card).desc)}</div>
      <div class="modal-actions">
        <button class="btn btn-outline" onclick="window._closeModal()">${t('close')}</button>
        <button class="btn btn-primary" onclick="window._confirmProgressCard(${cardId}, {})">✨ Play</button>
      </div>
    `);
  };

  window._confirmProgressCard = (cardId, options) => {
    sendAction({ type: 'play_progress_card', cardId, options: options || {} }, () => closeModal('ck_prog'));
  };

  let gainFxTimer = null;
  let gainCutInTimer = null;
  function triggerResourceGainFx(dice) {
    state.activeGainFxSeq = dice.seq;
    clearTimeout(gainFxTimer);
    clearTimeout(gainCutInTimer);
    gainFxTimer = setTimeout(() => {
      if (state.activeGainFxSeq === dice.seq) {
        state.activeGainFxSeq = 0;
        if (state.game) renderBoard();
      }
    }, 1750);

    const myId = state.me?.id;
    const myGains = myId && dice.gainsByPlayer ? dice.gainsByPlayer[myId] : null;
    if (myGains && myGains.length > 0) {
      const iconsStr = myGains.map((it) => cardMeta(it.key).icon).join('');
      const detailStr = myGains.map((it) => `${cardMeta(it.key).icon}${cardMeta(it.key).name}×${it.amt}`).join('　');

      // 盗賊強奪などと同じ盤面中央カットインカードで資源ゲットを演出！
      const overlay = $('event-fx-overlay');
      if (overlay && overlay.classList.contains('hidden')) {
        clearTimeout(eventFxTimer);
        overlay.innerHTML = `
          <div class="event-fx-card theme-emerald">
            <div class="event-fx-icon">${iconsStr}</div>
            <div class="event-fx-title">${t('gainTitle')}</div>
            <div class="event-fx-sub">${escapeHtml(detailStr)}</div>
          </div>`;
        overlay.classList.remove('hidden');
        gainCutInTimer = setTimeout(() => {
          overlay.classList.add('hidden');
        }, 1550);
      }
    }
  }

  let tradeOfferFxTimer = null;
  function triggerTradeOfferFx(tr) {
    const overlay = $('event-fx-overlay');
    if (!overlay) return;
    clearTimeout(eventFxTimer);
    clearTimeout(tradeOfferFxTimer);
    const keys = activeCardKeys();
    const gStr = keys.filter((k) => (tr.give[k] || 0) > 0).map((k) => `${cardMeta(k).icon}×${tr.give[k]}`).join(' ');
    const wStr = keys.filter((k) => (tr.want[k] || 0) > 0).map((k) => `${cardMeta(k).icon}×${tr.want[k]}`).join(' ');
    overlay.innerHTML = `
      <div class="event-fx-card theme-gold">
        <div class="event-fx-icon">🤝</div>
        <div class="event-fx-title">${t('tradeOfferTitle')}</div>
        <div class="event-fx-sub">${escapeHtml(tr.fromName)}: ${gStr} ⇄ ${wStr}</div>
      </div>`;
    overlay.classList.remove('hidden');
    tradeOfferFxTimer = setTimeout(() => {
      overlay.classList.add('hidden');
    }, 1700);
  }

  let myTurnFxTimer = null;
  function triggerMyTurnFx(g) {
    const overlay = $('event-fx-overlay');
    if (!overlay || !overlay.classList.contains('hidden')) return;
    clearTimeout(eventFxTimer);
    clearTimeout(myTurnFxTimer);
    const ico = g.phase === 'setup_settlement' ? '🏠' : '🎲';
    const sub = g.phase === 'order_roll'
      ? L('先手決めサイコロを振ってください', 'Roll dice for turn order', 'Tira los dados para decidir el orden')
      : g.phase === 'setup_settlement'
        ? L('初期配置の場所を選んでください', 'Choose your initial placement', 'Elige tu ubicación inicial')
        : L('サイコロを振ってください', 'Roll the dice', 'Tira los dados');
    overlay.innerHTML = `
      <div class="event-fx-card theme-blue">
        <div class="event-fx-icon">${ico}</div>
        <div class="event-fx-title">${t('yourTurnTitle')}</div>
        <div class="event-fx-sub">${escapeHtml(sub)}</div>
      </div>`;
    overlay.classList.remove('hidden');
    myTurnFxTimer = setTimeout(() => {
      overlay.classList.add('hidden');
    }, 1350);
  }

  let chatPopupTimer = null;
  function checkChatPopups(g, isInitial) {
    const logs = g.logs || [];
    if (logs.length === 0) return;
    const latestId = logs[logs.length - 1].id || 0;
    if (isInitial) {
      state.lastSeenChatLogId = latestId;
      return;
    }
    const newChats = logs.filter((l) => l.id > state.lastSeenChatLogId && String(l.text || '').startsWith('💬 '));
    state.lastSeenChatLogId = Math.max(state.lastSeenChatLogId, latestId);
    if (newChats.length === 0) return;

    const latest = newChats[newChats.length - 1];
    const old = document.getElementById('chat-popup-fx');
    if (old) old.remove();
    clearTimeout(chatPopupTimer);

    const div = document.createElement('div');
    div.id = 'chat-popup-fx';
    div.className = 'chat-popup-toast';
    div.textContent = latest.text;
    div.title = 'タップしてログ・チャットを開く';
    div.onclick = () => { div.remove(); openLogModal(); };
    document.body.appendChild(div);
    chatPopupTimer = setTimeout(() => div.remove(), 4000);
  }

  window._openWorldHistory = async () => {
    openModal('world_history', `
      <h3>${L('📊 世界の戦績＆対戦履歴', '📊 World Stats & Match Log', '📊 Estadísticas Mundiales e Historial')}</h3>
      <p class="muted" style="font-size:0.84rem">${L('読み込み中...', 'Loading...', 'Cargando...')}</p>
      <div class="modal-actions"><button class="btn btn-outline" onclick="window._closeModal()">${t('close')}</button></div>
    `);
    const api = window.CatanMatchLog;
    if (!api || !api.fetchWorldMatches) {
      openModal('world_history', `
        <h3>${L('📊 世界の戦績＆対戦履歴', '📊 World Stats & Match Log', '📊 Estadísticas Mundiales e Historial')}</h3>
        <p class="muted" style="font-size:0.84rem">${L('クラウド戦績機能は GitHub Pages 版で有効です。', 'Cloud stats are enabled on the GitHub Pages version.', 'Las estadísticas en la nube están activas en GitHub Pages.')}</p>
        <div class="modal-actions"><button class="btn btn-outline" onclick="window._closeModal()">${t('close')}</button></div>
      `);
      return;
    }
    const [matchRes, statsRes] = await Promise.all([
      api.fetchWorldMatches(200),
      api.fetchPlayerStats ? api.fetchPlayerStats(100) : Promise.resolve({ source: 'local', rows: [] }),
    ]);
    const rows = matchRes.rows || [];

    // クラウドビューが空・ローカル時は試合履歴からクライアント側でも戦績集計
    const buildClientStats = (matchList) => {
      const map = new Map();
      for (const m of matchList) {
        if (m.status !== 'finished' || !Array.isArray(m.players)) continue;
        for (const p of m.players) {
          if (!p || !p.name) continue;
          const key = `${p.name}__${p.isBot ? '1' : '0'}`;
          if (!map.has(key)) {
            map.set(key, {
              player_name: p.name, is_bot: !!p.isBot,
              games: 0, wins: 0, vpSum: 0, max_vp: 0, luckSum: 0,
              standard_games: 0, ck_games: 0,
            });
          }
          const st = map.get(key);
          st.games += 1;
          if (p.isWinner) st.wins += 1;
          const vp = Number(p.vp) || 0;
          st.vpSum += vp;
          if (vp > st.max_vp) st.max_vp = vp;
          st.luckSum += Number(p.luck) || 0;
          if (m.mode === 'ck') st.ck_games += 1;
          else st.standard_games += 1;
        }
      }
      return [...map.values()].map((st) => ({
        ...st,
        win_rate_pct: st.games > 0 ? Math.round((st.wins / st.games) * 1000) / 10 : 0,
        avg_vp: st.games > 0 ? Math.round((st.vpSum / st.games) * 100) / 100 : 0,
        avg_luck: st.games > 0 ? Math.round((st.luckSum / st.games) * 10) / 10 : 0,
      })).sort((a, b) => (b.wins - a.wins) || (b.win_rate_pct - a.win_rate_pct) || (b.games - a.games));
    };

    const playerStats = (statsRes.source === 'cloud' && (statsRes.rows || []).length > 0)
      ? statsRes.rows
      : buildClientStats(rows);

    let activeTab = 'stats'; // 'stats' | 'overview' | 'log'
    let includeBots = false;
    let modeFilter = 'all'; // 'all' | 'standard' | 'ck'
    let searchQuery = '';

    const langFlag = (l) => (l === 'ja' ? '🇯🇵' : l === 'es' ? '🇲🇽' : l === 'en' ? '🇺🇸' : '🌐');
    const fmtDate = (iso) => {
      if (!iso) return '-';
      try {
        const d = new Date(iso);
        return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      } catch { return iso; }
    };

    const renderView = () => {
      const totalMatches = rows.length;
      const finished = rows.filter((r) => r.status === 'finished');
      const uniqueRegions = [...new Set(rows.map((r) => r.host_timezone).filter(Boolean))];
      const sourceBadge = matchRes.source === 'cloud'
        ? `<span style="color:#34d399">${L('☁️ Supabase 同期中', '☁️ Synced with Supabase', '☁️ Sincronizado con Supabase')}</span>`
        : `<span style="color:#fbbf24">${L('💾 ローカル履歴', '💾 Local History', '💾 Historial Local')}</span>`;

      let bodyHtml = '';

      if (activeTab === 'stats') {
        const q = searchQuery.trim().toLowerCase();
        const filtered = playerStats.filter((s) => {
          if (!includeBots && s.is_bot) return false;
          if (q && !String(s.player_name || '').toLowerCase().includes(q)) return false;
          return true;
        });
        const tableRows = filtered.length === 0
          ? `<tr><td colspan="6" class="muted" style="text-align:center;padding:16px">${L('完走した戦績データがまだありません', 'No finished match stats yet', 'Aún no hay estadísticas terminadas')}</td></tr>`
          : filtered.map((s, idx) => {
            const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}.`;
            const lk = Number(s.avg_luck) || 0;
            const lkStr = `${lk >= 0 ? '+' : ''}${lk}`;
            return `
                <tr style="border-bottom:1px solid rgba(148,163,184,0.16)">
                  <td style="padding:6px 4px;white-space:nowrap">${medal} ${s.is_bot ? '🤖' : '👤'}<strong>${escapeHtml(s.player_name)}</strong></td>
                  <td style="padding:6px 4px;text-align:right">${s.games}</td>
                  <td style="padding:6px 4px;text-align:right;color:#34d399;font-weight:800">${s.wins}</td>
                  <td style="padding:6px 4px;text-align:right;font-weight:800">${s.win_rate_pct}%</td>
                  <td style="padding:6px 4px;text-align:right">${s.avg_vp}<small class="muted">(${s.max_vp})</small></td>
                  <td style="padding:6px 4px;text-align:right;color:${lk >= 0 ? '#6ee7b7' : '#fca5a5'}">${lkStr}</td>
                </tr>`;
          }).join('');
        bodyHtml = `
          <div style="display:flex;gap:6px;align-items:center;margin-bottom:8px;flex-wrap:wrap">
            <input id="wh-search-input" name="wh-search" type="text" placeholder="${L('🔍 プレイヤー名で検索...', '🔍 Search player name...', '🔍 Buscar jugador...')}" value="${escapeHtml(searchQuery)}" oninput="window._whSearch(this.value)" style="flex:1;min-width:140px;padding:5px 8px;border-radius:8px;border:1px solid rgba(148,163,184,0.3);background:rgba(15,23,42,0.7);color:#f8fafc;font-size:0.8rem" />
            <button class="btn btn-sm ${includeBots ? 'btn-primary' : 'btn-outline'}" onclick="window._whToggleBots()">${includeBots ? L('🤖 CPU含む: ON', '🤖 Include Bots: ON', '🤖 Con Bots: ON') : L('👤 人間のみ', '👤 Humans Only', '👤 Solo Humanos')}</button>
          </div>
          <div style="max-height:46vh;overflow-y:auto">
            <table style="width:100%;border-collapse:collapse;font-size:0.78rem">
              <thead>
                <tr style="border-bottom:1px solid rgba(148,163,184,0.35);color:#94a3b8;text-align:right">
                  <th style="text-align:left;padding:5px 4px">${L('プレイヤー', 'Player', 'Jugador')}</th>
                  <th style="padding:5px 4px">${L('試合', 'Games', 'Part.')}</th>
                  <th style="padding:5px 4px">${L('勝', 'Wins', 'Vict.')}</th>
                  <th style="padding:5px 4px">${L('勝率', 'Win%', '%Vict')}</th>
                  <th style="padding:5px 4px">${L('平均VP(最高)', 'Avg VP(Max)', 'PV Prom(Max)')}</th>
                  <th style="padding:5px 4px">${L('平均運', 'Avg Luck', 'Suerte')}</th>
                </tr>
              </thead>
              <tbody>${tableRows}</tbody>
            </table>
          </div>`;
      } else if (activeTab === 'overview') {
        const stdCnt = rows.filter((r) => r.mode !== 'ck' && r.mode !== 'seafarers' && r.mode !== 'ck_seafarers').length;
        const ckCnt = rows.filter((r) => r.mode === 'ck' || r.mode === 'ck_seafarers').length;
        const sfCnt = rows.filter((r) => r.mode === 'seafarers' || r.mode === 'ck_seafarers').length;
        const humanWins = finished.filter((r) => r.winner_is_bot === false).length;
        const botWins = finished.filter((r) => r.winner_is_bot === true).length;
        const avgTurns = finished.length > 0
          ? (finished.reduce((s, r) => s + (Number(r.turn_number) || 0), 0) / finished.length).toFixed(1)
          : '-';
        const tzMap = new Map();
        const langMap = new Map();
        for (const r of rows) {
          const tz = r.host_timezone || 'Unknown';
          tzMap.set(tz, (tzMap.get(tz) || 0) + 1);
          const lg = r.host_lang || 'other';
          langMap.set(lg, (langMap.get(lg) || 0) + 1);
        }
        const tzList = [...tzMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
        const maxTz = tzList[0]?.[1] || 1;
        const tzBars = tzList.length === 0
          ? `<span class="muted">${L('データなし', 'No data', 'Sin datos')}</span>`
          : tzList.map(([tz, cnt]) => `
              <div style="margin-bottom:6px;font-size:0.78rem">
                <div style="display:flex;justify-content:space-between"><span>🌍 ${escapeHtml(tz)}</span><strong>${cnt}${L('試合', '', '')}</strong></div>
                <div style="height:6px;border-radius:999px;background:rgba(148,163,184,0.2);overflow:hidden;margin-top:2px">
                  <div style="height:100%;width:${Math.round((cnt / maxTz) * 100)}%;background:#38bdf8"></div>
                </div>
              </div>`).join('');
        const langChips = [...langMap.entries()].sort((a, b) => b[1] - a[1])
          .map(([lg, cnt]) => `<span style="padding:3px 8px;border-radius:999px;background:rgba(15,23,42,0.7);border:1px solid rgba(148,163,184,0.25);font-size:0.78rem">${langFlag(lg)} ${escapeHtml(lg.toUpperCase())}: <strong>${cnt}</strong></span>`)
          .join(' ');
        bodyHtml = `
          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:10px;font-size:0.8rem">
            <div style="padding:8px 10px;border-radius:10px;background:rgba(15,23,42,0.6);border:1px solid rgba(148,163,184,0.2)">
              <div class="muted" style="font-size:0.72rem">${L('総試合 / 完走', 'Total / Finished', 'Total / Terminadas')}</div>
              <div style="font-size:1.05rem;font-weight:900">${totalMatches} <small class="muted">(${L('完走', 'Fin.', 'Fin.')} ${finished.length})</small></div>
            </div>
            <div style="padding:8px 10px;border-radius:10px;background:rgba(15,23,42,0.6);border:1px solid rgba(148,163,184,0.2)">
              <div class="muted" style="font-size:0.72rem">${L('平均決着ターン', 'Avg Turns', 'Turnos Prom.')}</div>
              <div style="font-size:1.05rem;font-weight:900">${avgTurns} T</div>
            </div>
            <div style="padding:8px 10px;border-radius:10px;background:rgba(15,23,42,0.6);border:1px solid rgba(148,163,184,0.2)">
              <div class="muted" style="font-size:0.72rem">${L('モード比', 'Modes', 'Modos')}</div>
              <div style="font-weight:800">🏝️${stdCnt} / ⚔️${ckCnt} / ⛵${sfCnt}</div>
            </div>
            <div style="padding:8px 10px;border-radius:10px;background:rgba(15,23,42,0.6);border:1px solid rgba(148,163,184,0.2)">
              <div class="muted" style="font-size:0.72rem">${L('完走勝者', 'Winners', 'Ganadores')}</div>
              <div style="font-weight:800">👤${L('人間', 'Human', 'Hum.')} ${humanWins} / 🤖CPU ${botWins}</div>
            </div>
          </div>
          <div style="margin-bottom:10px">
            <div class="muted" style="font-size:0.76rem;margin-bottom:4px">${L('言語別', 'By Language', 'Por Idioma')}</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">${langChips || '<span class="muted">-</span>'}</div>
          </div>
          <div style="max-height:28vh;overflow-y:auto">
            <div class="muted" style="font-size:0.76rem;margin-bottom:6px">${L('地域（タイムゾーン）別', 'By Region (Timezone)', 'Por Región (Zona Horaria)')}</div>
            ${tzBars}
          </div>`;
      } else {
        const filteredRows = rows.filter((r) => modeFilter === 'all' || (r.mode || 'standard') === modeFilter);
        const listHtml = filteredRows.length === 0
          ? `<p class="muted" style="font-size:0.84rem;text-align:center;padding:14px 0">${L('まだ記録された試合がありません', 'No matches recorded yet', 'Aún no hay partidas registradas')}</p>`
          : filteredRows.slice(0, 60).map((r) => {
            const modeTag = r.mode === 'ck_seafarers'
              ? L('⚔️⛵騎士×航海', '⚔️⛵C&K×SF', '⚔️⛵C&C×Nav')
              : (r.mode === 'seafarers' ? L('⛵航海者', '⛵Seafarers', '⛵Navegantes') : (r.mode === 'ck' ? L('⚔️騎士', '⚔️C&K', '⚔️C&C') : L('🏝️通常', '🏝️Standard', '🏝️Estándar')));
            const startedMs = new Date(r.started_at || r.created_at || 0).getTime();
            const isRecentLive = r.status !== 'finished' && startedMs > 0 && (Date.now() - startedMs) < 3 * 3600 * 1000;
            const cleanRoomCode = String(r.room_code || '').replace(/\D/g, '').slice(0, 6);
            const rejoinBtn = isRecentLive && cleanRoomCode.length === 6
              ? ` <button type="button" class="btn btn-sm btn-emerald" style="padding:1px 7px;font-size:0.72rem;margin-left:6px" onclick="window._quickJoinRoom('${cleanRoomCode}')">${L('🔑 再入室', '🔑 Rejoin', '🔑 Entrar')} #${cleanRoomCode}</button>`
              : '';
            const statusTag = r.status === 'finished'
              ? `<span style="color:#34d399;font-weight:800">🏆 ${escapeHtml(r.winner_name || '?')} (${r.winner_vp ?? '-'}VP / ${r.turn_number || 0}T)</span>`
              : (isRecentLive
                ? `<span style="color:#34d399;font-weight:800">${L('🟢 対戦中', '🟢 In Progress', '🟢 En curso')}</span>${rejoinBtn}`
                : `<span style="color:#94a3b8">${L('⏸️ 未完了', '⏸️ Unfinished', '⏸️ Sin terminar')}</span>`);
            const pls = Array.isArray(r.players)
              ? r.players.map((p) => `${p.isBot ? '🤖' : '👤'}${escapeHtml(p.name)}${p.vp !== undefined ? `(${p.vp}pt)` : ''}`).join(' · ')
              : '';
            return `
                <div style="border:1px solid rgba(148,163,184,0.25);border-radius:10px;padding:8px 10px;margin-bottom:7px;background:rgba(15,23,42,0.55);font-size:0.8rem">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px">
                    <span><strong>${modeTag}</strong> ${langFlag(r.host_lang)} <span class="muted">${escapeHtml(r.host_timezone || 'Unknown')}</span></span>
                    <span class="muted">${fmtDate(r.started_at || r.created_at)}</span>
                  </div>
                  <div style="margin-bottom:3px">${statusTag}</div>
                  <div class="muted" style="font-size:0.76rem">👥 ${pls}</div>
                </div>`;
          }).join('');
        bodyHtml = `
          <div style="display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap">
            <button class="btn btn-sm ${modeFilter === 'all' ? 'btn-primary' : 'btn-outline'}" onclick="window._whMode('all')">${L('すべて', 'All', 'Todos')}</button>
            <button class="btn btn-sm ${modeFilter === 'standard' ? 'btn-primary' : 'btn-outline'}" onclick="window._whMode('standard')">${L('🏝️ 通常', '🏝️ Standard', '🏝️ Estándar')}</button>
            <button class="btn btn-sm ${modeFilter === 'ck' ? 'btn-primary' : 'btn-outline'}" onclick="window._whMode('ck')">${L('⚔️ 騎士', '⚔️ C&K', '⚔️ C&C')}</button>
          </div>
          <div style="max-height:46vh;overflow-y:auto;padding-right:2px">${listHtml}</div>`;
      }

      openModal('world_history', `
        <h3>${L('📊 世界の戦績＆対戦履歴', '📊 World Stats & Match Log', '📊 Estadísticas Mundiales e Historial')}</h3>
        <div style="font-size:0.76rem;margin-bottom:8px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px">
          <span>${sourceBadge}</span>
          <span class="muted">${L(`${totalMatches}試合（完走 ${finished.length}） / 地域 ${uniqueRegions.length}`, `${totalMatches} matches (${finished.length} finished) · ${uniqueRegions.length} regions`, `${totalMatches} partidas (${finished.length} fin.) · ${uniqueRegions.length} regiones`)}</span>
        </div>
        <div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap">
          <button class="btn btn-sm ${activeTab === 'stats' ? 'btn-emerald' : 'btn-outline'}" onclick="window._whTab('stats')">${L('🏆 プレイヤー戦績', '🏆 Player Stats', '🏆 Jugadores')}</button>
          <button class="btn btn-sm ${activeTab === 'overview' ? 'btn-emerald' : 'btn-outline'}" onclick="window._whTab('overview')">${L('📈 全体・地域統計', '📈 Global & Regions', '📈 Resumen Global')}</button>
          <button class="btn btn-sm ${activeTab === 'log' ? 'btn-emerald' : 'btn-outline'}" onclick="window._whTab('log')">${L('🌍 対戦履歴', '🌍 Match Log', '🌍 Historial')}</button>
        </div>
        ${bodyHtml}
        <div class="modal-actions">
          <button class="btn btn-outline" onclick="window._openWorldHistory()">${L('🔄 更新', '🔄 Refresh', '🔄 Actualizar')}</button>
          <button class="btn btn-primary" onclick="window._closeModal()">${t('close')}</button>
        </div>
      `);
    };

    window._whTab = (tb) => { activeTab = tb; renderView(); };
    window._whToggleBots = () => { includeBots = !includeBots; renderView(); };
    window._whMode = (m) => { modeFilter = m; renderView(); };
    window._whSearch = (val) => { searchQuery = val; renderView(); };
    renderView();
  };

  window._closeModal = closeModal;

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
})();
