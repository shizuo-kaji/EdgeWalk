(function (global) {
  'use strict';

  var GT = (global.GraphTake = global.GraphTake || {});
  var STORAGE_LANG_KEY = 'graphtake_lang_v1';

  var dicts = {
    ja: {
      'page.title': '辺取り散歩 — 一筆書きとグラフ理論の対戦ゲーム',
      'brand.title': '辺取り散歩',
      'brand.subtitle': '一筆書きとグラフ理論の対戦ゲーム',

      'nav.modeAria': 'モード切替',
      'nav.play': '対局',
      'nav.puzzle': '詰めパズル',
      'nav.editor': '盤面をつくる',
      'nav.langAria': '言語切替',
      'nav.selectorAria': '盤面・パズル選択',
      'nav.boardAria': '盤面',
      'nav.svgAria': 'グラフの盤面',
      'nav.sideAria': '設定と観察ツール',

      'metric.moves': '手数',
      'metric.remaining': '残りの辺',
      'metric.odds': '奇点',

      'status.puzzleSolved': 'クリアしました',
      'status.puzzleLost': '行き止まりに入りました',
      'status.puzzlePrompt': '先手の番です（目標 {moves}手）',
      'status.puzzlePromptAttempts': '先手の番です（目標 {moves}手・{n}回目）',
      'status.puzzleProgress': 'クリア {done} / {total}',
      'status.puzzleClearSolo': '自力クリア（★）。{msg}',
      'status.puzzleClearWithHint': 'クリア。{msg}',
      'status.puzzleLostMsg': '行き止まりに入りました（{n}回目）。「一手戻す」か「やり直す」で別の道を試してみてください。',
      'status.puzzleRetry': 'やり直す',
      'status.puzzleOpenHint1': 'ヒント1を見る',
      'hints.h3Puzzle': '答えと解説',
      'status.winnerP1': '先手（赤茶）の勝ちです',
      'status.winnerP2': '後手（青緑）の勝ちです',
      'status.replaying': '再生中（{ply}手目の局面）',
      'status.cpuThinking': 'コンピュータが考えています…',
      'status.turnHumanP1': '先手（赤茶）の番です',
      'status.turnHumanP2': '後手（青緑）の番です',
      'status.turnYouP1': '先手・あなたの番です',
      'status.turnYouP2': '後手・あなたの番です',

      'notice.predictPrompt': '最後に行き止まりになりそうな点を一つ選んでみてください（そのまま辺をクリックして始めても構いません）。',
      'notice.close': '閉じる',
      'notice.puzzleCorrect': '正解です。{msg}',
      'notice.continueFromPuzzle': 'この局面から続けて遊ぶ',
      'notice.nextPuzzle': '次のパズルへ',
      'notice.retryPick': 'もう一度選ぶ',
      'notice.predicted': '予想：最後に行き止まりになるのは「{label}」',
      'notice.cancel': '取り消し',
      'notice.defaultWrong': 'その手だと相手に主導権を譲ってしまいます。別の辺を試してみてください。',

      'editor.title': '盤面をつくる',
      'editor.badge': '自由編集',
      'editor.desc': '最大16点・22辺まで自由に作成できます。作った盤面は URL で共有できます。',
      'editor.toolsAria': '編集ツール',
      'editor.toolNode': '点を置く・動かす',
      'editor.toolEdge': '辺をつなぐ',
      'editor.toolStart': '★ スタート',
      'editor.toolDelete': '削除',
      'editor.namePlaceholder': '盤面の名前（例：私のグラフ）',
      'editor.nameAria': '盤面の名前',
      'editor.snap': '格子に合わせる',
      'editor.presetEmpty': '空白',
      'editor.presetTriangle': '三角形',
      'editor.presetGrid': '四角格子',
      'editor.presetRule': '例題を読み込む',
      'editor.shareUrl': '共有URLをコピー',
      'editor.playCustom': 'この盤面で遊ぶ',
      'editor.defaultTitle': '私のグラフ',
      'editor.presetTitleEmpty': '新しい盤面',
      'editor.presetTitleTriangle': '三角形',
      'editor.presetTitleGrid': '四角格子',
      'editor.presetTitleRule': '例題のアレンジ',
      'editor.customDesc': '自分で作ったグラフの盤面です。',
      'editor.customConcept': '自作盤面',
      'editor.customHint1': '「次数・奇点」レンズをオンにして、奇数本の辺を持つ点を探してみましょう。',
      'editor.customHint2': 'すべての辺が2色に分かれるか（二部グラフか）、「橋」があるかを確かめてみましょう。',
      'editor.customHint3': '対局後の振り返りで、最初の盤面が先手有利か後手有利かを確かめてみてください。',
      'editor.edgeRemoved': '辺を取り除きました。',
      'editor.edgeLimit': '辺は最大{max}本までです。',
      'editor.edgeAdded': '辺をつなぎました。',
      'editor.errMinNodes': '点を2つ以上置いてください。',
      'editor.errMinEdges': '辺を1本以上つないでください。',
      'editor.errDisconnected': 'すべての点を辺でつないでください。',
      'editor.urlCopied': '共有URLをコピーしました。',
      'editor.urlFallback': 'URLバーのリンクをそのまま共有できます。',
      'editor.nodeLimit': '点は最大16個までです。',
      'editor.nodeAdded': '点「{label}」を置きました。',
      'editor.pickEdgeTarget': 'つなぐ先の点を選んでください。',
      'editor.startChanged': 'スタート地点を変更しました。',
      'editor.keepOneNode': '点は少なくとも1つ残してください。',
      'editor.nodeRemoved': '点を取り除きました。',

      'legend.unused': '未通行',
      'legend.p1': '先手（1本印）',
      'legend.p2': '後手（2本印）',
      'legend.deadEnd': '行き止まり候補',
      'legend.bridge': '橋（戻れない辺）',
      'legend.hint': '辺か隣の点をクリックして進めます',

      'ctrl.undo': '一手戻す',
      'ctrl.undoTitle': '一手戻す (Z)',
      'ctrl.reset': 'はじめから',
      'ctrl.resetTitle': 'はじめから (R)',
      'ctrl.predict': '行き止まりを予想',
      'ctrl.evalToggle': '評価を表示',
      'ctrl.soundOn': '音：オン',
      'ctrl.soundOff': '音：オフ',

      'review.heading': '対局のふり返り',
      'review.winP1': '先手（赤茶）の勝ち',
      'review.winP2': '後手（青緑）の勝ち',
      'review.subtitle': '{moves}手・終点 {end}',
      'review.predHit': '予想的中：最後に行き止まりになった点は、予想どおり「{end}」でした。',
      'review.predMiss': '予想との比較：予想は「{pred}」でしたが、実際に行き止まりになったのは「{end}」でした。',
      'review.ruleMisere': '行き止まり負け',
      'review.ruleNormal': '動けなくなったら負け',
      'review.p1': '先手（赤茶）',
      'review.p2': '後手（青緑）',
      'review.p1Short': '先手',
      'review.p2Short': '後手',
      'review.theoryExact': '理論上の見通し（{rule}）：はじめから最善を尽くすと、{favored}に勝ち筋がある盤面です。',
      'review.theoryPartial': 'この盤面は辺が多いため、完全な読み切りではなく途中までの解析を表示しています。',
      'review.turningPoint': '分岐点：{ply}手目（{who}・{from}→{to}）。ここでは {better} へ進むと勝ち筋が残っていました。',
      'review.noTurningPoint': '大きな分岐点はなく、最初から優勢だった側がそのまま流れを保った対局でした。',
      'review.prevAria': '一手前',
      'review.nextAria': '一手後',
      'review.sliderAria': '手順の再生位置',
      'review.scrubberLabel': '{curr} / {max} 手目',
      'review.logAria': '棋譜',
      'review.startPill': '開始',
      'review.jump': '分岐点を見る',
      'review.retry': 'もう一度遊ぶ',
      'review.nextStage': '次の盤面へ',
      'review.listSep': '・',

      'settings.heading': '対局の設定',
      'settings.opponent': '対戦相手',
      'settings.cpu': 'コンピュータ',
      'settings.human': 'ふたりで',
      'settings.side': 'あなたの番手',
      'settings.sideP1': '先手（赤茶）',
      'settings.sideP2': '後手（青緑）',
      'settings.diff': 'コンピュータの強さ',
      'settings.diffGentle': '初級',
      'settings.diffSteady': '中級',
      'settings.diffExact': '最強',
      'settings.rule': '勝敗ルール',
      'settings.ruleMisere': '行き止まりに入ったら負け（原図）',
      'settings.ruleNormal': '動けなくなったら負け',

      'lenses.heading': '観察レンズ',
      'lenses.degrees': '次数・奇点',
      'lenses.degreesNote': '残りの辺数',
      'lenses.deadEnd': '行き止まり候補',
      'lenses.deadEndNote': 'パリティ',
      'lenses.bridges': '橋',
      'lenses.bridgesNote': '戻れない辺',
      'lenses.bipartite': '二色（二部グラフ）',
      'lenses.bipartiteCheck': '確認',
      'lenses.bipartiteYes': '二部',
      'lenses.bipartiteNo': '奇閉路あり',
      'lenses.moveNumbers': '手番の数字',
      'lenses.moveNumbersNote': '通った順',

      'diag.heading': '盤面のようす',
      'diag.ve': '点 / 辺',
      'diag.odds': '奇点の数',
      'diag.bip': '二部グラフ',
      'diag.yes': 'はい',
      'diag.no': 'いいえ',
      'diag.bridges': '橋の本数',
      'diag.solverLabel': '理論上の見通し',
      'diag.solverAfterPlay': '対局後に表示します',
      'diag.solverAfterPuzzle': '解答後に表示します',
      'diag.solverNeedMore': '点と辺を追加してください',
      'diag.solverDisconnected': 'すべての点がつながっていません',
      'diag.solverTooMany': '辺が多いため解析を省略しています',
      'diag.solverP1': '先手（赤茶）に勝ち筋',
      'diag.solverP2': '後手（青緑）に勝ち筋',
      'diag.solverComplex': '複雑な盤面（遊びながら確認できます）',
      'diag.solverPartial': '途中解析',

      'hints.heading': 'ヒントと数学',
      'hints.aria': 'ヒントの段階',
      'hints.h1': 'ヒント1',
      'hints.h2': 'ヒント2',
      'hints.h3': '数学のしくみ',
      'hints.default': '行き詰まったときや、理由を確かめたいときに開いてみてください。',
      'hints.puzzleH1': 'まずは「次数・奇点」や「橋」レンズをオンにして、残りの形をよく観察してみましょう。',
      'hints.puzzleH2': '選択肢は3つです。それぞれに進んだ直後、相手がどの点を選べるかを1〜2手だけ追ってみましょう。',

      'rules.heading': '遊びかた',
      'rules.r1': 'スタート（★）から、交代で辺に沿って駒を1本進めます。',
      'rules.r2': '一度通った辺には印がつき、二度と通れません。',
      'rules.r3': '行き止まりに入り込んだ人が負けです（設定で変更できます）。',

      'footer.left': '辺取り散歩 — グラフ理論の対戦ゲーム',
      'footer.right': 'キーボード：Z 一手戻す / R はじめから',

      'svg.bridgeTag': '橋',
      'svg.predictTag': '予想',
      'strip.puzzleItem': '{order}. {title}（{difficulty}）'
    },

    en: {
      'page.title': 'Edge Walk — A Graph Theory Trail Game',
      'brand.title': 'Edge Walk',
      'brand.subtitle': 'A Graph Theory Trail Game',

      'nav.modeAria': 'Mode switcher',
      'nav.play': 'Play',
      'nav.puzzle': 'Puzzles',
      'nav.editor': 'Build',
      'nav.langAria': 'Language switcher',
      'nav.selectorAria': 'Select board or puzzle',
      'nav.boardAria': 'Game board',
      'nav.svgAria': 'Graph board',
      'nav.sideAria': 'Settings and observation tools',

      'metric.moves': 'Moves',
      'metric.remaining': 'Edges left',
      'metric.odds': 'Odd vertices',

      'status.puzzleSolved': 'Cleared',
      'status.puzzleLost': 'Dead end reached',
      'status.puzzlePrompt': 'Your turn (goal: {moves} move(s))',
      'status.puzzlePromptAttempts': 'Your turn (goal: {moves} move(s) · try {n})',
      'status.puzzleProgress': 'Solved {done} / {total}',
      'status.puzzleClearSolo': 'Cleared solo (★). {msg}',
      'status.puzzleClearWithHint': 'Cleared. {msg}',
      'status.puzzleLostMsg': 'You reached a dead end (try {n}). Use Undo or Retry to explore another route.',
      'status.puzzleRetry': 'Retry',
      'status.puzzleOpenHint1': 'Show Hint 1',
      'hints.h3Puzzle': 'Answer & Why',
      'status.winnerP1': 'Player 1 (terracotta) wins',
      'status.winnerP2': 'Player 2 (teal) wins',
      'status.replaying': 'Replay (after move {ply})',
      'status.cpuThinking': 'Computer is thinking…',
      'status.turnHumanP1': 'Player 1 (terracotta) to move',
      'status.turnHumanP2': 'Player 2 (teal) to move',
      'status.turnYouP1': 'Your turn (Player 1)',
      'status.turnYouP2': 'Your turn (Player 2)',

      'notice.predictPrompt': 'Pick a vertex you think will become the final dead end (or click an edge to start right away).',
      'notice.close': 'Close',
      'notice.puzzleCorrect': 'Correct. {msg}',
      'notice.continueFromPuzzle': 'Play on from here',
      'notice.nextPuzzle': 'Next puzzle',
      'notice.retryPick': 'Try again',
      'notice.predicted': 'Prediction: final dead end at “{label}”',
      'notice.cancel': 'Clear',
      'notice.defaultWrong': 'That move gives the initiative away. Try another edge.',

      'editor.title': 'Build a Board',
      'editor.badge': 'Custom editor',
      'editor.desc': 'Create a connected graph with up to 16 vertices and 22 edges, then share it by URL.',
      'editor.toolsAria': 'Editor tools',
      'editor.toolNode': 'Add / Move vertex',
      'editor.toolEdge': 'Connect edge',
      'editor.toolStart': '★ Start',
      'editor.toolDelete': 'Delete',
      'editor.namePlaceholder': 'Board title (e.g. My Graph)',
      'editor.nameAria': 'Board title',
      'editor.snap': 'Snap to grid',
      'editor.presetEmpty': 'Blank',
      'editor.presetTriangle': 'Triangle',
      'editor.presetGrid': 'Grid',
      'editor.presetRule': 'Load example',
      'editor.shareUrl': 'Copy share URL',
      'editor.playCustom': 'Play this board',
      'editor.defaultTitle': 'My Graph',
      'editor.presetTitleEmpty': 'New Board',
      'editor.presetTitleTriangle': 'Triangle',
      'editor.presetTitleGrid': 'Square Grid',
      'editor.presetTitleRule': 'Example Variant',
      'editor.customDesc': 'A custom graph created in the editor.',
      'editor.customConcept': 'Custom board',
      'editor.customHint1': 'Turn on the “Degrees & odd” lens to find vertices with an odd number of edges.',
      'editor.customHint2': 'Check whether the graph is bipartite or has any bridges (cut-edges).',
      'editor.customHint3': 'Review the finished game to see whether Player 1 or Player 2 has a winning line.',
      'editor.edgeRemoved': 'Edge removed.',
      'editor.edgeLimit': 'Up to {max} edges are allowed.',
      'editor.edgeAdded': 'Edge connected.',
      'editor.errMinNodes': 'Please place at least 2 vertices.',
      'editor.errMinEdges': 'Please connect at least 1 edge.',
      'editor.errDisconnected': 'Please connect all vertices into one component.',
      'editor.urlCopied': 'Share URL copied to clipboard.',
      'editor.urlFallback': 'You can share the link shown in the address bar.',
      'editor.nodeLimit': 'Up to 16 vertices are allowed.',
      'editor.nodeAdded': 'Placed vertex “{label}”.',
      'editor.pickEdgeTarget': 'Choose a second vertex to connect.',
      'editor.startChanged': 'Start vertex updated.',
      'editor.keepOneNode': 'Keep at least one vertex on the board.',
      'editor.nodeRemoved': 'Vertex removed.',

      'legend.unused': 'Unused',
      'legend.p1': 'P1 (1 mark)',
      'legend.p2': 'P2 (2 marks)',
      'legend.deadEnd': 'Dead-end candidate',
      'legend.bridge': 'Bridge (no return)',
      'legend.hint': 'Click an edge or adjacent vertex to move',

      'ctrl.undo': 'Undo',
      'ctrl.undoTitle': 'Undo (Z)',
      'ctrl.reset': 'Reset',
      'ctrl.resetTitle': 'Reset (R)',
      'ctrl.predict': 'Predict dead end',
      'ctrl.evalToggle': 'Show eval',
      'ctrl.soundOn': 'Sound: On',
      'ctrl.soundOff': 'Sound: Off',

      'review.heading': 'Game Review',
      'review.winP1': 'Player 1 (terracotta) wins',
      'review.winP2': 'Player 2 (teal) wins',
      'review.subtitle': '{moves} moves · ended at {end}',
      'review.predHit': 'Prediction matched: the final dead end was indeed “{end}”.',
      'review.predMiss': 'Prediction check: you picked “{pred}”, and the game ended at “{end}”.',
      'review.ruleMisere': 'entering a dead end loses',
      'review.ruleNormal': 'having no legal move loses',
      'review.p1': 'Player 1 (terracotta)',
      'review.p2': 'Player 2 (teal)',
      'review.p1Short': 'Player 1',
      'review.p2Short': 'Player 2',
      'review.theoryExact': 'Theoretical outlook ({rule}): with best play from the start, {favored} has a winning strategy.',
      'review.theoryPartial': 'This board has too many edges for a full exact solve, so a partial analysis is shown.',
      'review.turningPoint': 'Turning point: move {ply} ({who}, {from}→{to}). Moving to {better} would have kept a winning line.',
      'review.noTurningPoint': 'No decisive turning point occurred—the side favored from the start held the advantage throughout.',
      'review.prevAria': 'Previous move',
      'review.nextAria': 'Next move',
      'review.sliderAria': 'Replay position',
      'review.scrubberLabel': '{curr} / {max}',
      'review.logAria': 'Move list',
      'review.startPill': 'Start',
      'review.jump': 'Jump to turning point',
      'review.retry': 'Play again',
      'review.nextStage': 'Next board',
      'review.listSep': ' or ',

      'settings.heading': 'Settings',
      'settings.opponent': 'Opponent',
      'settings.cpu': 'Computer',
      'settings.human': '2 Players',
      'settings.side': 'Your side',
      'settings.sideP1': 'First (terracotta)',
      'settings.sideP2': 'Second (teal)',
      'settings.diff': 'Computer strength',
      'settings.diffGentle': 'Easy',
      'settings.diffSteady': 'Medium',
      'settings.diffExact': 'Exact',
      'settings.rule': 'Win rule',
      'settings.ruleMisere': 'Entering a dead end loses (original)',
      'settings.ruleNormal': 'No legal move loses',

      'lenses.heading': 'Observation Lenses',
      'lenses.degrees': 'Degrees & odd',
      'lenses.degreesNote': 'Remaining',
      'lenses.deadEnd': 'Dead-end candidates',
      'lenses.deadEndNote': 'Parity',
      'lenses.bridges': 'Bridges',
      'lenses.bridgesNote': 'No return',
      'lenses.bipartite': 'Two-color (bipartite)',
      'lenses.bipartiteCheck': 'Check',
      'lenses.bipartiteYes': 'Bipartite',
      'lenses.bipartiteNo': 'Odd cycle',
      'lenses.moveNumbers': 'Move numbers',
      'lenses.moveNumbersNote': 'Order',

      'diag.heading': 'Board Info',
      'diag.ve': 'Vertices / Edges',
      'diag.odds': 'Odd vertices',
      'diag.bip': 'Bipartite',
      'diag.yes': 'Yes',
      'diag.no': 'No',
      'diag.bridges': 'Bridges',
      'diag.solverLabel': 'Theoretical outlook',
      'diag.solverAfterPlay': 'Shown after the game',
      'diag.solverAfterPuzzle': 'Shown after solving',
      'diag.solverNeedMore': 'Add vertices and edges',
      'diag.solverDisconnected': 'Not all vertices are connected',
      'diag.solverTooMany': 'Too many edges for full solve',
      'diag.solverP1': 'Player 1 can force a win',
      'diag.solverP2': 'Player 2 can force a win',
      'diag.solverComplex': 'Complex board (explore by playing)',
      'diag.solverPartial': 'Partial search',

      'hints.heading': 'Hints & Math',
      'hints.aria': 'Hint levels',
      'hints.h1': 'Hint 1',
      'hints.h2': 'Hint 2',
      'hints.h3': 'Why it works',
      'hints.default': 'Open these when you want a hint or the graph-theory explanation.',
      'hints.puzzleH1': 'Turn on “Degrees & odd” or “Bridges” to look closely at what remains.',
      'hints.puzzleH2': 'There are 3 choices. Trace one or two replies after each move to see what your opponent can do.',

      'rules.heading': 'How to Play',
      'rules.r1': 'Starting from ★, take turns moving the token along one edge.',
      'rules.r2': 'Once crossed, an edge is marked and cannot be used again.',
      'rules.r3': 'The player who enters a dead end loses (adjustable in Settings).',

      'footer.left': 'Edge Walk — Graph theory trail game',
      'footer.right': 'Keys: Z Undo / R Reset',

      'svg.bridgeTag': 'Bridge',
      'svg.predictTag': 'Guess',
      'strip.puzzleItem': '{order}. {title} ({difficulty})'
    }
  };

  function detectInitialLang() {
    try {
      var params = new URLSearchParams(global.location.search || '');
      var q = params.get('lang');
      if (q === 'en' || q === 'ja') return q;
    } catch (e) { /* ignore */ }
    try {
      var saved = global.localStorage && global.localStorage.getItem(STORAGE_LANG_KEY);
      if (saved === 'en' || saved === 'ja') return saved;
    } catch (e) { /* ignore */ }
    return 'ja';
  }

  var currentLang = detectInitialLang();

  function interpolate(str, vars) {
    if (!vars) return str;
    return str.replace(/\{(\w+)\}/g, function (_, k) {
      return vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : '';
    });
  }

  function t(key, vars, langOverride) {
    var lang = langOverride || currentLang;
    var table = dicts[lang] || dicts.ja;
    var val = table[key];
    if (val === undefined) val = dicts.ja[key];
    if (val === undefined) return key;
    return interpolate(val, vars);
  }

  function setLang(lang) {
    if (lang !== 'ja' && lang !== 'en') return currentLang;
    currentLang = lang;
    try {
      if (global.localStorage) global.localStorage.setItem(STORAGE_LANG_KEY, lang);
    } catch (e) { /* ignore */ }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
      document.title = t('page.title');
    }
    return currentLang;
  }

  function applyDom(lang) {
    if (typeof document === 'undefined') return;
    var useLang = lang || currentLang;
    document.documentElement.lang = useLang;
    document.title = t('page.title', null, useLang);

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      el.textContent = t(key, null, useLang);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-placeholder');
      el.setAttribute('placeholder', t(key, null, useLang));
    });
    document.querySelectorAll('[data-i18n-title]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-title');
      el.setAttribute('title', t(key, null, useLang));
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-aria');
      el.setAttribute('aria-label', t(key, null, useLang));
    });
    document.querySelectorAll('[data-lang]').forEach(function (btn) {
      var active = btn.getAttribute('data-lang') === useLang;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function stageText(stageDef, lang) {
    var useLang = lang || currentLang;
    if (!stageDef) {
      return { title: '', shortTitle: '', badge: '', description: '', goalSummary: '', conceptTag: '', hints: [] };
    }
    if (stageDef.isCustomDefault) {
      var titleVal = stageDef.customTitle || t('editor.defaultTitle', null, useLang);
      return {
        title: titleVal,
        shortTitle: titleVal,
        badge: t('editor.customConcept', null, useLang),
        description: t('editor.customDesc', null, useLang),
        goalSummary: '',
        conceptTag: t('editor.customConcept', null, useLang),
        hints: [
          t('editor.customHint1', null, useLang),
          t('editor.customHint2', null, useLang),
          t('editor.customHint3', null, useLang)
        ]
      };
    }
    if (useLang === 'en' && stageDef.en) {
      return stageDef.en;
    }
    return stageDef;
  }

  function puzzleText(puzzleDef, lang) {
    var useLang = lang || currentLang;
    if (!puzzleDef) return { title: '', difficulty: '', prompt: '', wrongFeedback: {}, explanation: '' };
    if (useLang === 'en' && puzzleDef.en) return puzzleDef.en;
    return puzzleDef;
  }

  GT.I18n = {
    dicts: dicts,
    getLang: function () { return currentLang; },
    setLang: setLang,
    t: t,
    applyDom: applyDom,
    stageText: stageText,
    puzzleText: puzzleText
  };
})(window);
