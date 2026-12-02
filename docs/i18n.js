// 多言語対応（日本語 / English / Español）
(function (global) {
  const DICT = {
    ja: {
      // Home
      appTitle: '🏝️ オンラインカタン',
      appSub: '6桁の部屋コードで友達とリアルタイム対戦・運カウンター搭載',
      labelName: 'あなたの名前',
      phName: '例：かずさ',
      btnCreate: '🏠 新しく部屋を作る',
      orDivider: 'または',
      phCode: '6桁の部屋コード',
      btnJoin: '参加する',
      feat1: '🎲 公式カタン完全ルール',
      feat2: '🍀 運カウンター＆勝率分析',
      feat3: '🤖 学習済み最強AI対戦',
      feat4: '🧠 AI盤面振り返り＆LLM解説',
      // Lobby
      lobbyTitle: '部屋コード（6桁）',
      btnCopy: 'コピー',
      lobbySub: '友達にこの6桁の数字を伝えて参加してもらってください（3〜4人）',
      mapPreview: '🗺️ マッププレビュー',
      centerDesertOn: '🏜️ 中央砂漠：ON',
      centerDesertOff: '🏜️ 中央砂漠：OFF',
      btnReroll: '🔀 作り直す',
      btnAddBot: '🤖 CPUを追加',
      winProbOn: '📊 試合中勝率：ON（常時表示）',
      winProbOff: '📊 試合中勝率：OFF（終了後公開）',
      winProbNoteOn: '📊 試合中も各プレイヤーの勝利確率＆推移グラフを表示します（相手の秘密カードは非公開で計算）',
      winProbNoteOff: '🔒 試合中は勝利確率を非表示にし、終了後の詳細リザルトで全ターンの勝率推移グラフを公開します',
      actionEvalOn: '⚡ 行動評価(+/-)モード：ON（行動ごとに勝率増減を表示）',
      actionEvalOff: '⚡ 行動評価(+/-)モード：OFF',
      actionEvalShortOn: '⚡ 行動評価(+/-)：ON',
      actionEvalShortOff: '⚡ 行動評価(+/-)：OFF',
      startNeedMore: '🎲 このマップでゲーム開始（3人以上必要）',
      startReady: '🎲 このマップでゲーム開始（{n}人）',
      guestWait: 'ホストがゲームを開始するのを待っています...',
      hostBadge: 'ホスト',
      removeBtn: '削除',
      // Header & Status
      turnPrefix: 'ターン',
      yourTurn: 'あなたの番',
      otherTurn: '{name}の番',
      statusVictory: '🏆 {name} 勝利',
      statusDiscard: '💥 {n}枚破棄',
      statusDiscardWait: '💥 破棄待ち',
      statusRobberMove: '🏴‍☠️ 盗賊移動',
      statusRobberSteal: '💰 1枚強奪',
      statusRoadBuild: '🛤️ 無料街道({n})',
      btnLuck: '🍀 運',
      btnLog: '📜 ログ',
      // Actions
      actRoll: '🎲 振る',
      actOrder: '🎲 順番',
      actRoad: '🛤️ 街道',
      costRoad: '木煉',
      actSettlement: '🏠 開拓',
      costSettlement: '木煉羊麦',
      actCity: '🏰 都市',
      costCity: '麦2鉄3',
      actBuyDev: '🃏 発展',
      costDev: '羊麦鉄',
      actBank: '⚓ 貿易',
      actTrade: '🤝 交渉',
      actUndo: '↩️ 取消',
      actEnd: '⏭️ 終了',
      // Resources
      resTotal: '計',
      res: {
        wood:   { name: '木材', short: '木' },
        brick:  { name: 'レンガ', short: '煉' },
        sheep:  { name: '羊毛', short: '羊' },
        wheat:  { name: '小麦', short: '麦' },
        ore:    { name: '鉄鉱石', short: '鉄' },
        desert: { name: '砂漠', short: '砂' },
      },
      // Player card
      vpUnit: '点',
      metaDev: '発展',
      metaKnight: '騎士',
      metaRoad: '最長',
      metaLuck: '運',
      metaStolen: '被奪',
      longestBadge: '🛣️最長+2',
      armyBadge: '⚔️最大+2',
      // Modals
      close: '閉じる',
      cancel: 'キャンセル',
      send: '送信',
      chatPh: 'チャットを入力...',
      logTitle: '📜 ログ・チャット',
      luckTitle: '🍀 リアルタイム運カウンター',
      helpTitle: '❓ ヘルプ（ルール ＆ 建設コスト表）',
      reviewBtn: '🧠 AI盤面振り返り',
      reviewBtnFull: '🧠 AI盤面振り返り＆LLM解説',
      resultBtn: '🏆 リザルト',
      nextGameBtn: '🗺️ 次へ',
      rematchBtn: '🔄 再戦',
      bankTitle: '⚓ 銀行 / 港 貿易',
      bankDesc: '所有している港のレート（3:1 / 2:1）が自動適用されます。',
      bankGive: '① 渡す資源（現在レート {r}:1）',
      bankWant: '② もらう資源（1枚）',
      bankExec: '貿易を実行する',
      tradeTitle: '🤝 プレイヤー間交渉を提案',
      tradeTarget: '宛先（誰に提案しますか？）',
      tradeAnyone: '👥 全員に提案',
      tradeGive: '① 自分が出す資源',
      tradeWant: '② 相手にもらう資源',
      tradeSend: '交渉を提案する',
      tradeAccept: '✅ 承諾する',
      tradeDecline: '❌ 断る',
      tradeCancel: '提案を取り消す',
      discardTitle: '💥 {name}が7を出しました！バースト破棄',
      discardSubmit: '選んだ {n} 枚を破棄する',
      stealTitle: '🏴‍☠️ 盗賊で資源を1枚奪う',
      stealHint: '👆 裏向きのカードから1枚クリックして引き抜いてください',
      stealRedo: '↩️ 盗賊の場所を置き直す',
      reviewTitle: '🧠 AI盤面振り返り ＆ LLM解説',
      llmBtn: '✨ LLMに解説させる（ワンタップ）',
      llmCopy: '📋 プロンプトコピー',
      llmKeyToggle: '⚙️ 自前のGemini APIキーを使う場合（任意）',
      llmLoading: '🤖 AI詳細分析中...',
      matchSummaryBtn: '🧠 試合全体をAI詳細分析する',
      matchSummaryTitle: '🧠 試合全体のAI総評',
      llmLangInstruction: '日本語で200〜300文字程度で分かりやすく解説してください。',
      llmMatchLangInstruction: '日本語で350〜450文字程度で、①試合全体の流れと勝因、②運(WPA)の影響、③対象プレイヤーへの次戦アドバイス、の3点で分かりやすく解説してください。',
      chartTapHint: '（グラフをタップで原因を確認）',
      chartStart: '開始',
      chartEnd: '決着 / 現在',
      helpHtml: `
        <h4 style="margin-bottom:4px">📋 建設コスト表</h4>
        <div><strong>🛤️ 街道（0点）</strong>：🌲木1 ＋ 🧱煉1</div>
        <div><strong>🏠 開拓地（1点）</strong>：🌲木1 ＋ 🧱煉1 ＋ 🐑羊1 ＋ 🌾麦1</div>
        <div><strong>🏰 都市（2点・生産2倍）</strong>：🌾麦2 ＋ ⛰️鉄3</div>
        <div><strong>🃏 発展カード</strong>：🐑羊1 ＋ 🌾麦1 ＋ ⛰️鉄1</div>
        <hr style="border-color:#2a4361;margin:8px 0" />
        <h4 style="margin-bottom:4px">📖 基本ルール</h4>
        <div>🏆 <strong>勝利条件</strong>：自分のターンに<strong>勝利点10点</strong>到達で勝利！</div>
        <div>🛣️ <strong>最長交易路（+2点）</strong>：連続した街道5本以上</div>
        <div>⚔️ <strong>最大騎士力（+2点）</strong>：騎士カード3枚以上使用</div>
        <div>🏴‍☠️ <strong>7が出たら</strong>：手札8枚以上の人は半分破棄（切り捨て）➔ 盗賊移動 ➔ 1枚強奪</div>
        <div>🃏 <strong>発展カード</strong>：サイコロ前でも使用可（購入ターンは不可／1ターン1枚まで）</div>
        <div>⚓ <strong>銀行貿易</strong>：同じ資源4枚➔好きな資源1枚（港があれば3:1 / 2:1）</div>`,
    },
    en: {
      appTitle: '🏝️ Online Catan',
      appSub: 'Real-time 6-digit room multiplayer with AI & Luck Counter',
      labelName: 'Your Name',
      phName: 'e.g. Alex',
      btnCreate: '🏠 Create Room',
      orDivider: 'OR',
      phCode: '6-digit Room Code',
      btnJoin: 'Join',
      feat1: '🎲 Full Official Rules',
      feat2: '🍀 WPA Luck & Win Prob',
      feat3: '🤖 Trained AI Bots',
      feat4: '🧠 AI Board Review & LLM',
      lobbyTitle: 'Room Code (6 digits)',
      btnCopy: 'Copy',
      lobbySub: 'Share this 6-digit code with friends to join (3–4 players)',
      mapPreview: '🗺️ Map Preview',
      centerDesertOn: '🏜️ Center Desert: ON',
      centerDesertOff: '🏜️ Center Desert: OFF',
      btnReroll: '🔀 Reroll',
      btnAddBot: '🤖 Add Bot',
      winProbOn: '📊 Live Win Prob: ON',
      winProbOff: '📊 Live Win Prob: OFF (Post-game)',
      winProbNoteOn: '📊 Live win probabilities & chart are shown during the match (imperfect info).',
      winProbNoteOff: '🔒 Win probabilities are hidden during the match and revealed in the final summary.',
      actionEvalOn: '⚡ Action Eval (+/-): ON (shows win% delta)',
      actionEvalOff: '⚡ Action Eval (+/-): OFF',
      actionEvalShortOn: '⚡ Action Eval (+/-): ON',
      actionEvalShortOff: '⚡ Action Eval (+/-): OFF',
      startNeedMore: '🎲 Start Game (Need 3+ players)',
      startReady: '🎲 Start Game ({n} players)',
      guestWait: 'Waiting for host to start the game...',
      hostBadge: 'Host',
      removeBtn: 'Remove',
      turnPrefix: 'Turn ',
      yourTurn: 'Your turn',
      otherTurn: "{name}'s turn",
      statusVictory: '🏆 {name} Wins!',
      statusDiscard: '💥 Discard {n}',
      statusDiscardWait: '💥 Discarding',
      statusRobberMove: '🏴‍☠️ Move Robber',
      statusRobberSteal: '💰 Steal 1',
      statusRoadBuild: '🛤️ Free Road({n})',
      btnLuck: '🍀 Luck',
      btnLog: '📜 Log',
      actRoll: '🎲 Roll',
      actOrder: '🎲 Order',
      actRoad: '🛤️ Road',
      costRoad: 'WdBr',
      actSettlement: '🏠 Settle',
      costSettlement: 'WdBrShWh',
      actCity: '🏰 City',
      costCity: '2Wh3Or',
      actBuyDev: '🃏 Dev',
      costDev: 'ShWhOr',
      actBank: '⚓ Bank',
      actTrade: '🤝 Trade',
      actUndo: '↩️ Undo',
      actEnd: '⏭️ End',
      resTotal: 'All',
      res: {
        wood:   { name: 'Wood', short: 'Wd' },
        brick:  { name: 'Brick', short: 'Br' },
        sheep:  { name: 'Sheep', short: 'Sh' },
        wheat:  { name: 'Wheat', short: 'Wh' },
        ore:    { name: 'Ore', short: 'Or' },
        desert: { name: 'Desert', short: 'Ds' },
      },
      vpUnit: 'VP',
      metaDev: 'Dev',
      metaKnight: 'Knt',
      metaRoad: 'Rd',
      metaLuck: 'Luck',
      metaStolen: 'Lost',
      longestBadge: '🛣️Road+2',
      armyBadge: '⚔️Army+2',
      close: 'Close',
      cancel: 'Cancel',
      send: 'Send',
      chatPh: 'Type a message...',
      logTitle: '📜 Game Log & Chat',
      luckTitle: '🍀 Real-time Luck Counter',
      helpTitle: '❓ Help (Rules & Building Costs)',
      reviewBtn: '🧠 AI Review',
      reviewBtnFull: '🧠 AI Board Review & LLM',
      resultBtn: '🏆 Result',
      nextGameBtn: '🗺️ Lobby',
      rematchBtn: '🔄 Rematch',
      bankTitle: '⚓ Bank / Harbor Trade',
      bankDesc: 'Your harbor rates (3:1 / 2:1) apply automatically.',
      bankGive: '1. Give Resource (Rate {r}:1)',
      bankWant: '2. Receive Resource (1)',
      bankExec: 'Execute Trade',
      tradeTitle: '🤝 Propose Player Trade',
      tradeTarget: 'Recipient',
      tradeAnyone: '👥 Anyone',
      tradeGive: '1. You Offer',
      tradeWant: '2. You Request',
      tradeSend: 'Send Offer',
      tradeAccept: '✅ Accept',
      tradeDecline: '❌ Decline',
      tradeCancel: 'Cancel Offer',
      discardTitle: '💥 {name} rolled a 7! Discard cards',
      discardSubmit: 'Discard {n} cards',
      stealTitle: '🏴‍☠️ Steal 1 Resource Card',
      stealHint: '👆 Tap a face-down card to steal',
      stealRedo: '↩️ Reposition Robber',
      reviewTitle: '🧠 AI Board Review & LLM Analysis',
      llmBtn: '✨ Ask LLM (1-Tap)',
      llmCopy: '📋 Copy Prompt',
      llmKeyToggle: '⚙️ Use custom Gemini API Key (optional)',
      llmLoading: '🤖 Running AI Deep Analysis...',
      matchSummaryBtn: '🧠 Run AI Full-Match Analysis',
      matchSummaryTitle: '🧠 AI Full-Match Review',
      llmLangInstruction: 'Respond in clear, concise English (around 120-180 words).',
      llmMatchLangInstruction: 'Respond in clear English (around 180-240 words) covering: 1) Match flow & key winning factor, 2) Impact of Luck (WPA), 3) Specific advice for the player next game.',
      chartTapHint: '(Tap graph to inspect cause)',
      chartStart: 'Start',
      chartEnd: 'End / Now',
      helpHtml: `
        <h4 style="margin-bottom:4px">📋 Building Costs</h4>
        <div><strong>🛤️ Road (0 VP)</strong>: 🌲1 Wood + 🧱1 Brick</div>
        <div><strong>🏠 Settlement (1 VP)</strong>: 🌲1 Wood + 🧱1 Brick + 🐑1 Sheep + 🌾1 Wheat</div>
        <div><strong>🏰 City (2 VP, 2x yield)</strong>: 🌾2 Wheat + ⛰️3 Ore</div>
        <div><strong>🃏 Dev Card</strong>: 🐑1 Sheep + 🌾1 Wheat + ⛰️1 Ore</div>
        <hr style="border-color:#2a4361;margin:8px 0" />
        <h4 style="margin-bottom:4px">📖 Core Rules</h4>
        <div>🏆 <strong>Victory</strong>: Reach <strong>10 VP</strong> on your turn!</div>
        <div>🛣️ <strong>Longest Road (+2 VP)</strong>: 5+ connected roads</div>
        <div>⚔️ <strong>Largest Army (+2 VP)</strong>: 3+ Knight cards played</div>
        <div>🏴‍☠️ <strong>On a 7</strong>: Players with 8+ cards discard half ➔ Move Robber ➔ Steal 1 card</div>
        <div>🃏 <strong>Dev Cards</strong>: Playable before/after rolling (not on the turn bought; 1 per turn)</div>
        <div>⚓ <strong>Bank Trade</strong>: 4 same cards ➔ 1 any card (3:1 or 2:1 with harbors)</div>`,
    },
    es: {
      appTitle: '🏝️ Catán Online',
      appSub: 'Partidas en tiempo real con código de 6 dígitos, IA y Contador de Suerte',
      labelName: 'Tu nombre',
      phName: 'Ej: Mateo',
      btnCreate: '🏠 Crear sala',
      orDivider: 'O',
      phCode: 'Código de 6 dígitos',
      btnJoin: 'Unirse',
      feat1: '🎲 Reglas oficiales completas',
      feat2: '🍀 Suerte WPA y Prob. de Victoria',
      feat3: '🤖 Bots con IA entrenada',
      feat4: '🧠 Análisis de tablero y LLM',
      lobbyTitle: 'Código de sala (6 dígitos)',
      btnCopy: 'Copiar',
      lobbySub: 'Comparte este código de 6 dígitos con tus amigos (3–4 jugadores)',
      mapPreview: '🗺️ Vista previa del mapa',
      centerDesertOn: '🏜️ Desierto al centro: SÍ',
      centerDesertOff: '🏜️ Desierto al centro: NO',
      btnReroll: '🔀 Nuevo mapa',
      btnAddBot: '🤖 Añadir Bot',
      winProbOn: '📊 Prob. en vivo: SÍ',
      winProbOff: '📊 Prob. en vivo: NO (Al final)',
      winProbNoteOn: '📊 Muestra probabilidades y gráfica en vivo durante la partida (información imperfecta).',
      winProbNoteOff: '🔒 Las probabilidades se ocultan durante la partida y se revelan al finalizar.',
      actionEvalOn: '⚡ Eval. de jugada (+/-): SÍ',
      actionEvalOff: '⚡ Eval. de jugada (+/-): NO',
      actionEvalShortOn: '⚡ Eval. (+/-): SÍ',
      actionEvalShortOff: '⚡ Eval. (+/-): NO',
      startNeedMore: '🎲 Empezar (mín. 3 jugadores)',
      startReady: '🎲 Empezar partida ({n} jug.)',
      guestWait: 'Esperando a que el anfitrión inicie la partida...',
      hostBadge: 'Anfitrión',
      removeBtn: 'Quitar',
      turnPrefix: 'Turno ',
      yourTurn: 'Tu turno',
      otherTurn: 'Turno de {name}',
      statusVictory: '🏆 ¡Gana {name}!',
      statusDiscard: '💥 Descarta {n}',
      statusDiscardWait: '💥 Descartando',
      statusRobberMove: '🏴‍☠️ Mover ladrón',
      statusRobberSteal: '💰 Robar 1',
      statusRoadBuild: '🛤️ Camino({n})',
      btnLuck: '🍀 Suerte',
      btnLog: '📜 Reg.',
      actRoll: '🎲 Tirar',
      actOrder: '🎲 Orden',
      actRoad: '🛤️ Camino',
      costRoad: 'MaLa',
      actSettlement: '🏠 Poblado',
      costSettlement: 'MaLaOvTr',
      actCity: '🏰 Ciudad',
      costCity: '2Tr3Mi',
      actBuyDev: '🃏 Desarr.',
      costDev: 'OvTrMi',
      actBank: '⚓ Banco',
      actTrade: '🤝 Oferta',
      actUndo: '↩️ Deshac.',
      actEnd: '⏭️ Fin',
      resTotal: 'Tot',
      res: {
        wood:   { name: 'Madera', short: 'Ma' },
        brick:  { name: 'Ladrillo', short: 'La' },
        sheep:  { name: 'Oveja', short: 'Ov' },
        wheat:  { name: 'Trigo', short: 'Tr' },
        ore:    { name: 'Mineral', short: 'Mi' },
        desert: { name: 'Desierto', short: 'De' },
      },
      vpUnit: 'PV',
      metaDev: 'Des',
      metaKnight: 'Cab',
      metaRoad: 'Cam',
      metaLuck: 'Suerte',
      metaStolen: 'Rob.',
      longestBadge: '🛣️Ruta+2',
      armyBadge: '⚔️Ejérc+2',
      close: 'Cerrar',
      cancel: 'Cancelar',
      send: 'Enviar',
      chatPh: 'Escribe un mensaje...',
      logTitle: '📜 Registro y Chat',
      luckTitle: '🍀 Contador de Suerte en vivo',
      helpTitle: '❓ Ayuda (Reglas y Costes)',
      reviewBtn: '🧠 Análisis IA',
      reviewBtnFull: '🧠 Análisis de tablero y LLM',
      resultBtn: '🏆 Resultado',
      nextGameBtn: '🗺️ Sala',
      rematchBtn: '🔄 Revancha',
      bankTitle: '⚓ Comercio con Banco / Puerto',
      bankDesc: 'Tus puertos (3:1 / 2:1) se aplican automáticamente.',
      bankGive: '1. Recurso a entregar (tasa {r}:1)',
      bankWant: '2. Recurso a recibir (1)',
      bankExec: 'Comerciar',
      tradeTitle: '🤝 Proponer intercambio',
      tradeTarget: 'Destinatario',
      tradeAnyone: '👥 A todos',
      tradeGive: '1. Ofreces',
      tradeWant: '2. Pides',
      tradeSend: 'Enviar oferta',
      tradeAccept: '✅ Aceptar',
      tradeDecline: '❌ Rechazar',
      tradeCancel: 'Cancelar oferta',
      discardTitle: '💥 ¡{name} sacó un 7! Descarta cartas',
      discardSubmit: 'Descartar {n} cartas',
      stealTitle: '🏴‍☠️ Robar 1 carta de recurso',
      stealHint: '👆 Toca una carta boca abajo para robar',
      stealRedo: '↩️ Reubicar ladrón',
      reviewTitle: '🧠 Análisis de tablero IA y LLM',
      llmBtn: '✨ Explicar con LLM (1 toque)',
      llmCopy: '📋 Copiar prompt',
      llmKeyToggle: '⚙️ Usar tu propia clave Gemini API (opcional)',
      llmLoading: '🤖 Ejecutando análisis profundo IA...',
      matchSummaryBtn: '🧠 Análisis IA de toda la partida',
      matchSummaryTitle: '🧠 Resumen IA de la partida',
      llmLangInstruction: 'Responde en español claro y natural (aprox. 120-180 palabras).',
      llmMatchLangInstruction: 'Responde en español claro (aprox. 180-240 palabras) cubriendo: 1) Desarrollo y clave de la victoria, 2) Impacto de la suerte (WPA), 3) Consejos concretos para la próxima partida.',
      chartTapHint: '(Toca la gráfica para ver la causa)',
      chartStart: 'Inicio',
      chartEnd: 'Final / Ahora',
      helpHtml: `
        <h4 style="margin-bottom:4px">📋 Costes de construcción</h4>
        <div><strong>🛤️ Camino (0 PV)</strong>: 🌲1 Madera + 🧱1 Ladrillo</div>
        <div><strong>🏠 Poblado (1 PV)</strong>: 🌲1 Madera + 🧱1 Ladrillo + 🐑1 Oveja + 🌾1 Trigo</div>
        <div><strong>🏰 Ciudad (2 PV, doble prod.)</strong>: 🌾2 Trigo + ⛰️3 Mineral</div>
        <div><strong>🃏 Carta de Desarrollo</strong>: 🐑1 Oveja + 🌾1 Trigo + ⛰️1 Mineral</div>
        <hr style="border-color:#2a4361;margin:8px 0" />
        <h4 style="margin-bottom:4px">📖 Reglas básicas</h4>
        <div>🏆 <strong>Victoria</strong>: ¡Llega a <strong>10 PV</strong> en tu turno!</div>
        <div>🛣️ <strong>Gran Ruta Comercial (+2 PV)</strong>: 5+ caminos seguidos</div>
        <div>⚔️ <strong>Gran Ejército (+2 PV)</strong>: 3+ cartas de Caballero jugadas</div>
        <div>🏴‍☠️ <strong>Si sale 7</strong>: Quien tenga 8+ cartas descarta la mitad ➔ Mover ladrón ➔ Robar 1 carta</div>
        <div>🃏 <strong>Desarrollo</strong>: Se puede jugar antes o después de tirar (no en el mismo turno de compra; 1 por turno)</div>
        <div>⚓ <strong>Banco</strong>: 4 iguales ➔ 1 a elección (3:1 o 2:1 con puertos)</div>`,
    },
  };

  let currentLang = localStorage.getItem('catan_lang') || 'ja';
  if (!DICT[currentLang]) currentLang = 'ja';

  function t(key, vars = null) {
    const pack = DICT[currentLang] || DICT.ja;
    let val = pack[key] !== undefined ? pack[key] : (DICT.ja[key] !== undefined ? DICT.ja[key] : key);
    if (vars && typeof val === 'string') {
      for (const [k, v] of Object.entries(vars)) {
        val = val.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
      }
    }
    return val;
  }

  function resMeta(r) {
    const pack = DICT[currentLang] || DICT.ja;
    return pack.res[r] || DICT.ja.res[r] || { name: r, short: r };
  }

  function setLang(lang) {
    if (!DICT[lang]) return;
    currentLang = lang;
    localStorage.setItem('catan_lang', lang);
    document.documentElement.lang = lang;
  }

  function getLang() {
    return currentLang;
  }

  global.CatanI18n = { t, resMeta, setLang, getLang, DICT };
})(window);
