(function (global) {
  'use strict';

  var GT = global.GraphTake;
  var GM = GT.GraphMath;
  var Audio = GT.Audio;
  var I18n = GT.I18n;

  var STORAGE_SOLVED_KEY = 'graphtake_solved_puzzles_v1';

  var state = {
    mode: 'play', // 'play' | 'puzzle' | 'editor'
    stageId: GT.DEFAULT_STAGE_ID,
    customStageDef: null,
    puzzleId: GT.PUZZLES[0].id,
    puzzleBasePly: 0,
    puzzleStatus: 'active', // 'active' | 'won' | 'lost'
    puzzleAttempts: {},
    puzzleUsedAnswerHint: {},
    solvedPuzzles: loadSolvedPuzzles(),

    graph: null,
    usedMask: 0,
    currentIdx: 0,
    moveEdgeIds: [],
    edgeOwners: {},
    edgePly: {},
    currentPlayer: 1,
    gameOver: false,
    winner: 0, // 1 or 2

    opponent: 'cpu', // 'cpu' | 'human'
    humanSide: 1,
    cpuDifficulty: 'steady',
    ruleMode: 'misere', // 'misere' | 'normal'
    cpuTimer: null,

    predicting: false,
    predictedNodeId: null,
    showMoveEval: false,

    lenses: {
      degrees: false,
      deadEnd: false,
      bridges: false,
      bipartite: false,
      moveNumbers: false
    },
    hintLevel: -1,

    // Review / Replay
    analysis: null,
    replayPly: 0,
    inReplay: false,

    // Editor state
    editorTool: 'node',
    editorSelectedNodeId: null,
    editorSnap: true,
    editorPresetKey: 'starter',
    editorTitleCustom: false,
    editorTitle: '',
    editorNodes: [],
    editorEdges: [],
    editorStartId: 'N1',
    editorFeedbackSpec: null, // { key, vars, error }
    editorFeedbackError: false
  };

  var els = {};
  var board = null;

  function t(key, vars) {
    return I18n.t(key, vars);
  }

  function loadSolvedPuzzles() {
    try {
      var raw = localStorage.getItem(STORAGE_SOLVED_KEY);
      var obj = raw ? JSON.parse(raw) : {};
      if (!obj || typeof obj !== 'object') return {};
      var normalized = {};
      Object.keys(obj).forEach(function (k) {
        if (obj[k] === true) {
          normalized[k] = { solved: true, solo: false };
        } else if (obj[k] && typeof obj[k] === 'object' && obj[k].solved) {
          normalized[k] = { solved: true, solo: !!obj[k].solo };
        }
      });
      return normalized;
    } catch (e) {
      return {};
    }
  }

  function saveSolvedPuzzles() {
    try {
      localStorage.setItem(STORAGE_SOLVED_KEY, JSON.stringify(state.solvedPuzzles));
    } catch (e) {
      /* ignore storage restrictions */
    }
  }

  function getActiveStageDef() {
    if (state.customStageDef && state.stageId === state.customStageDef.id) {
      return state.customStageDef;
    }
    return GT.getStageById(state.stageId);
  }

  function clearCpuTimer() {
    if (state.cpuTimer) {
      clearTimeout(state.cpuTimer);
      state.cpuTimer = null;
    }
  }

  function presetTitleKey(name) {
    if (name === 'empty') return 'editor.presetTitleEmpty';
    if (name === 'triangle') return 'editor.presetTitleTriangle';
    if (name === 'grid') return 'editor.presetTitleGrid';
    if (name === 'rule') return 'editor.presetTitleRule';
    return 'editor.defaultTitle';
  }

  function setEditorFeedback(key, vars, isError) {
    if (!key) {
      state.editorFeedbackSpec = null;
      state.editorFeedbackError = false;
      return;
    }
    state.editorFeedbackSpec = { key: key, vars: vars || null };
    state.editorFeedbackError = !!isError;
  }

  function cacheElements() {
    var ids = [
      'selector-strip', 'stage-title', 'concept-badge', 'stage-desc',
      'status-bar', 'turn-dot', 'turn-text', 'metric-moves', 'metric-remaining', 'metric-odds',
      'notice-banner', 'notice-text', 'notice-actions',
      'editor-toolbar', 'editor-title-input', 'editor-snap', 'editor-feedback',
      'btn-share-url', 'btn-play-custom',
      'board-svg', 'legend-odd', 'legend-bridge',
      'control-bar', 'btn-undo', 'btn-reset', 'btn-predict', 'btn-eval-toggle', 'btn-sound',
      'review-panel', 'review-title', 'review-subtitle', 'review-insights',
      'btn-replay-prev', 'btn-replay-next', 'replay-slider', 'scrubber-label', 'move-log',
      'btn-review-jump', 'btn-review-retry', 'btn-review-next',
      'card-settings', 'row-cpu-side', 'row-cpu-diff', 'rule-select',
      'card-lenses', 'lens-degrees', 'lens-deadend', 'lens-bridges', 'lens-bipartite', 'lens-movenum',
      'bipartite-status',
      'diag-ve', 'diag-odds', 'diag-bip', 'diag-bridges', 'diag-solver-label', 'diag-solver',
      'card-hints', 'hint-body'
    ];
    ids.forEach(function (id) {
      els[id] = document.getElementById(id);
    });
  }

  function loadEditorPreset(name) {
    state.editorSelectedNodeId = null;
    state.editorPresetKey = name || 'starter';
    state.editorTitleCustom = false;
    state.editorTitle = t(presetTitleKey(state.editorPresetKey));
    setEditorFeedback(null);

    if (name === 'empty') {
      state.editorNodes = [{ id: 'N1', x: 1.5, y: 2, label: 'S' }];
      state.editorEdges = [];
      state.editorStartId = 'N1';
    } else if (name === 'triangle') {
      state.editorNodes = [
        { id: 'N1', x: 1.5, y: 2, label: 'S' },
        { id: 'N2', x: 3.5, y: 0.8, label: 'A' },
        { id: 'N3', x: 3.5, y: 3.2, label: 'B' }
      ];
      state.editorEdges = [['N1', 'N2'], ['N2', 'N3'], ['N3', 'N1']];
      state.editorStartId = 'N1';
    } else if (name === 'grid') {
      state.editorNodes = [
        { id: 'N1', x: 1.5, y: 1, label: 'S' },
        { id: 'N2', x: 3, y: 1, label: 'A' },
        { id: 'N3', x: 4.5, y: 1, label: 'B' },
        { id: 'N4', x: 1.5, y: 3, label: 'C' },
        { id: 'N5', x: 3, y: 3, label: 'D' },
        { id: 'N6', x: 4.5, y: 3, label: 'E' }
      ];
      state.editorEdges = [
        ['N1', 'N2'], ['N2', 'N3'],
        ['N4', 'N5'], ['N5', 'N6'],
        ['N1', 'N4'], ['N2', 'N5'], ['N3', 'N6']
      ];
      state.editorStartId = 'N1';
    } else if (name === 'rule') {
      var rule = GT.getStageById('rule-original');
      state.editorNodes = rule.nodes.map(function (n) {
        return { id: n.id, x: n.x * 1.5 + 0.75, y: n.y * 1.2 + 0.8, label: n.label };
      });
      state.editorEdges = rule.edges.map(function (e) { return [e[0], e[1]]; });
      state.editorStartId = rule.start;
    } else {
      // default starter kite
      state.editorNodes = [
        { id: 'N1', x: 1, y: 2, label: 'S' },
        { id: 'N2', x: 2.5, y: 1, label: 'A' },
        { id: 'N3', x: 2.5, y: 3, label: 'B' },
        { id: 'N4', x: 4, y: 2, label: 'C' },
        { id: 'N5', x: 5.2, y: 2, label: 'D' }
      ];
      state.editorEdges = [
        ['N1', 'N2'], ['N1', 'N3'], ['N2', 'N3'],
        ['N2', 'N4'], ['N3', 'N4'], ['N4', 'N5']
      ];
      state.editorStartId = 'N1';
    }
    if (els['editor-title-input']) els['editor-title-input'].value = state.editorTitle;
  }

  function resetPlayState(stageDef) {
    clearCpuTimer();
    var def = stageDef || getActiveStageDef();
    state.graph = GM.buildGraph(def);
    state.usedMask = 0;
    state.currentIdx = state.graph.startIdx;
    state.moveEdgeIds = [];
    state.edgeOwners = {};
    state.edgePly = {};
    state.currentPlayer = 1;
    state.gameOver = false;
    state.winner = 0;
    state.predicting = false;
    state.predictedNodeId = null;
    state.showMoveEval = false;
    state.analysis = null;
    state.inReplay = false;
    state.replayPly = 0;
    state.hintLevel = -1;
    maybeScheduleCpuMove();
  }

  function resetPuzzleState(puzzleDef) {
    clearCpuTimer();
    var pz = puzzleDef || GT.getPuzzleById(state.puzzleId);
    var boardDef = GT.getPuzzleBoardDef(pz);
    state.graph = GM.buildGraph(boardDef);
    state.usedMask = 0;
    state.moveEdgeIds = [];
    state.edgeOwners = {};
    state.edgePly = {};
    state.currentPlayer = 1;
    state.gameOver = false;
    state.winner = 0;
    state.predicting = false;
    state.predictedNodeId = null;
    state.showMoveEval = false;
    state.analysis = null;
    state.inReplay = false;
    state.replayPly = 0;
    state.hintLevel = -1;
    state.puzzleStatus = 'active';

    var path = pz.initialPath || [boardDef.start];
    var curr = state.graph.idToIdx[path[0]];
    for (var i = 1; i < path.length; i++) {
      var next = state.graph.idToIdx[path[i]];
      var eid = GM.getEdgeId(state.graph, curr, next);
      if (eid >= 0) {
        var ply = i;
        var owner = ply % 2 === 1 ? 1 : 2;
        state.usedMask |= (1 << eid);
        state.moveEdgeIds.push(eid);
        state.edgeOwners[eid] = owner;
        state.edgePly[eid] = ply;
        curr = next;
      }
    }
    state.puzzleBasePly = state.moveEdgeIds.length;
    state.currentIdx = curr;
    state.currentPlayer = 1;
  }

  function isPuzzleCpuTurn() {
    return state.mode === 'puzzle' && state.puzzleStatus === 'active' && state.currentPlayer === 2;
  }

  function isCpuTurn() {
    if (state.mode === 'puzzle') return isPuzzleCpuTurn();
    if (state.mode !== 'play') return false;
    if (state.gameOver || state.inReplay) return false;
    if (state.opponent !== 'cpu') return false;
    return state.currentPlayer !== state.humanSide;
  }

  function maybeScheduleCpuMove() {
    clearCpuTimer();
    if (!isCpuTurn()) return;
    var delay = state.mode === 'puzzle' ? 380 : 420;
    state.cpuTimer = setTimeout(function () {
      state.cpuTimer = null;
      if (!isCpuTurn()) return;
      if (state.mode === 'puzzle') {
        var pmv = GM.chooseCpuMove(state.graph, state.currentIdx, state.usedMask, 'misere', 'exact');
        if (pmv) handlePuzzleMove(pmv.edgeId, true);
        return;
      }
      var mv = GM.chooseCpuMove(state.graph, state.currentIdx, state.usedMask, state.ruleMode, state.cpuDifficulty);
      if (mv) applyMove(mv.edgeId, true);
    }, delay);
  }

  function applyMove(edgeId, fromCpu) {
    if (state.gameOver || state.inReplay) return;
    if ((state.usedMask & (1 << edgeId)) !== 0) return;

    if (state.mode === 'puzzle') {
      handlePuzzleMove(edgeId, false);
      return;
    }

    var edge = state.graph.edges[edgeId];
    var nextIdx = edge.u === state.currentIdx ? edge.v : (edge.v === state.currentIdx ? edge.u : -1);
    if (nextIdx === -1) return;

    state.predicting = false;
    var mover = state.currentPlayer;
    var ply = state.moveEdgeIds.length + 1;
    state.usedMask |= (1 << edgeId);
    state.moveEdgeIds.push(edgeId);
    state.edgeOwners[edgeId] = mover;
    state.edgePly[edgeId] = ply;
    state.currentIdx = nextIdx;

    var legalAfter = GM.getLegalMoves(state.graph, state.currentIdx, state.usedMask);
    if (legalAfter.length === 0) {
      state.gameOver = true;
      state.winner = state.ruleMode === 'misere' ? (mover === 1 ? 2 : 1) : mover;
      state.currentPlayer = mover === 1 ? 2 : 1;
      state.analysis = GM.analyzeGameHistory(state.graph, state.graph.startIdx, state.moveEdgeIds, state.ruleMode);
      state.replayPly = state.moveEdgeIds.length;
      state.inReplay = false;
      Audio.playFinish();
    } else {
      state.currentPlayer = mover === 1 ? 2 : 1;
      Audio.playMove(mover);
      if (!fromCpu) maybeScheduleCpuMove();
      else maybeScheduleCpuMove();
    }
    render();
  }

  function handlePuzzleMove(edgeId, fromCpu) {
    if (state.puzzleStatus !== 'active') return;
    var pz = GT.getPuzzleById(state.puzzleId);
    var edge = state.graph.edges[edgeId];
    var nextIdx = edge.u === state.currentIdx ? edge.v : (edge.v === state.currentIdx ? edge.u : -1);
    if (nextIdx === -1) return;

    var mover = state.currentPlayer;
    var ply = state.moveEdgeIds.length + 1;
    state.usedMask |= (1 << edgeId);
    state.moveEdgeIds.push(edgeId);
    state.edgeOwners[edgeId] = mover;
    state.edgePly[edgeId] = ply;
    state.currentIdx = nextIdx;

    var legalAfter = GM.getLegalMoves(state.graph, state.currentIdx, state.usedMask);
    if (legalAfter.length === 0) {
      if (mover === 2) {
        // CPU entered dead end -> Player wins the puzzle!
        state.puzzleStatus = 'won';
        var usedAns = !!state.puzzleUsedAnswerHint[pz.id];
        var prev = state.solvedPuzzles[pz.id];
        state.solvedPuzzles[pz.id] = {
          solved: true,
          solo: (prev && prev.solo) || !usedAns
        };
        saveSolvedPuzzles();
        Audio.playCorrect();
      } else {
        // Player entered dead end -> gentle non-spoiling retry prompt
        state.puzzleStatus = 'lost';
        state.puzzleAttempts[pz.id] = (state.puzzleAttempts[pz.id] || 0) + 1;
        Audio.playSoftError();
      }
      state.currentPlayer = mover === 1 ? 2 : 1;
    } else {
      state.currentPlayer = mover === 1 ? 2 : 1;
      Audio.playMove(mover);
      if (!fromCpu) maybeScheduleCpuMove();
    }
    render();
  }

  function undoMove() {
    if (state.mode === 'puzzle') {
      if (state.moveEdgeIds.length <= state.puzzleBasePly) return;
      clearCpuTimer();
      var pSteps = (state.puzzleStatus === 'lost' || state.currentPlayer === 2) ? 1 : 2;
      if (state.puzzleStatus === 'won') pSteps = 2;
      for (var ps = 0; ps < pSteps && state.moveEdgeIds.length > state.puzzleBasePly; ps++) {
        var peid = state.moveEdgeIds.pop();
        var pedge = state.graph.edges[peid];
        state.usedMask &= ~(1 << peid);
        delete state.edgeOwners[peid];
        delete state.edgePly[peid];
        state.currentIdx = pedge.u === state.currentIdx ? pedge.v : pedge.u;
        state.currentPlayer = state.currentPlayer === 1 ? 2 : 1;
      }
      state.currentPlayer = 1;
      state.puzzleStatus = 'active';
      state.showMoveEval = false;
      Audio.playUndo();
      render();
      return;
    }

    if (state.mode !== 'play') return;
    if (state.moveEdgeIds.length === 0) return;
    clearCpuTimer();

    var steps = 1;
    if (state.opponent === 'cpu' && state.currentPlayer === state.humanSide && state.moveEdgeIds.length >= 2) {
      steps = 2;
    }

    for (var s = 0; s < steps && state.moveEdgeIds.length > 0; s++) {
      var eid = state.moveEdgeIds.pop();
      var edge = state.graph.edges[eid];
      state.usedMask &= ~(1 << eid);
      delete state.edgeOwners[eid];
      delete state.edgePly[eid];
      state.currentIdx = edge.u === state.currentIdx ? edge.v : edge.u;
      state.currentPlayer = state.currentPlayer === 1 ? 2 : 1;
    }
    state.gameOver = false;
    state.winner = 0;
    state.analysis = null;
    state.inReplay = false;
    state.replayPly = state.moveEdgeIds.length;
    Audio.playUndo();
    render();
  }

  function computeSnapshotAtPly(targetPly) {
    var mask = 0;
    var owners = {};
    var plys = {};
    var curr = state.graph.startIdx;
    for (var i = 0; i < targetPly && i < state.moveEdgeIds.length; i++) {
      var eid = state.moveEdgeIds[i];
      var e = state.graph.edges[eid];
      mask |= (1 << eid);
      owners[eid] = i % 2 === 0 ? 1 : 2;
      plys[eid] = i + 1;
      curr = e.u === curr ? e.v : e.u;
    }
    return {
      usedMask: mask,
      edgeOwners: owners,
      edgePly: plys,
      currentIdx: curr,
      currentPlayer: targetPly % 2 === 0 ? 1 : 2,
      lastEdgeId: targetPly > 0 ? state.moveEdgeIds[targetPly - 1] : -1
    };
  }

  function renderSelectorStrip() {
    var strip = els['selector-strip'];
    strip.innerHTML = '';
    if (state.mode === 'editor') {
      strip.classList.add('is-hidden');
      return;
    }
    strip.classList.remove('is-hidden');

    if (state.mode === 'play') {
      GT.STAGES.forEach(function (st) {
        var stText = I18n.stageText(st);
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'strip-chip' + (state.stageId === st.id ? ' is-active' : '');
        btn.textContent = stText.shortTitle;
        btn.addEventListener('click', function () {
          state.stageId = st.id;
          resetPlayState(st);
          render();
        });
        strip.appendChild(btn);
      });
      if (state.customStageDef) {
        var ct = I18n.stageText(state.customStageDef);
        var cbtn = document.createElement('button');
        cbtn.type = 'button';
        cbtn.className = 'strip-chip' + (state.stageId === state.customStageDef.id ? ' is-active' : '');
        cbtn.textContent = '★ ' + ct.title;
        cbtn.addEventListener('click', function () {
          state.stageId = state.customStageDef.id;
          resetPlayState(state.customStageDef);
          render();
        });
        strip.appendChild(cbtn);
      }
    } else if (state.mode === 'puzzle') {
      var solvedCount = 0;
      GT.PUZZLES.forEach(function (p) {
        if (state.solvedPuzzles[p.id] && state.solvedPuzzles[p.id].solved) solvedCount++;
      });
      var prog = document.createElement('span');
      prog.className = 'strip-progress';
      prog.textContent = t('status.puzzleProgress', { done: solvedCount, total: GT.PUZZLES.length });
      strip.appendChild(prog);

      GT.PUZZLES.forEach(function (pz) {
        var pt = I18n.puzzleText(pz);
        var btn = document.createElement('button');
        btn.type = 'button';
        var rec = state.solvedPuzzles[pz.id];
        var isSolved = !!(rec && rec.solved);
        var isSolo = !!(rec && rec.solo);
        btn.className = 'strip-chip' +
          (state.puzzleId === pz.id ? ' is-active' : '') +
          (isSolo ? ' is-solo' : (isSolved ? ' is-solved' : ''));
        btn.textContent = t('strip.puzzleItem', {
          order: pz.order,
          title: pt.title,
          difficulty: pt.difficulty
        });
        btn.addEventListener('click', function () {
          state.puzzleId = pz.id;
          resetPuzzleState(pz);
          render();
        });
        strip.appendChild(btn);
      });
    }
  }

  function renderSideControls() {
    document.querySelectorAll('.mode-tab').forEach(function (btn) {
      var active = btn.getAttribute('data-mode') === state.mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    var isEditor = state.mode === 'editor';
    var isPuzzle = state.mode === 'puzzle';

    els['editor-toolbar'].classList.toggle('is-hidden', !isEditor);
    els['control-bar'].classList.toggle('is-hidden', isEditor);
    els['status-bar'].classList.toggle('is-hidden', isEditor);
    els['card-settings'].classList.toggle('is-hidden', isPuzzle || isEditor);
    els['card-hints'].classList.toggle('is-hidden', isEditor);

    els['row-cpu-side'].classList.toggle('is-hidden', state.opponent !== 'cpu');
    els['row-cpu-diff'].classList.toggle('is-hidden', state.opponent !== 'cpu');

    document.querySelectorAll('[data-opponent]').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-opponent') === state.opponent);
    });
    document.querySelectorAll('[data-side]').forEach(function (b) {
      b.classList.toggle('is-active', Number(b.getAttribute('data-side')) === state.humanSide);
    });
    document.querySelectorAll('[data-diff]').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-diff') === state.cpuDifficulty);
    });
    els['rule-select'].value = state.ruleMode;

    document.querySelectorAll('.editor-tool-btn').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-tool') === state.editorTool);
    });

    els['btn-sound'].textContent = Audio.isEnabled() ? t('ctrl.soundOn') : t('ctrl.soundOff');
    els['btn-sound'].setAttribute('aria-pressed', Audio.isEnabled() ? 'true' : 'false');

    els['legend-odd'].classList.toggle('is-hidden', !state.lenses.deadEnd);
    els['legend-bridge'].classList.toggle('is-hidden', !state.lenses.bridges);

    els['btn-undo'].disabled = state.mode === 'puzzle'
      ? state.moveEdgeIds.length <= state.puzzleBasePly
      : (state.mode !== 'play' || state.moveEdgeIds.length === 0);
    els['btn-predict'].classList.toggle('is-hidden', state.mode !== 'play' || state.moveEdgeIds.length > 0 || state.gameOver);
    els['btn-predict'].classList.toggle('is-active', state.predicting);
    els['btn-eval-toggle'].classList.toggle('is-hidden',
      !(state.gameOver || state.inReplay));
    els['btn-eval-toggle'].classList.toggle('is-active', state.showMoveEval);
  }

  function renderHints() {
    var btns = document.querySelectorAll('.hint-btn');
    btns.forEach(function (b) {
      var lv = Number(b.getAttribute('data-hint'));
      b.classList.toggle('is-active', lv === state.hintLevel);
      if (lv === 2) {
        b.textContent = state.mode === 'puzzle' ? t('hints.h3Puzzle') : t('hints.h3');
      }
    });

    if (state.hintLevel < 0) {
      els['hint-body'].textContent = t('hints.default');
      return;
    }

    if (state.mode === 'puzzle') {
      var pz = GT.getPuzzleById(state.puzzleId);
      var pt = I18n.puzzleText(pz);
      var pHints = pt.hints || [];
      els['hint-body'].textContent = pHints[state.hintLevel] || pt.explanation || '';
      return;
    }

    var def = getActiveStageDef();
    var text = I18n.stageText(def);
    var hints = text.hints || [];
    els['hint-body'].textContent = hints[state.hintLevel] || hints[hints.length - 1] || '';
  }

  function renderNotice() {
    var banner = els['notice-banner'];
    var text = els['notice-text'];
    var actions = els['notice-actions'];
    actions.innerHTML = '';
    banner.className = 'notice-banner';

    if (state.mode === 'play' && state.predicting) {
      banner.classList.add('is-predict');
      text.textContent = t('notice.predictPrompt');
      var cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'btn btn-quiet';
      cancelBtn.textContent = t('notice.close');
      cancelBtn.addEventListener('click', function () {
        state.predicting = false;
        render();
      });
      actions.appendChild(cancelBtn);
      return;
    }

    if (state.mode === 'puzzle' && state.puzzleStatus === 'won') {
      var pzC = GT.getPuzzleById(state.puzzleId);
      var ptC = I18n.puzzleText(pzC);
      var rec = state.solvedPuzzles[pzC.id];
      banner.classList.add('is-correct');
      text.textContent = t(rec && rec.solo ? 'status.puzzleClearSolo' : 'status.puzzleClearWithHint', { msg: ptC.explanation });

      var retryWonBtn = document.createElement('button');
      retryWonBtn.type = 'button';
      retryWonBtn.className = 'btn btn-quiet';
      retryWonBtn.textContent = t('status.puzzleRetry');
      retryWonBtn.addEventListener('click', function () {
        resetPuzzleState(pzC);
        render();
      });
      actions.appendChild(retryWonBtn);

      var idx = GT.PUZZLES.findIndex(function (p) { return p.id === state.puzzleId; });
      if (idx >= 0 && idx < GT.PUZZLES.length - 1) {
        var nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'btn btn-primary';
        nextBtn.textContent = t('notice.nextPuzzle');
        nextBtn.addEventListener('click', function () {
          state.puzzleId = GT.PUZZLES[idx + 1].id;
          resetPuzzleState(GT.PUZZLES[idx + 1]);
          render();
        });
        actions.appendChild(nextBtn);
      }
      return;
    }

    if (state.mode === 'puzzle' && state.puzzleStatus === 'lost') {
      var pzL = GT.getPuzzleById(state.puzzleId);
      var tries = state.puzzleAttempts[pzL.id] || 1;
      banner.classList.add('is-wrong');
      text.textContent = t('status.puzzleLostMsg', { n: tries });

      var undoBtn = document.createElement('button');
      undoBtn.type = 'button';
      undoBtn.className = 'btn btn-quiet';
      undoBtn.textContent = t('ctrl.undo');
      undoBtn.addEventListener('click', undoMove);
      actions.appendChild(undoBtn);

      var retryBtn = document.createElement('button');
      retryBtn.type = 'button';
      retryBtn.className = 'btn btn-primary';
      retryBtn.textContent = t('status.puzzleRetry');
      retryBtn.addEventListener('click', function () {
        resetPuzzleState(pzL);
        render();
      });
      actions.appendChild(retryBtn);

      if (tries >= 2) {
        var hint1Btn = document.createElement('button');
        hint1Btn.type = 'button';
        hint1Btn.className = 'btn btn-quiet';
        hint1Btn.textContent = t('status.puzzleOpenHint1');
        hint1Btn.addEventListener('click', function () {
          state.hintLevel = 0;
          render();
        });
        actions.appendChild(hint1Btn);
      }
      return;
    }

    if (state.mode === 'play' && state.predictedNodeId && state.moveEdgeIds.length === 0) {
      var pNode = state.graph.nodes[state.graph.idToIdx[state.predictedNodeId]];
      text.textContent = t('notice.predicted', { label: pNode ? pNode.label : state.predictedNodeId });
      var clrBtn = document.createElement('button');
      clrBtn.type = 'button';
      clrBtn.className = 'btn btn-quiet';
      clrBtn.textContent = t('notice.cancel');
      clrBtn.addEventListener('click', function () {
        state.predictedNodeId = null;
        render();
      });
      actions.appendChild(clrBtn);
      return;
    }

    banner.classList.add('is-hidden');
  }

  function renderReviewPanel() {
    var panel = els['review-panel'];
    if (state.mode !== 'play' || !state.gameOver || !state.analysis) {
      panel.classList.add('is-hidden');
      return;
    }
    panel.classList.remove('is-hidden');

    var an = state.analysis;
    var endNode = state.graph.nodes[state.currentIdx];
    els['review-title'].textContent = state.winner === 1 ? t('review.winP1') : t('review.winP2');
    els['review-subtitle'].textContent = t('review.subtitle', {
      moves: state.moveEdgeIds.length,
      end: endNode ? endNode.label : ''
    });

    var insights = [];
    if (state.predictedNodeId && endNode) {
      var predNode = state.graph.nodes[state.graph.idToIdx[state.predictedNodeId]];
      var predLabel = predNode ? predNode.label : state.predictedNodeId;
      if (state.predictedNodeId === endNode.id) {
        insights.push(t('review.predHit', { end: endNode.label }));
      } else {
        insights.push(t('review.predMiss', { pred: predLabel, end: endNode.label }));
      }
    }

    if (an.startExact) {
      var ruleName = state.ruleMode === 'misere' ? t('review.ruleMisere') : t('review.ruleNormal');
      var favored = an.startWinForP1 ? t('review.p1') : t('review.p2');
      insights.push(t('review.theoryExact', { rule: ruleName, favored: favored }));
    } else {
      insights.push(t('review.theoryPartial'));
    }

    if (an.turningPoint) {
      var tp = an.turningPoint;
      var tpWho = tp.player === 1 ? t('review.p1Short') : t('review.p2Short');
      var better = tp.bestMoves.map(function (m) { return m.toLabel; }).join(t('review.listSep'));
      insights.push(t('review.turningPoint', {
        ply: tp.ply,
        who: tpWho,
        from: tp.fromLabel,
        to: tp.toLabel,
        better: better
      }));
      els['btn-review-jump'].classList.remove('is-hidden');
    } else {
      insights.push(t('review.noTurningPoint'));
      els['btn-review-jump'].classList.add('is-hidden');
    }

    els['review-insights'].innerHTML = insights.map(function (s) {
      return '<p>' + s + '</p>';
    }).join('');

    var maxPly = state.moveEdgeIds.length;
    els['replay-slider'].max = String(maxPly);
    els['replay-slider'].value = String(state.replayPly);
    els['scrubber-label'].textContent = t('review.scrubberLabel', { curr: state.replayPly, max: maxPly });
    els['btn-replay-prev'].disabled = state.replayPly <= 0;
    els['btn-replay-next'].disabled = state.replayPly >= maxPly;

    var logEl = els['move-log'];
    logEl.innerHTML = '';
    var startPill = document.createElement('button');
    startPill.type = 'button';
    startPill.className = 'move-pill' + (state.replayPly === 0 ? ' is-current' : '');
    startPill.textContent = t('review.startPill');
    startPill.addEventListener('click', function () {
      state.replayPly = 0;
      state.inReplay = true;
      render();
    });
    logEl.appendChild(startPill);

    an.plies.forEach(function (pl) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'move-pill p' + pl.player +
        (state.replayPly === pl.ply ? ' is-current' : '') +
        (pl.isTurningPoint ? ' is-turning' : '');
      btn.textContent = pl.ply + '.' + pl.fromLabel + '→' + pl.toLabel;
      btn.addEventListener('click', function () {
        state.replayPly = pl.ply;
        state.inReplay = pl.ply < maxPly;
        render();
      });
      logEl.appendChild(btn);
    });

    var curIdx = GT.STAGES.findIndex(function (s) { return s.id === state.stageId; });
    els['btn-review-next'].classList.toggle('is-hidden', curIdx < 0 || curIdx >= GT.STAGES.length - 1);
  }

  function render() {
    renderSelectorStrip();
    renderSideControls();
    renderHints();
    renderNotice();
    renderReviewPanel();

    var boardLabels = {
      bridgeTag: t('svg.bridgeTag'),
      predictTag: t('svg.predictTag')
    };

    if (state.mode === 'editor') {
      var editorDef = {
        id: 'editor-preview',
        title: state.editorTitle || t('editor.defaultTitle'),
        nodes: state.editorNodes,
        edges: state.editorEdges,
        start: state.editorStartId
      };
      var eg = GM.buildGraph(editorDef);
      var edegs = GM.getRemainingDegrees(eg, 0);
      var eodds = GM.getOddVertices(eg, 0);
      var ebridges = GM.findBridges(eg, 0);
      var ebip = GM.checkBipartite(eg, 0, true);
      var connected = GM.isConnected(eg);

      els['stage-title'].textContent = t('editor.title');
      els['concept-badge'].textContent = t('editor.badge');
      els['stage-desc'].textContent = t('editor.desc');
      els['diag-ve'].textContent = eg.nodes.length + ' / ' + eg.edges.length;
      els['diag-odds'].textContent = String(eodds.length);
      els['diag-bip'].textContent = eg.edges.length > 0 ? (ebip.isBipartite ? t('diag.yes') : t('diag.no')) : '—';
      els['bipartite-status'].textContent = eg.edges.length > 0 ? (ebip.isBipartite ? t('lenses.bipartiteYes') : t('lenses.bipartiteNo')) : t('lenses.bipartiteCheck');
      els['diag-bridges'].textContent = String(ebridges.length);

      els['diag-solver-label'].textContent = t('diag.solverLabel');
      if (eg.nodes.length < 2 || eg.edges.length < 1) {
        els['diag-solver'].textContent = t('diag.solverNeedMore');
      } else if (!connected) {
        els['diag-solver'].textContent = t('diag.solverDisconnected');
      } else if (eg.edges.length > GM.MAX_EXACT_EDGES) {
        els['diag-solver'].textContent = t('diag.solverTooMany');
      } else {
        var esolved = GM.solvePosition(eg, eg.startIdx, 0, state.ruleMode, { maxStates: 40000 });
        if (esolved.exact) {
          els['diag-solver'].textContent = esolved.win ? t('diag.solverP1') : t('diag.solverP2');
        } else {
          els['diag-solver'].textContent = t('diag.solverComplex');
        }
      }

      els['editor-feedback'].textContent = state.editorFeedbackSpec
        ? t(state.editorFeedbackSpec.key, state.editorFeedbackSpec.vars)
        : '';
      els['editor-feedback'].classList.toggle('is-error', !!state.editorFeedbackError);

      board.render({
        mode: 'editor',
        graph: eg,
        usedMask: 0,
        remainingDegrees: edegs,
        bridges: ebridges,
        bipartiteInfo: ebip,
        lenses: state.lenses,
        editorTool: state.editorTool,
        editorSelectedNodeId: state.editorSelectedNodeId,
        labels: boardLabels
      });
      return;
    }

    var isPuzzle = state.mode === 'puzzle';
    if (isPuzzle) {
      var pzObj = GT.getPuzzleById(state.puzzleId);
      var pzText = I18n.puzzleText(pzObj);
      els['stage-title'].textContent = pzText.title;
      els['concept-badge'].textContent = pzText.difficulty;
      els['stage-desc'].textContent = pzText.prompt;
    } else {
      var stObj = getActiveStageDef();
      var stText = I18n.stageText(stObj);
      els['stage-title'].textContent = stText.title;
      els['concept-badge'].textContent = stText.conceptTag || t('editor.customConcept');
      els['stage-desc'].textContent = stText.description;
    }

    var snap = (state.gameOver && state.inReplay)
      ? computeSnapshotAtPly(state.replayPly)
      : {
          usedMask: state.usedMask,
          edgeOwners: state.edgeOwners,
          edgePly: state.edgePly,
          currentIdx: state.currentIdx,
          currentPlayer: state.currentPlayer,
          lastEdgeId: state.moveEdgeIds.length > 0 ? state.moveEdgeIds[state.moveEdgeIds.length - 1] : -1
        };

    var degs = GM.getRemainingDegrees(state.graph, snap.usedMask);
    var odds = GM.getOddVertices(state.graph, snap.usedMask);
    var remEdges = GM.countRemainingEdges(state.graph, snap.usedMask);
    var deadEndCands = GM.getDeadEndCandidates(state.graph, snap.currentIdx, snap.usedMask, false);
    var bridges = GM.findBridges(state.graph, snap.usedMask);
    var bipart = GM.checkBipartite(state.graph, snap.usedMask, true);
    var legal = GM.getLegalMoves(state.graph, snap.currentIdx, snap.usedMask);

    if (isPuzzle) {
      var pzStat = GT.getPuzzleById(state.puzzleId);
      var pTries = state.puzzleAttempts[pzStat.id] || 0;
      if (state.puzzleStatus === 'won') {
        els['turn-dot'].className = 'player-dot p1';
        els['turn-text'].textContent = t('status.puzzleSolved');
      } else if (state.puzzleStatus === 'lost') {
        els['turn-dot'].className = 'player-dot p2';
        els['turn-text'].textContent = t('status.puzzleLost');
      } else if (isPuzzleCpuTurn()) {
        els['turn-dot'].className = 'player-dot p2';
        els['turn-text'].textContent = t('status.cpuThinking');
      } else {
        els['turn-dot'].className = 'player-dot p1';
        els['turn-text'].textContent = pTries > 0
          ? t('status.puzzlePromptAttempts', { moves: pzStat.targetPlayerMoves || 1, n: pTries + 1 })
          : t('status.puzzlePrompt', { moves: pzStat.targetPlayerMoves || 1 });
      }
    } else if (state.gameOver && !state.inReplay) {
      els['turn-dot'].className = 'player-dot p' + state.winner;
      els['turn-text'].textContent = state.winner === 1 ? t('status.winnerP1') : t('status.winnerP2');
    } else if (state.gameOver && state.inReplay) {
      els['turn-dot'].className = 'player-dot neutral';
      els['turn-text'].textContent = t('status.replaying', { ply: state.replayPly });
    } else if (isCpuTurn()) {
      els['turn-dot'].className = 'player-dot p' + snap.currentPlayer;
      els['turn-text'].textContent = t('status.cpuThinking');
    } else {
      els['turn-dot'].className = 'player-dot p' + snap.currentPlayer;
      if (state.opponent === 'human') {
        els['turn-text'].textContent = snap.currentPlayer === 1 ? t('status.turnHumanP1') : t('status.turnHumanP2');
      } else {
        els['turn-text'].textContent = snap.currentPlayer === 1 ? t('status.turnYouP1') : t('status.turnYouP2');
      }
    }

    els['metric-moves'].textContent = String(state.inReplay ? state.replayPly : state.moveEdgeIds.length);
    els['metric-remaining'].textContent = String(remEdges);
    els['metric-odds'].textContent = String(odds.length);

    els['diag-ve'].textContent = state.graph.nodes.length + ' / ' + state.graph.edges.length;
    els['diag-odds'].textContent = String(odds.length);
    els['diag-bip'].textContent = bipart.isBipartite ? t('diag.yes') : t('diag.no');
    els['bipartite-status'].textContent = bipart.isBipartite ? t('lenses.bipartiteYes') : t('lenses.bipartiteNo');
    els['diag-bridges'].textContent = String(bridges.length);

    els['diag-solver-label'].textContent = t('diag.solverLabel');
    if (state.gameOver && state.analysis) {
      els['diag-solver'].textContent = state.analysis.startExact
        ? (state.analysis.startWinForP1 ? t('diag.solverP1') : t('diag.solverP2'))
        : t('diag.solverPartial');
    } else if (isPuzzle && state.puzzleStatus === 'won') {
      els['diag-solver'].textContent = t('diag.solverP1');
    } else {
      els['diag-solver'].textContent = isPuzzle ? t('diag.solverAfterPuzzle') : t('diag.solverAfterPlay');
    }

    var moveEvals = null;
    var suggestedEdgeIds = null;
    if (state.showMoveEval && (state.gameOver || state.inReplay) && legal.length > 0) {
      var evRes = GM.solvePosition(state.graph, snap.currentIdx, snap.usedMask, state.ruleMode);
      moveEvals = evRes.evaluatedMoves;
    }
    if (state.gameOver && state.inReplay && state.analysis && state.analysis.turningPoint) {
      var tp = state.analysis.turningPoint;
      if (state.replayPly === tp.ply - 1) {
        suggestedEdgeIds = tp.bestMoves.map(function (m) { return m.edgeId; });
      }
    }

    var interactive = (state.mode === 'play' && !state.gameOver && !isCpuTurn()) ||
      (state.mode === 'puzzle' && state.puzzleStatus === 'active' && !isPuzzleCpuTurn());

    board.render({
      mode: state.mode,
      graph: state.graph,
      usedMask: snap.usedMask,
      edgeOwners: snap.edgeOwners,
      edgePly: snap.edgePly,
      currentIdx: snap.currentIdx,
      currentPlayer: snap.currentPlayer,
      lastEdgeId: snap.lastEdgeId,
      legalMoves: legal,
      remainingDegrees: degs,
      deadEndCandidates: deadEndCands,
      bridges: bridges,
      bipartiteInfo: bipart,
      lenses: state.lenses,
      predicting: state.predicting,
      predictedNodeId: state.predictedNodeId,
      moveEvals: moveEvals,
      showMoveEval: state.showMoveEval,
      suggestedEdgeIds: suggestedEdgeIds,
      interactive: interactive,
      labels: boardLabels
    });
  }

  function nextEditorNodeId() {
    var used = {};
    state.editorNodes.forEach(function (n) { used[n.id] = true; });
    for (var i = 1; i <= 50; i++) {
      var id = 'N' + i;
      if (!used[id]) return id;
    }
    return 'N' + Date.now();
  }

  function nextEditorLabel() {
    var letters = 'SABCDEFGHIJKLMNPQRTUVWXYZ';
    var used = {};
    state.editorNodes.forEach(function (n) { used[n.label] = true; });
    for (var i = 0; i < letters.length; i++) {
      if (!used[letters[i]]) return letters[i];
    }
    return String(state.editorNodes.length + 1);
  }

  function snapCoord(v, min, max) {
    var val = Math.max(min, Math.min(max, v));
    if (state.editorSnap) {
      val = Math.round(val * 2) / 2;
    }
    return Math.round(val * 100) / 100;
  }

  function toggleEditorEdge(idA, idB) {
    if (idA === idB) return;
    var foundIdx = -1;
    for (var i = 0; i < state.editorEdges.length; i++) {
      var e = state.editorEdges[i];
      if ((e[0] === idA && e[1] === idB) || (e[0] === idB && e[1] === idA)) {
        foundIdx = i;
        break;
      }
    }
    if (foundIdx >= 0) {
      state.editorEdges.splice(foundIdx, 1);
      setEditorFeedback('editor.edgeRemoved', null, false);
    } else {
      if (state.editorEdges.length >= GM.MAX_EXACT_EDGES) {
        setEditorFeedback('editor.edgeLimit', { max: GM.MAX_EXACT_EDGES }, true);
        return;
      }
      state.editorEdges.push([idA, idB]);
      setEditorFeedback('editor.edgeAdded', null, false);
      Audio.playTick();
    }
  }

  function buildCustomDefFromEditor() {
    var trimmed = (state.editorTitle || '').trim();
    var finalTitle = trimmed || t('editor.defaultTitle');
    var def = {
      id: 'custom-editor',
      isCustomDefault: true,
      customTitle: finalTitle,
      title: finalTitle,
      description: t('editor.customDesc'),
      conceptTag: t('editor.customConcept'),
      nodes: state.editorNodes.map(function (n) {
        return { id: n.id, x: n.x, y: n.y, label: n.label };
      }),
      edges: state.editorEdges.map(function (e) { return [e[0], e[1]]; }),
      start: state.editorStartId,
      hints: [
        t('editor.customHint1'),
        t('editor.customHint2'),
        t('editor.customHint3')
      ]
    };
    var g = GM.buildGraph(def);
    if (g.nodes.length < 2) return { errorKey: 'editor.errMinNodes' };
    if (g.edges.length < 1) return { errorKey: 'editor.errMinEdges' };
    if (!GM.isConnected(g)) return { errorKey: 'editor.errDisconnected' };
    return { def: def };
  }

  function switchLanguage(lang) {
    I18n.setLang(lang);
    if (!state.editorTitleCustom) {
      state.editorTitle = t(presetTitleKey(state.editorPresetKey));
      if (els['editor-title-input']) els['editor-title-input'].value = state.editorTitle;
    }
    I18n.applyDom(lang);
    render();
  }

  function bindEvents() {
    // Language toggle
    document.querySelectorAll('[data-lang]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var lang = btn.getAttribute('data-lang');
        if (lang !== I18n.getLang()) switchLanguage(lang);
      });
    });

    // Mode tabs
    document.querySelectorAll('.mode-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var nextMode = btn.getAttribute('data-mode');
        if (nextMode === state.mode) return;
        clearCpuTimer();
        state.mode = nextMode;
        if (nextMode === 'play') {
          resetPlayState(getActiveStageDef());
        } else if (nextMode === 'puzzle') {
          resetPuzzleState(GT.getPuzzleById(state.puzzleId));
        } else if (nextMode === 'editor') {
          state.editorSelectedNodeId = null;
          if (state.editorNodes.length === 0) loadEditorPreset('starter');
        }
        render();
      });
    });

    // Settings
    document.querySelectorAll('[data-opponent]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.opponent = btn.getAttribute('data-opponent');
        maybeScheduleCpuMove();
        render();
      });
    });
    document.querySelectorAll('[data-side]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.humanSide = Number(btn.getAttribute('data-side'));
        resetPlayState(getActiveStageDef());
        render();
      });
    });
    document.querySelectorAll('[data-diff]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.cpuDifficulty = btn.getAttribute('data-diff');
        render();
      });
    });
    els['rule-select'].addEventListener('change', function () {
      state.ruleMode = els['rule-select'].value;
      if (state.mode === 'play') {
        resetPlayState(getActiveStageDef());
      }
      render();
    });

    // Lenses
    function bindLens(id, key) {
      els[id].addEventListener('change', function () {
        state.lenses[key] = els[id].checked;
        render();
      });
    }
    bindLens('lens-degrees', 'degrees');
    bindLens('lens-deadend', 'deadEnd');
    bindLens('lens-bridges', 'bridges');
    bindLens('lens-bipartite', 'bipartite');
    bindLens('lens-movenum', 'moveNumbers');

    // Hints
    document.querySelectorAll('.hint-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var lv = Number(btn.getAttribute('data-hint'));
        state.hintLevel = state.hintLevel === lv ? -1 : lv;
        if (state.mode === 'puzzle' && lv === 2 && state.hintLevel === 2) {
          state.puzzleUsedAnswerHint[state.puzzleId] = true;
        }
        render();
      });
    });

    // Controls
    els['btn-undo'].addEventListener('click', undoMove);
    els['btn-reset'].addEventListener('click', function () {
      if (state.mode === 'puzzle') {
        resetPuzzleState(GT.getPuzzleById(state.puzzleId));
      } else {
        resetPlayState(getActiveStageDef());
      }
      render();
    });
    els['btn-predict'].addEventListener('click', function () {
      state.predicting = !state.predicting;
      render();
    });
    els['btn-eval-toggle'].addEventListener('click', function () {
      state.showMoveEval = !state.showMoveEval;
      render();
    });
    els['btn-sound'].addEventListener('click', function () {
      Audio.setEnabled(!Audio.isEnabled());
      if (Audio.isEnabled()) Audio.playTick();
      render();
    });

    // Replay controls
    els['replay-slider'].addEventListener('input', function () {
      state.replayPly = Number(els['replay-slider'].value);
      state.inReplay = true;
      render();
    });
    els['btn-replay-prev'].addEventListener('click', function () {
      if (state.replayPly > 0) {
        state.replayPly--;
        state.inReplay = true;
        render();
      }
    });
    els['btn-replay-next'].addEventListener('click', function () {
      if (state.replayPly < state.moveEdgeIds.length) {
        state.replayPly++;
        state.inReplay = state.replayPly < state.moveEdgeIds.length;
        render();
      }
    });
    els['btn-review-jump'].addEventListener('click', function () {
      if (state.analysis && state.analysis.turningPoint) {
        state.replayPly = Math.max(0, state.analysis.turningPoint.ply - 1);
        state.inReplay = true;
        state.showMoveEval = true;
        render();
      }
    });
    els['btn-review-retry'].addEventListener('click', function () {
      resetPlayState(getActiveStageDef());
      render();
    });
    els['btn-review-next'].addEventListener('click', function () {
      var idx = GT.STAGES.findIndex(function (s) { return s.id === state.stageId; });
      if (idx >= 0 && idx < GT.STAGES.length - 1) {
        state.stageId = GT.STAGES[idx + 1].id;
        resetPlayState(GT.STAGES[idx + 1]);
        render();
      }
    });

    // Editor controls
    document.querySelectorAll('.editor-tool-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.editorTool = btn.getAttribute('data-tool');
        state.editorSelectedNodeId = null;
        render();
      });
    });
    els['editor-title-input'].addEventListener('input', function () {
      state.editorTitle = els['editor-title-input'].value;
      state.editorTitleCustom = state.editorTitle.trim().length > 0;
    });
    els['editor-snap'].addEventListener('change', function () {
      state.editorSnap = els['editor-snap'].checked;
    });
    document.querySelectorAll('[data-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        loadEditorPreset(btn.getAttribute('data-preset'));
        render();
      });
    });
    els['btn-play-custom'].addEventListener('click', function () {
      var res = buildCustomDefFromEditor();
      if (res.errorKey) {
        setEditorFeedback(res.errorKey, null, true);
        render();
        return;
      }
      state.customStageDef = res.def;
      state.stageId = res.def.id;
      state.mode = 'play';
      resetPlayState(res.def);
      render();
    });
    els['btn-share-url'].addEventListener('click', function () {
      var res = buildCustomDefFromEditor();
      if (res.errorKey) {
        setEditorFeedback(res.errorKey, null, true);
        render();
        return;
      }
      var encoded = GM.encodeCustomGraph(res.def);
      var url = window.location.href.split('#')[0] + '#g=' + encoded;
      try {
        window.history.replaceState(null, '', '#g=' + encoded);
      } catch (e) { /* ignore on restricted file:// */ }

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () {
          setEditorFeedback('editor.urlCopied', null, false);
          render();
        }, function () {
          setEditorFeedback('editor.urlFallback', null, false);
          render();
        });
      } else {
        setEditorFeedback('editor.urlFallback', null, false);
        render();
      }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', function (ev) {
      if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'SELECT' || ev.target.tagName === 'TEXTAREA')) {
        return;
      }
      if (ev.key === 'z' || ev.key === 'Z') {
        undoMove();
      } else if (ev.key === 'r' || ev.key === 'R') {
        if (state.mode === 'puzzle') {
          resetPuzzleState(GT.getPuzzleById(state.puzzleId));
        } else if (state.mode === 'play') {
          resetPlayState(getActiveStageDef());
        }
        render();
      }
    });
  }

  function init() {
    cacheElements();
    I18n.applyDom(I18n.getLang());
    loadEditorPreset('starter');

    board = new GT.Board(els['board-svg'], {
      onMove: function (edgeId) {
        applyMove(edgeId, false);
      },
      onPredictNode: function (nodeId) {
        state.predictedNodeId = nodeId;
        state.predicting = false;
        Audio.playTick();
        render();
      },
      onEditorBgClick: function (wx, wy) {
        if (state.editorTool !== 'node') {
          state.editorSelectedNodeId = null;
          render();
          return;
        }
        if (state.editorNodes.length >= 16) {
          setEditorFeedback('editor.nodeLimit', null, true);
          render();
          return;
        }
        var x = snapCoord(wx, 0, 6);
        var y = snapCoord(wy, 0, 4);
        var tooClose = state.editorNodes.some(function (n) {
          return Math.hypot(n.x - x, n.y - y) < 0.35;
        });
        if (tooClose) return;
        var nid = nextEditorNodeId();
        var lbl = nextEditorLabel();
        state.editorNodes.push({ id: nid, x: x, y: y, label: lbl });
        if (state.editorNodes.length === 1) state.editorStartId = nid;
        setEditorFeedback('editor.nodeAdded', { label: lbl }, false);
        Audio.playTick();
        render();
      },
      onEditorMoveNode: function (nodeId, wx, wy) {
        var node = state.editorNodes.find(function (n) { return n.id === nodeId; });
        if (!node) return;
        node.x = snapCoord(wx, 0, 6);
        node.y = snapCoord(wy, 0, 4);
        render();
      },
      onEditorNodeClick: function (nodeId) {
        if (state.editorTool !== 'edge') return;
        if (!state.editorSelectedNodeId) {
          state.editorSelectedNodeId = nodeId;
          setEditorFeedback('editor.pickEdgeTarget', null, false);
        } else if (state.editorSelectedNodeId === nodeId) {
          state.editorSelectedNodeId = null;
          setEditorFeedback(null);
        } else {
          toggleEditorEdge(state.editorSelectedNodeId, nodeId);
          state.editorSelectedNodeId = null;
        }
        render();
      },
      onEditorSetStart: function (nodeId) {
        state.editorStartId = nodeId;
        setEditorFeedback('editor.startChanged', null, false);
        Audio.playTick();
        render();
      },
      onEditorDeleteNode: function (nodeId) {
        if (state.editorNodes.length <= 1) {
          setEditorFeedback('editor.keepOneNode', null, true);
          render();
          return;
        }
        state.editorNodes = state.editorNodes.filter(function (n) { return n.id !== nodeId; });
        state.editorEdges = state.editorEdges.filter(function (e) { return e[0] !== nodeId && e[1] !== nodeId; });
        if (state.editorStartId === nodeId) {
          state.editorStartId = state.editorNodes[0].id;
        }
        setEditorFeedback('editor.nodeRemoved', null, false);
        render();
      },
      onEditorDeleteEdge: function (idA, idB) {
        toggleEditorEdge(idA, idB);
        render();
      }
    });

    bindEvents();

    // Check URL hash for shared custom graph
    var hash = window.location.hash || '';
    if (hash.indexOf('#g=') === 0) {
      var decoded = GM.decodeCustomGraph(hash.slice(3));
      if (decoded) {
        decoded.isCustomDefault = true;
        decoded.customTitle = decoded.title;
        state.customStageDef = decoded;
        state.stageId = decoded.id;
        state.mode = 'play';
        resetPlayState(decoded);
        render();
        return;
      }
    }

    resetPlayState(GT.getStageById(GT.DEFAULT_STAGE_ID));
    render();
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
