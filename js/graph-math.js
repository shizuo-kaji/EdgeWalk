(function (global) {
  'use strict';

  var GT = (global.GraphTake = global.GraphTake || {});
  var MAX_EXACT_EDGES = 22;
  var MAX_EXACT_STATES = 120000;
  var EDGE_STRIDE = 4194304; // 2^22

  function buildGraph(def) {
    var nodes = def.nodes.map(function (n, idx) {
      return {
        idx: idx,
        id: String(n.id),
        label: n.label != null ? String(n.label) : String(n.id),
        x: Number(n.x),
        y: Number(n.y)
      };
    });
    var idToIdx = {};
    nodes.forEach(function (n) {
      idToIdx[n.id] = n.idx;
    });

    var adj = nodes.map(function () { return []; });
    var edges = [];
    var edgeMap = {};

    def.edges.forEach(function (pair) {
      var uId = Array.isArray(pair) ? pair[0] : pair.from;
      var vId = Array.isArray(pair) ? pair[1] : pair.to;
      var u = idToIdx[uId];
      var v = idToIdx[vId];
      if (u === undefined || v === undefined || u === v) return;
      var a = u < v ? u : v;
      var b = u < v ? v : u;
      var key = a + ':' + b;
      if (edgeMap[key] !== undefined) return;
      var eid = edges.length;
      edges.push({ id: eid, u: a, v: b, uId: nodes[a].id, vId: nodes[b].id });
      edgeMap[key] = eid;
      adj[a].push({ to: b, edgeId: eid });
      adj[b].push({ to: a, edgeId: eid });
    });

    var startIdx = idToIdx[def.start] !== undefined ? idToIdx[def.start] : 0;

    return {
      id: def.id || 'custom',
      title: def.title || '自作の盤面',
      nodes: nodes,
      edges: edges,
      adj: adj,
      idToIdx: idToIdx,
      edgeMap: edgeMap,
      startIdx: startIdx,
      startId: nodes[startIdx] ? nodes[startIdx].id : ''
    };
  }

  function getEdgeId(graph, uIdx, vIdx) {
    var a = uIdx < vIdx ? uIdx : vIdx;
    var b = uIdx < vIdx ? vIdx : uIdx;
    var id = graph.edgeMap[a + ':' + b];
    return id === undefined ? -1 : id;
  }

  function getRemainingDegrees(graph, usedMask) {
    var degs = new Array(graph.nodes.length);
    for (var i = 0; i < graph.nodes.length; i++) {
      var d = 0;
      var list = graph.adj[i];
      for (var j = 0; j < list.length; j++) {
        if ((usedMask & (1 << list[j].edgeId)) === 0) d++;
      }
      degs[i] = d;
    }
    return degs;
  }

  function getOddVertices(graph, usedMask) {
    var degs = getRemainingDegrees(graph, usedMask);
    var odds = [];
    for (var i = 0; i < degs.length; i++) {
      if (degs[i] % 2 === 1) odds.push(i);
    }
    return odds;
  }

  function getReachableVertices(graph, startIdx, usedMask) {
    var visited = new Array(graph.nodes.length);
    for (var i = 0; i < visited.length; i++) visited[i] = false;
    var queue = [startIdx];
    visited[startIdx] = true;
    var head = 0;
    while (head < queue.length) {
      var u = queue[head++];
      var list = graph.adj[u];
      for (var j = 0; j < list.length; j++) {
        var e = list[j];
        if ((usedMask & (1 << e.edgeId)) !== 0) continue;
        if (!visited[e.to]) {
          visited[e.to] = true;
          queue.push(e.to);
        }
      }
    }
    return visited;
  }

  /**
   * Exact parity rule for dead-end candidates from currentIdx:
   * - If v !== currentIdx: v can become a dead end iff remaining deg(v) is ODD (>= 1).
   * - If v === currentIdx: leaving v drops its degree by 1 immediately, so v can become
   *   a dead end later iff remaining deg(v) is EVEN (>= 2).
   * Only reachable vertices in the current unused-edge component are included.
   */
  function getDeadEndCandidates(graph, currentIdx, usedMask, includeUnreachable) {
    var degs = getRemainingDegrees(graph, usedMask);
    var reachable = getReachableVertices(graph, currentIdx, usedMask);
    var candidates = [];
    for (var v = 0; v < graph.nodes.length; v++) {
      if (!includeUnreachable && !reachable[v]) continue;
      if (v === currentIdx) {
        if (degs[v] >= 2 && degs[v] % 2 === 0) candidates.push(v);
      } else {
        if (degs[v] >= 1 && degs[v] % 2 === 1) candidates.push(v);
      }
    }
    return candidates;
  }

  function countRemainingEdges(graph, usedMask) {
    var c = 0;
    for (var eid = 0; eid < graph.edges.length; eid++) {
      if ((usedMask & (1 << eid)) === 0) c++;
    }
    return c;
  }

  function isConnected(graph) {
    if (graph.nodes.length === 0) return false;
    var vis = getReachableVertices(graph, graph.startIdx, 0);
    for (var i = 0; i < vis.length; i++) {
      if (!vis[i]) return false;
    }
    return true;
  }

  function findBridges(graph, usedMask) {
    var n = graph.nodes.length;
    var disc = new Array(n);
    var low = new Array(n);
    for (var i = 0; i < n; i++) {
      disc[i] = -1;
      low[i] = 0;
    }
    var timer = 0;
    var bridges = [];

    function dfs(u, parentEdge) {
      disc[u] = low[u] = timer++;
      var list = graph.adj[u];
      for (var j = 0; j < list.length; j++) {
        var e = list[j];
        if ((usedMask & (1 << e.edgeId)) !== 0) continue;
        if (e.edgeId === parentEdge) continue;
        var v = e.to;
        if (disc[v] === -1) {
          dfs(v, e.edgeId);
          if (low[v] < low[u]) low[u] = low[v];
          if (low[v] > disc[u]) bridges.push(e.edgeId);
        } else {
          if (disc[v] < low[u]) low[u] = disc[v];
        }
      }
    }

    for (var v = 0; v < n; v++) {
      if (disc[v] === -1) dfs(v, -1);
    }
    return bridges;
  }

  function checkBipartite(graph, usedMask, wholeGraph) {
    var n = graph.nodes.length;
    var colors = new Array(n);
    var parent = new Array(n);
    var depth = new Array(n);
    for (var i = 0; i < n; i++) {
      colors[i] = -1;
      parent[i] = -1;
      depth[i] = 0;
    }
    var mask = wholeGraph ? 0 : (usedMask || 0);
    var oddCycle = null;
    var isBipartite = true;

    for (var start = 0; start < n; start++) {
      if (colors[start] !== -1) continue;
      colors[start] = 0;
      var queue = [start];
      var head = 0;
      while (head < queue.length) {
        var u = queue[head++];
        var list = graph.adj[u];
        for (var j = 0; j < list.length; j++) {
          var e = list[j];
          if ((mask & (1 << e.edgeId)) !== 0) continue;
          var v = e.to;
          if (colors[v] === -1) {
            colors[v] = 1 - colors[u];
            parent[v] = u;
            depth[v] = depth[u] + 1;
            queue.push(v);
          } else if (colors[v] === colors[u]) {
            isBipartite = false;
            if (!oddCycle) {
              var pA = [];
              var pB = [];
              var a = u;
              var b = v;
              while (depth[a] > depth[b]) { pA.push(a); a = parent[a]; }
              while (depth[b] > depth[a]) { pB.push(b); b = parent[b]; }
              while (a !== b) { pA.push(a); pB.push(b); a = parent[a]; b = parent[b]; }
              pA.push(a);
              pB.reverse();
              oddCycle = pA.concat(pB);
            }
          }
        }
      }
    }

    return {
      isBipartite: isBipartite,
      colors: colors,
      oddCycle: oddCycle
    };
  }

  function getLegalMoves(graph, u, usedMask) {
    var list = graph.adj[u];
    var moves = [];
    for (var j = 0; j < list.length; j++) {
      var e = list[j];
      if ((usedMask & (1 << e.edgeId)) === 0) {
        moves.push({ edgeId: e.edgeId, to: e.to });
      }
    }
    return moves;
  }

  function isBetterOutcome(cand, best) {
    if (!best) return true;
    if (cand.win !== best.win) return cand.win;
    if (cand.win) return cand.depth < best.depth;
    return cand.depth > best.depth;
  }

  function evaluateHeuristic(graph, u, usedMask, ruleMode) {
    var degs = getRemainingDegrees(graph, usedMask);
    var legal = getLegalMoves(graph, u, usedMask);
    if (legal.length === 0) {
      return ruleMode === 'misere' ? 100 : -100;
    }
    var score = 0;
    // Slight preference for keeping mobility and odd traps away from opponent
    for (var i = 0; i < legal.length; i++) {
      var to = legal[i].to;
      if (degs[to] === 1) {
        score += (ruleMode === 'misere' ? -3 : 4);
      } else if (degs[to] % 2 === 0) {
        score += 1;
      }
    }
    return score;
  }

  function solvePosition(graph, u, usedMask, ruleMode, options) {
    var opts = options || {};
    var maxStates = opts.maxStates || MAX_EXACT_STATES;
    var mode = ruleMode === 'normal' ? 'normal' : 'misere';
    var memo = opts.memo || new Map();
    var canExact = graph.edges.length <= MAX_EXACT_EDGES;
    var hitLimit = false;
    var statesVisited = 0;

    function solveRec(curr, mask) {
      var moves = getLegalMoves(graph, curr, mask);
      if (moves.length === 0) {
        return { win: mode === 'misere', depth: 0 };
      }
      var key = curr * EDGE_STRIDE + mask;
      var cached = memo.get(key);
      if (cached !== undefined) return cached;

      if (statesVisited >= maxStates) {
        hitLimit = true;
        return null;
      }
      statesVisited++;

      var best = null;
      for (var i = 0; i < moves.length; i++) {
        var mv = moves[i];
        var child = solveRec(mv.to, mask | (1 << mv.edgeId));
        if (!child) return null;
        var cand = { win: !child.win, depth: child.depth + 1 };
        if (isBetterOutcome(cand, best)) {
          best = cand;
          // Keep searching only if we want exact shortest win? Actually fast cutoff for win=true
          // is NOT optimal for depth, so only skip cutoff when graph is small; otherwise cutoff
          if (opts.fastWinOnly && best.win) {
            memo.set(key, best);
            return best;
          }
        }
      }
      memo.set(key, best);
      return best;
    }

    var legal = getLegalMoves(graph, u, usedMask);
    if (legal.length === 0) {
      return {
        win: mode === 'misere',
        depth: 0,
        exact: true,
        states: 0,
        evaluatedMoves: []
      };
    }

    var evaluatedMoves = [];
    if (canExact) {
      for (var i = 0; i < legal.length; i++) {
        var mv = legal[i];
        var child = solveRec(mv.to, usedMask | (1 << mv.edgeId));
        if (!child || hitLimit) {
          hitLimit = true;
          break;
        }
        evaluatedMoves.push({
          edgeId: mv.edgeId,
          to: mv.to,
          toId: graph.nodes[mv.to].id,
          toLabel: graph.nodes[mv.to].label,
          win: !child.win,
          depth: child.depth + 1,
          exact: true
        });
      }
    } else {
      hitLimit = true;
    }

    if (hitLimit) {
      // Graceful depth-limited fallback for oversized custom graphs
      var depthLimit = 6;
      var fbMoves = [];
      function negamax(curr, mask, d) {
        var mvs = getLegalMoves(graph, curr, mask);
        if (mvs.length === 0) return mode === 'misere' ? 100 + d : -100 - d;
        if (d === 0) return evaluateHeuristic(graph, curr, mask, mode);
        var bestScore = -1e9;
        for (var k = 0; k < mvs.length; k++) {
          var sc = -negamax(mvs[k].to, mask | (1 << mvs[k].edgeId), d - 1);
          if (sc > bestScore) bestScore = sc;
        }
        return bestScore;
      }
      for (var j = 0; j < legal.length; j++) {
        var lmv = legal[j];
        var score = -negamax(lmv.to, usedMask | (1 << lmv.edgeId), depthLimit - 1);
        fbMoves.push({
          edgeId: lmv.edgeId,
          to: lmv.to,
          toId: graph.nodes[lmv.to].id,
          toLabel: graph.nodes[lmv.to].label,
          win: score > 0,
          score: score,
          depth: depthLimit,
          exact: false
        });
      }
      fbMoves.sort(function (a, b) { return b.score - a.score; });
      return {
        win: fbMoves.length > 0 ? fbMoves[0].win : (mode === 'misere'),
        depth: depthLimit,
        exact: false,
        states: statesVisited,
        evaluatedMoves: fbMoves
      };
    }

    evaluatedMoves.sort(function (a, b) {
      if (a.win !== b.win) return a.win ? -1 : 1;
      if (a.win) return a.depth - b.depth;
      return b.depth - a.depth;
    });

    return {
      win: evaluatedMoves[0].win,
      depth: evaluatedMoves[0].depth,
      exact: true,
      states: statesVisited,
      evaluatedMoves: evaluatedMoves
    };
  }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function chooseCpuMove(graph, u, usedMask, ruleMode, difficulty) {
    var legal = getLegalMoves(graph, u, usedMask);
    if (legal.length === 0) return null;
    if (legal.length === 1) return legal[0];

    var diff = difficulty || 'steady';
    var mode = ruleMode === 'normal' ? 'normal' : 'misere';

    if (diff === 'gentle') {
      // Avoid immediate 1-ply dead end ~60% of the time in misere so beginners have a lively game
      var nonImmediate = legal.filter(function (mv) {
        var nextMoves = getLegalMoves(graph, mv.to, usedMask | (1 << mv.edgeId));
        return mode === 'misere' ? nextMoves.length > 0 : nextMoves.length === 0 || nextMoves.length > 0;
      });
      if (mode === 'misere' && nonImmediate.length > 0 && Math.random() < 0.7) {
        return pickRandom(nonImmediate);
      }
      return pickRandom(legal);
    }

    var solved = solvePosition(graph, u, usedMask, mode);
    var mvs = solved.evaluatedMoves;
    if (!mvs || mvs.length === 0) return pickRandom(legal);

    if (diff === 'exact') {
      var best = mvs[0];
      var tied = mvs.filter(function (m) {
        return m.exact === best.exact && m.win === best.win && m.depth === best.depth;
      });
      return pickRandom(tied);
    }

    // 'steady' (じっくり): take immediate wins; otherwise play optimal ~55%, else avoid immediate blunder
    var immediateWin = mvs.find(function (m) { return m.exact && m.win && m.depth === 1; });
    if (immediateWin) return immediateWin;

    var winners = mvs.filter(function (m) { return m.win; });
    if (winners.length > 0 && Math.random() < 0.6) {
      return pickRandom(winners);
    }

    var safe = mvs.filter(function (m) {
      var nextMoves = getLegalMoves(graph, m.to, usedMask | (1 << m.edgeId));
      return mode === 'misere' ? nextMoves.length > 0 : true;
    });
    if (safe.length > 0) return pickRandom(safe);
    return mvs[0];
  }

  function analyzeGameHistory(graph, startIdx, moveEdgeIds, ruleMode) {
    var mode = ruleMode === 'normal' ? 'normal' : 'misere';
    var memo = new Map();
    var plies = [];
    var curr = startIdx;
    var mask = 0;
    var turningPoint = null;

    for (var i = 0; i < moveEdgeIds.length; i++) {
      var eid = moveEdgeIds[i];
      var edge = graph.edges[eid];
      var to = edge.u === curr ? edge.v : edge.u;
      var player = i % 2 === 0 ? 1 : 2;

      var before = solvePosition(graph, curr, mask, mode, { memo: memo });
      var playedEval = null;
      for (var j = 0; j < before.evaluatedMoves.length; j++) {
        if (before.evaluatedMoves[j].edgeId === eid) {
          playedEval = before.evaluatedMoves[j];
          break;
        }
      }
      var bestMoves = before.evaluatedMoves.filter(function (m) { return m.win; });
      var isMistake = before.exact && before.win && playedEval && !playedEval.win;

      var entry = {
        ply: i + 1,
        player: player,
        fromIdx: curr,
        toIdx: to,
        fromLabel: graph.nodes[curr].label,
        toLabel: graph.nodes[to].label,
        edgeId: eid,
        beforeWin: before.win,
        afterWinForMover: playedEval ? playedEval.win : false,
        exact: before.exact,
        bestMoves: bestMoves.map(function (m) {
          return { edgeId: m.edgeId, to: m.to, toLabel: m.toLabel };
        }),
        isTurningPoint: false
      };

      if (isMistake && !turningPoint) {
        entry.isTurningPoint = true;
        turningPoint = entry;
      }

      plies.push(entry);
      mask |= (1 << eid);
      curr = to;
    }

    var startEval = solvePosition(graph, startIdx, 0, mode, { memo: memo });
    return {
      startWinForP1: startEval.win,
      startExact: startEval.exact,
      plies: plies,
      turningPoint: turningPoint
    };
  }

  function hasEdgeCrossing(graph) {
    function segIntersect(p1, p2, p3, p4) {
      if ((p1.x === p3.x && p1.y === p3.y) || (p1.x === p4.x && p1.y === p4.y) ||
          (p2.x === p3.x && p2.y === p3.y) || (p2.x === p4.x && p2.y === p4.y)) {
        return false;
      }
      function ccw(a, b, c) {
        return (c.y - a.y) * (b.x - a.x) - (b.y - a.y) * (c.x - a.x);
      }
      var d1 = ccw(p3, p4, p1);
      var d2 = ccw(p3, p4, p2);
      var d3 = ccw(p1, p2, p3);
      var d4 = ccw(p1, p2, p4);
      return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
             ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
    }
    var count = 0;
    for (var i = 0; i < graph.edges.length; i++) {
      for (var j = i + 1; j < graph.edges.length; j++) {
        var e1 = graph.edges[i];
        var e2 = graph.edges[j];
        if (e1.u === e2.u || e1.u === e2.v || e1.v === e2.u || e1.v === e2.v) continue;
        if (segIntersect(graph.nodes[e1.u], graph.nodes[e1.v], graph.nodes[e2.u], graph.nodes[e2.v])) {
          count++;
        }
      }
    }
    return count;
  }

  function utf8ToBase64Url(str) {
    var bytes;
    if (typeof TextEncoder !== 'undefined') {
      bytes = new TextEncoder().encode(str);
    } else {
      var enc = unescape(encodeURIComponent(str));
      bytes = new Array(enc.length);
      for (var i = 0; i < enc.length; i++) bytes[i] = enc.charCodeAt(i);
    }
    var bin = '';
    for (var j = 0; j < bytes.length; j++) bin += String.fromCharCode(bytes[j]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function base64UrlToUtf8(b64u) {
    var b64 = b64u.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    if (typeof TextDecoder !== 'undefined') {
      return new TextDecoder().decode(bytes);
    }
    var s = '';
    for (var j = 0; j < bytes.length; j++) s += String.fromCharCode(bytes[j]);
    return decodeURIComponent(escape(s));
  }

  function encodeCustomGraph(data) {
    var nodes = data.nodes.map(function (n) {
      return [
        String(n.id),
        Math.round(Number(n.x) * 100) / 100,
        Math.round(Number(n.y) * 100) / 100,
        String(n.label != null ? n.label : n.id)
      ];
    });
    var idToPos = {};
    nodes.forEach(function (n, idx) { idToPos[n[0]] = idx; });
    var edges = [];
    var seen = {};
    data.edges.forEach(function (pair) {
      var a = idToPos[Array.isArray(pair) ? pair[0] : pair.from];
      var b = idToPos[Array.isArray(pair) ? pair[1] : pair.to];
      if (a === undefined || b === undefined || a === b) return;
      var lo = a < b ? a : b;
      var hi = a < b ? b : a;
      var key = lo + ':' + hi;
      if (seen[key]) return;
      seen[key] = true;
      edges.push([lo, hi]);
    });
    var payload = {
      v: 1,
      t: String(data.title || '自作の盤面').slice(0, 32),
      n: nodes,
      e: edges,
      s: idToPos[data.start] !== undefined ? idToPos[data.start] : 0
    };
    return utf8ToBase64Url(JSON.stringify(payload));
  }

  function decodeCustomGraph(hashStr) {
    try {
      if (!hashStr || typeof hashStr !== 'string' || hashStr.length > 4000) return null;
      var raw = base64UrlToUtf8(hashStr);
      var payload = JSON.parse(raw);
      if (!payload || payload.v !== 1 || !Array.isArray(payload.n) || !Array.isArray(payload.e)) {
        return null;
      }
      if (payload.n.length < 2 || payload.n.length > 16) return null;
      if (payload.e.length < 1 || payload.e.length > MAX_EXACT_EDGES) return null;

      var nodes = [];
      var seenIds = {};
      for (var i = 0; i < payload.n.length; i++) {
        var row = payload.n[i];
        if (!Array.isArray(row) || row.length < 3) return null;
        var id = String(row[0]).slice(0, 12);
        var x = Number(row[1]);
        var y = Number(row[2]);
        var label = row[3] != null ? String(row[3]).slice(0, 6) : id;
        if (!id || seenIds[id] || !isFinite(x) || !isFinite(y)) return null;
        if (Math.abs(x) > 100 || Math.abs(y) > 100) return null;
        seenIds[id] = true;
        nodes.push({ id: id, x: x, y: y, label: label });
      }

      var edges = [];
      var seenEdges = {};
      for (var j = 0; j < payload.e.length; j++) {
        var pair = payload.e[j];
        if (!Array.isArray(pair) || pair.length !== 2) return null;
        var a = pair[0];
        var b = pair[1];
        if (!Number.isInteger(a) || !Number.isInteger(b)) return null;
        if (a < 0 || b < 0 || a >= nodes.length || b >= nodes.length || a === b) return null;
        var lo = a < b ? a : b;
        var hi = a < b ? b : a;
        var key = lo + ':' + hi;
        if (seenEdges[key]) continue;
        seenEdges[key] = true;
        edges.push([nodes[lo].id, nodes[hi].id]);
      }

      if (edges.length < 1) return null;
      var sIdx = Number.isInteger(payload.s) && payload.s >= 0 && payload.s < nodes.length ? payload.s : 0;
      var def = {
        id: 'custom-shared',
        title: String(payload.t || '共有された盤面').slice(0, 32),
        description: 'URLから読み込んだ自作の盤面です。',
        goalSummary: '次数・奇点・二部性などを観察して遊んでみてください。',
        conceptTag: '自作盤面',
        nodes: nodes,
        edges: edges,
        start: nodes[sIdx].id,
        hints: [
          '「次数・奇点」レンズをオンにして、奇数本の辺を持つ点を探してみましょう。',
          'すべての辺が2色に分かれるか（二部グラフか）、「橋」があるかを確認すると見通しがよくなります。',
          '「ヒント」や対局後の振り返りで、この盤面が先手有利か後手有利かを確かめてみましょう。'
        ]
      };
      var g = buildGraph(def);
      if (!isConnected(g)) return null;
      return def;
    } catch (e) {
      return null;
    }
  }

  GT.GraphMath = {
    MAX_EXACT_EDGES: MAX_EXACT_EDGES,
    buildGraph: buildGraph,
    getEdgeId: getEdgeId,
    getRemainingDegrees: getRemainingDegrees,
    getOddVertices: getOddVertices,
    getReachableVertices: getReachableVertices,
    getDeadEndCandidates: getDeadEndCandidates,
    countRemainingEdges: countRemainingEdges,
    isConnected: isConnected,
    findBridges: findBridges,
    checkBipartite: checkBipartite,
    getLegalMoves: getLegalMoves,
    solvePosition: solvePosition,
    chooseCpuMove: chooseCpuMove,
    analyzeGameHistory: analyzeGameHistory,
    hasEdgeCrossing: hasEdgeCrossing,
    encodeCustomGraph: encodeCustomGraph,
    decodeCustomGraph: decodeCustomGraph
  };
})(window);
