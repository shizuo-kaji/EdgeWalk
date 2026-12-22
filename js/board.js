(function (global) {
  'use strict';

  var GT = (global.GraphTake = global.GraphTake || {});
  var SVG_NS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs, parent) {
    var node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (var k in attrs) {
        if (attrs.hasOwnProperty(k) && attrs[k] !== undefined && attrs[k] !== null) {
          node.setAttribute(k, String(attrs[k]));
        }
      }
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function starPath(cx, cy, outerR, innerR) {
    var pts = [];
    for (var i = 0; i < 10; i++) {
      var angle = -Math.PI / 2 + (i * Math.PI) / 5;
      var r = i % 2 === 0 ? outerR : innerR;
      pts.push((cx + r * Math.cos(angle)).toFixed(2) + ',' + (cy + r * Math.sin(angle)).toFixed(2));
    }
    return 'M' + pts.join('L') + 'Z';
  }

  function Board(svgEl, callbacks) {
    this.svg = svgEl;
    this.cb = callbacks || {};
    this.vbW = 640;
    this.vbH = 400;
    this.hoverEdgeId = -1;
    this.hoverNodeIdx = -1;
    this.lastTransform = null;
    this.dragState = null;

    this.svg.setAttribute('viewBox', '0 0 ' + this.vbW + ' ' + this.vbH);
    this.svg.innerHTML = '';

    this.gGrid = el('g', { class: 'layer-grid' }, this.svg);
    this.gEdges = el('g', { class: 'layer-edges' }, this.svg);
    this.gEdgeMarks = el('g', { class: 'layer-edge-marks' }, this.svg);
    this.gNodes = el('g', { class: 'layer-nodes' }, this.svg);
    this.gToken = el('g', { class: 'layer-token' }, this.svg);
    this.gOverlays = el('g', { class: 'layer-overlays' }, this.svg);
    this.gHit = el('g', { class: 'layer-hit' }, this.svg);

    this.tokenGroup = el('g', { class: 'svg-token' }, this.gToken);
    el('circle', {
      cx: 0, cy: 0, r: 14,
      fill: 'rgba(252,250,245,0.9)',
      stroke: '#2f2a24',
      'stroke-width': 2
    }, this.tokenGroup);
    this.tokenInner = el('circle', {
      cx: 0, cy: 0, r: 8.5,
      fill: '#b95d3e'
    }, this.tokenGroup);

    this._bindGlobalPointer();
  }

  Board.prototype._bindGlobalPointer = function () {
    var self = this;

    this.svg.addEventListener('pointermove', function (ev) {
      if (!self.dragState) return;
      var pt = self._clientToSvg(ev.clientX, ev.clientY);
      self.dragState.moved = Math.hypot(pt.x - self.dragState.startX, pt.y - self.dragState.startY) > 5;
      if (self.dragState.mode === 'move' && self.dragState.moved && self.cb.onEditorMoveNode) {
        var world = self._svgToWorld(pt.x, pt.y);
        self.cb.onEditorMoveNode(self.dragState.nodeId, world.x, world.y, false);
      } else if (self.dragState.mode === 'edge' && self.dragState.line) {
        self.dragState.line.setAttribute('x2', pt.x);
        self.dragState.line.setAttribute('y2', pt.y);
      }
    });

    this.svg.addEventListener('pointerup', function (ev) {
      if (!self.dragState) return;
      var ds = self.dragState;
      self.dragState = null;
      if (ds.line && ds.line.parentNode) ds.line.parentNode.removeChild(ds.line);
      var pt = self._clientToSvg(ev.clientX, ev.clientY);
      if (ds.mode === 'move' && ds.moved && self.cb.onEditorMoveNode) {
        var world = self._svgToWorld(pt.x, pt.y);
        self.cb.onEditorMoveNode(ds.nodeId, world.x, world.y, true);
      }
    });

    this.svg.addEventListener('pointerdown', function (ev) {
      if (!self.currentState || self.currentState.mode !== 'editor') return;
      if (ev.target !== self.svg && !ev.target.classList.contains('editor-bg-hit')) return;
      var pt = self._clientToSvg(ev.clientX, ev.clientY);
      var world = self._svgToWorld(pt.x, pt.y);
      if (self.cb.onEditorBgClick) {
        self.cb.onEditorBgClick(world.x, world.y);
      }
    });
  };

  Board.prototype._clientToSvg = function (clientX, clientY) {
    var rect = this.svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
    var scale = Math.min(rect.width / this.vbW, rect.height / this.vbH);
    var offsetX = (rect.width - this.vbW * scale) / 2;
    var offsetY = (rect.height - this.vbH * scale) / 2;
    return {
      x: (clientX - rect.left - offsetX) / scale,
      y: (clientY - rect.top - offsetY) / scale
    };
  };

  Board.prototype._computeTransform = function (nodes, isEditor) {
    if (isEditor) {
      // Fixed logical drafting area [0..6] x [0..4] for easy placement
      var padX = 56;
      var padY = 48;
      var usableW = this.vbW - padX * 2;
      var usableH = this.vbH - padY * 2;
      return {
        scale: Math.min(usableW / 6, usableH / 4),
        ox: padX + (usableW - 6 * Math.min(usableW / 6, usableH / 4)) / 2,
        oy: padY + (usableH - 4 * Math.min(usableW / 6, usableH / 4)) / 2,
        minX: 0,
        minY: 0
      };
    }

    if (!nodes || nodes.length === 0) {
      return { scale: 100, ox: 80, oy: 60, minX: 0, minY: 0 };
    }
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].x < minX) minX = nodes[i].x;
      if (nodes[i].x > maxX) maxX = nodes[i].x;
      if (nodes[i].y < minY) minY = nodes[i].y;
      if (nodes[i].y > maxY) maxY = nodes[i].y;
    }
    var spanX = Math.max(maxX - minX, 1);
    var spanY = Math.max(maxY - minY, 1);
    var marginX = 76;
    var marginY = 66;
    var scale = Math.min((this.vbW - marginX * 2) / spanX, (this.vbH - marginY * 2) / spanY);
    var drawW = spanX * scale;
    var drawH = spanY * scale;
    return {
      scale: scale,
      ox: (this.vbW - drawW) / 2,
      oy: (this.vbH - drawH) / 2,
      minX: minX,
      minY: minY
    };
  };

  Board.prototype._worldToSvg = function (x, y, tf) {
    var t = tf || this.lastTransform;
    return {
      x: t.ox + (x - t.minX) * t.scale,
      y: t.oy + (y - t.minY) * t.scale
    };
  };

  Board.prototype._svgToWorld = function (sx, sy) {
    var t = this.lastTransform;
    return {
      x: t.minX + (sx - t.ox) / t.scale,
      y: t.minY + (sy - t.oy) / t.scale
    };
  };

  Board.prototype.render = function (state) {
    this.currentState = state;
    var isEditor = state.mode === 'editor';
    var graph = state.graph;
    var tf = this._computeTransform(graph.nodes, isEditor);
    this.lastTransform = tf;

    this.gGrid.innerHTML = '';
    this.gEdges.innerHTML = '';
    this.gEdgeMarks.innerHTML = '';
    this.gNodes.innerHTML = '';
    this.gOverlays.innerHTML = '';
    this.gHit.innerHTML = '';

    // Background hit target for editor
    if (isEditor) {
      el('rect', {
        x: 0, y: 0, width: this.vbW, height: this.vbH,
        fill: 'transparent',
        class: 'editor-bg-hit'
      }, this.gGrid);
      // Draw subtle drafting snap grid dots
      for (var gx = 0; gx <= 12; gx++) {
        for (var gy = 0; gy <= 8; gy++) {
          var gp = this._worldToSvg(gx * 0.5, gy * 0.5, tf);
          var major = gx % 2 === 0 && gy % 2 === 0;
          el('circle', {
            cx: gp.x, cy: gp.y,
            r: major ? 2.1 : 1.1,
            fill: major ? 'rgba(90,126,160,0.34)' : 'rgba(90,126,160,0.16)',
            'pointer-events': 'none'
          }, this.gGrid);
        }
      }
    }

    var coords = graph.nodes.map(function (n) {
      return this._worldToSvg(n.x, n.y, tf);
    }, this);

    var lenses = state.lenses || {};
    var usedMask = state.usedMask || 0;
    var edgeOwners = state.edgeOwners || {};
    var edgePly = state.edgePly || {};
    var legalMap = {};
    var legalList = state.legalMoves || [];
    for (var li = 0; li < legalList.length; li++) {
      legalMap[legalList[li].edgeId] = legalList[li];
    }
    var bridgeSet = {};
    if (lenses.bridges && state.bridges) {
      state.bridges.forEach(function (bid) { bridgeSet[bid] = true; });
    }
    var evalMap = {};
    if (state.moveEvals) {
      state.moveEvals.forEach(function (ev) { evalMap[ev.edgeId] = ev; });
    }
    var degs = state.remainingDegrees || [];
    var candSet = {};
    if (state.deadEndCandidates) {
      state.deadEndCandidates.forEach(function (idx) { candSet[idx] = true; });
    }
    var bipart = state.bipartiteInfo || null;
    var activePlayer = state.currentPlayer || 1;
    var lastEdgeId = state.lastEdgeId !== undefined ? state.lastEdgeId : -1;
    var interactivePlay = !isEditor && state.interactive;
    var labels = state.labels || {};
    var bridgeTag = labels.bridgeTag || '橋';
    var predictTag = labels.predictTag || '予想';

    // 1. Render Edges
    var edgeEls = {};
    var self = this;

    for (var ei = 0; ei < graph.edges.length; ei++) {
      var e = graph.edges[ei];
      var p1 = coords[e.u];
      var p2 = coords[e.v];
      var isUsed = (usedMask & (1 << e.id)) !== 0;
      var owner = edgeOwners[e.id];
      var isLegal = interactivePlay && legalMap[e.id] !== undefined;
      var isBridge = !!bridgeSet[e.id] && !isUsed;
      var cls = 'svg-edge ';

      if (isUsed) {
        cls += owner === 2 ? 'used-p2' : 'used-p1';
        if (e.id === lastEdgeId) cls += ' last-move';
      } else if (isBridge) {
        cls += 'bridge';
      } else if (isLegal) {
        cls += 'legal';
      } else {
        cls += 'unused';
      }

      var lineEl = el('line', {
        x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
        class: cls
      }, this.gEdges);
      edgeEls[e.id] = lineEl;

      // Subtle guide halo under legal moves
      if (isLegal && !state.predicting) {
        el('line', {
          x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
          stroke: activePlayer === 2 ? 'rgba(47,109,115,0.12)' : 'rgba(185,93,62,0.12)',
          'stroke-width': 10,
          'stroke-linecap': 'round',
          'pointer-events': 'none'
        }, this.gGrid);
      }

      // Colorblind-safe ink tick marks + optional move number on used edges
      var mx = (p1.x + p2.x) / 2;
      var my = (p1.y + p2.y) / 2;
      var dx = p2.x - p1.x;
      var dy = p2.y - p1.y;
      var len = Math.hypot(dx, dy) || 1;
      var nx = -dy / len;
      var ny = dx / len;
      var ux = dx / len;
      var uy = dy / len;

      if (isUsed) {
        var tickColor = owner === 2 ? '#2f6d73' : '#b95d3e';
        if (lenses.moveNumbers && edgePly[e.id]) {
          el('circle', {
            cx: mx, cy: my, r: 9.5,
            fill: '#fcfaf5',
            stroke: tickColor,
            'stroke-width': 1.6
          }, this.gEdgeMarks);
          var mt = el('text', {
            x: mx, y: my + 0.5,
            fill: tickColor,
            class: 'svg-ply-text'
          }, this.gEdgeMarks);
          mt.textContent = String(edgePly[e.id]);
        } else if (owner === 1) {
          // Single slash tick
          el('line', {
            x1: mx - nx * 6.5 - ux * 1.5, y1: my - ny * 6.5 - uy * 1.5,
            x2: mx + nx * 6.5 + ux * 1.5, y2: my + ny * 6.5 + uy * 1.5,
            stroke: '#fcfaf5',
            'stroke-width': 4.4,
            'stroke-linecap': 'round'
          }, this.gEdgeMarks);
          el('line', {
            x1: mx - nx * 6.2 - ux * 1.4, y1: my - ny * 6.2 - uy * 1.4,
            x2: mx + nx * 6.2 + ux * 1.4, y2: my + ny * 6.2 + uy * 1.4,
            stroke: tickColor,
            'stroke-width': 2.2,
            'stroke-linecap': 'round'
          }, this.gEdgeMarks);
        } else if (owner === 2) {
          // Double slash tick
          [-3.4, 3.4].forEach(function (off) {
            var cx = mx + ux * off;
            var cy = my + uy * off;
            el('line', {
              x1: cx - nx * 6.2, y1: cy - ny * 6.2,
              x2: cx + nx * 6.2, y2: cy + ny * 6.2,
              stroke: '#fcfaf5',
              'stroke-width': 4.0,
              'stroke-linecap': 'round'
            }, self.gEdgeMarks);
            el('line', {
              x1: cx - nx * 5.8, y1: cy - ny * 5.8,
              x2: cx + nx * 5.8, y2: cy + ny * 5.8,
              stroke: tickColor,
              'stroke-width': 2.1,
              'stroke-linecap': 'round'
            }, self.gEdgeMarks);
          });
        }
      } else if (isBridge) {
        // Subtle bridge pill on midpoint, sized dynamically for ja/en label
        var pillW = Math.max(20, Math.round(bridgeTag.length * 7.2 + 10));
        el('rect', {
          x: mx - pillW / 2, y: my - 9, width: pillW, height: 18, rx: 5,
          fill: '#f4e8d1',
          stroke: '#a87528',
          'stroke-width': 1.2
        }, this.gEdgeMarks);
        var bt = el('text', { x: mx, y: my + 0.5, class: 'svg-bridge-tag' }, this.gEdgeMarks);
        bt.textContent = bridgeTag;
      }

      // Evaluation marker (hint/review mode)
      if (!isUsed && evalMap[e.id] && state.showMoveEval) {
        var evObj = evalMap[e.id];
        var ex = mx + nx * (isBridge ? 17 : 0);
        var ey = my + ny * (isBridge ? 17 : 0);
        var good = !!evObj.win;
        el('circle', {
          cx: ex, cy: ey, r: 8,
          fill: good ? '#4c7559' : '#c4b7a2',
          stroke: '#fcfaf5',
          'stroke-width': 1.6
        }, this.gOverlays);
        var et = el('text', {
          x: ex, y: ey + 0.5,
          fill: '#fcfaf5',
          'font-size': '10px',
          'font-weight': '700',
          'text-anchor': 'middle',
          'dominant-baseline': 'central',
          'pointer-events': 'none'
        }, this.gOverlays);
        et.textContent = good ? '○' : '×';
      }

      // Turning-point suggested move highlight during replay
      if (state.suggestedEdgeIds && state.suggestedEdgeIds.indexOf(e.id) !== -1) {
        el('line', {
          x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
          stroke: '#4c7559',
          'stroke-width': 5.5,
          'stroke-dasharray': '8 5',
          'stroke-linecap': 'round',
          opacity: 0.85,
          'pointer-events': 'none'
        }, this.gOverlays);
      }
    }

    // 2. Render Nodes
    var nodeReachable = {};
    if (interactivePlay) {
      for (var rli = 0; rli < legalList.length; rli++) {
        nodeReachable[legalList[rli].to] = legalList[rli].edgeId;
      }
    }

    for (var ni = 0; ni < graph.nodes.length; ni++) {
      var n = graph.nodes[ni];
      var pos = coords[ni];
      var deg = degs[ni] !== undefined ? degs[ni] : graph.adj[ni].length;
      var isStart = ni === graph.startIdx;
      var isCurrent = !isEditor && ni === state.currentIdx;
      var isCand = !isEditor && lenses.deadEnd && !!candSet[ni];
      var isOdd = deg % 2 === 1;
      var isSelectedEdgeStart = isEditor && state.editorSelectedNodeId === n.id;

      // Dotted halo for odd vertex or dead-end candidate
      if ((lenses.degrees && isOdd && deg > 0) || isCand) {
        el('circle', {
          cx: pos.x, cy: pos.y,
          r: isCand ? 22 : 18,
          fill: 'none',
          stroke: isCand ? '#b95d3e' : '#a87528',
          'stroke-width': isCand ? 2.2 : 1.7,
          'stroke-dasharray': isCand ? '3 3' : '2 3',
          'pointer-events': 'none'
        }, this.gNodes);
      }

      // Prediction pin ring
      if (state.predictedNodeId === n.id && !isEditor) {
        var pinG = el('g', { class: 'svg-predict-pin' }, this.gOverlays);
        el('circle', {
          cx: pos.x, cy: pos.y, r: 24,
          fill: 'rgba(168,117,40,0.08)',
          stroke: '#a87528',
          'stroke-width': 2
        }, pinG);
        var pinLabel = el('text', {
          x: pos.x, y: pos.y - 29,
          fill: '#8f6019',
          'font-size': '10px',
          'font-weight': '600',
          'text-anchor': 'middle',
          stroke: '#fcfaf5',
          'stroke-width': 3,
          'stroke-linejoin': 'round',
          'paint-order': 'stroke fill'
        }, pinG);
        pinLabel.textContent = predictTag;
      }

      // Selected ring in editor
      if (isSelectedEdgeStart) {
        el('circle', {
          cx: pos.x, cy: pos.y, r: 20,
          fill: 'rgba(90,126,160,0.14)',
          stroke: '#3f6a94',
          'stroke-width': 2
        }, this.gNodes);
      }

      // Node fill color
      var fill = '#fcfaf5';
      var stroke = '#5a7ea0';
      var strokeW = 2;
      var radius = lenses.degrees ? 12.5 : (nodeReachable[ni] !== undefined ? 9.5 : 6.5);

      if (lenses.bipartite && bipart && bipart.isBipartite && bipart.colors[ni] >= 0) {
        if (bipart.colors[ni] === 0) {
          fill = '#e8ddd0';
          stroke = '#8c6a4a';
        } else {
          fill = '#d8e5e6';
          stroke = '#3c6c70';
        }
        radius = Math.max(radius, 11);
      } else if (nodeReachable[ni] !== undefined && !state.predicting) {
        fill = activePlayer === 2 ? '#edf4f4' : '#fbf1ec';
        stroke = activePlayer === 2 ? '#2f6d73' : '#b95d3e';
        strokeW = 2.4;
      } else if (deg === 0 && !isEditor) {
        fill = '#ece4d5';
        stroke = '#a79b8a';
      }

      if (isStart && !lenses.degrees) {
        // Draw gentle terracotta star matching rule.jpg
        el('path', {
          d: starPath(pos.x, pos.y, 13.5, 5.8),
          fill: '#b95d3e',
          stroke: '#fcfaf5',
          'stroke-width': 1.5,
          'pointer-events': 'none'
        }, this.gNodes);
      } else {
        el('circle', {
          cx: pos.x, cy: pos.y, r: radius,
          fill: fill,
          stroke: stroke,
          'stroke-width': strokeW,
          class: 'svg-node-circle',
          'pointer-events': 'none'
        }, this.gNodes);
        if (isStart && lenses.degrees) {
          el('path', {
            d: starPath(pos.x - 14, pos.y - 13, 6.8, 3.0),
            fill: '#b95d3e',
            stroke: '#fcfaf5',
            'stroke-width': 1,
            'pointer-events': 'none'
          }, this.gNodes);
        }
      }

      // Degree badge text inside circle
      if (lenses.degrees && !isCurrent) {
        var dt = el('text', {
          x: pos.x, y: pos.y + 0.5,
          class: 'svg-degree-text',
          fill: isOdd && deg > 0 ? '#8a4629' : '#2f2a24'
        }, this.gNodes);
        dt.textContent = String(deg);
      }

      // Subtle vertex label with halo, placed away from downward vertical edges
      var hasDownEdge = false;
      var hasUpEdge = false;
      for (var adjI = 0; adjI < graph.adj[ni].length; adjI++) {
        var nb = graph.nodes[graph.adj[ni][adjI].to];
        var ddx = nb.x - n.x;
        var ddy = nb.y - n.y;
        if (Math.abs(ddx) < 0.25 && ddy > 0.1) hasDownEdge = true;
        if (Math.abs(ddx) < 0.25 && ddy < -0.1) hasUpEdge = true;
      }
      var placeAbove = hasDownEdge && !hasUpEdge;
      var dist = isCand ? 34 : (lenses.degrees ? 29 : (isStart ? 24 : 21));
      var ly = placeAbove ? (pos.y - dist + 5) : (pos.y + dist);
      var lx = pos.x;
      if (hasDownEdge && hasUpEdge) {
        lx = pos.x + (lenses.degrees ? 25 : 20);
        ly = pos.y + (lenses.degrees ? 22 : 18);
      }
      var lb = el('text', {
        x: lx, y: ly,
        class: 'svg-node-label',
        stroke: '#fcfaf5',
        'stroke-width': 3.5,
        'stroke-linejoin': 'round',
        'paint-order': 'stroke fill'
      }, this.gNodes);
      lb.textContent = n.label;
    }

    // 3. Token position (smoothly animated!)
    if (!isEditor && coords[state.currentIdx]) {
      this.tokenGroup.setAttribute('opacity', '1');
      var tp = coords[state.currentIdx];
      this.tokenGroup.style.transform = 'translate(' + tp.x.toFixed(1) + 'px, ' + tp.y.toFixed(1) + 'px)';
      this.tokenInner.setAttribute('fill', activePlayer === 2 ? '#2f6d73' : '#b95d3e');
      if (lenses.degrees) {
        var curDeg = degs[state.currentIdx];
        if (!this.tokenBadge) {
          this.tokenBadge = el('text', {
            x: 0, y: 0.5,
            fill: '#fcfaf5',
            'font-size': '10.5px',
            'font-weight': '700',
            'text-anchor': 'middle',
            'dominant-baseline': 'central',
            'pointer-events': 'none'
          }, this.tokenGroup);
        }
        this.tokenBadge.textContent = String(curDeg);
        this.tokenInner.setAttribute('r', '10.5');
      } else {
        if (this.tokenBadge) this.tokenBadge.textContent = '';
        this.tokenInner.setAttribute('r', '8');
      }
    } else {
      this.tokenGroup.setAttribute('opacity', '0');
    }

    // 4. Hit targets (Edges & Nodes)
    function highlightLegalEdge(edgeId, on) {
      var line = edgeEls[edgeId];
      if (!line) return;
      if (on) {
        line.classList.add(activePlayer === 2 ? 'legal-hover-p2' : 'legal-hover');
      } else {
        line.classList.remove('legal-hover');
        line.classList.remove('legal-hover-p2');
      }
    }

    if (isEditor) {
      var eTool = state.editorTool || 'node';
      if (eTool === 'delete') {
        graph.edges.forEach(function (e) {
          var ep1 = coords[e.u];
          var ep2 = coords[e.v];
          var eh = el('line', {
            x1: ep1.x, y1: ep1.y, x2: ep2.x, y2: ep2.y,
            class: 'svg-edge-hit editor-del'
          }, self.gHit);
          eh.addEventListener('click', function (ev) {
            ev.stopPropagation();
            if (self.cb.onEditorDeleteEdge) self.cb.onEditorDeleteEdge(e.uId, e.vId);
          });
        });
      }

      graph.nodes.forEach(function (n, idx) {
        var np = coords[idx];
        var nh = el('circle', {
          cx: np.x, cy: np.y, r: 22,
          class: 'svg-node-hit'
        }, self.gHit);

        nh.addEventListener('pointerdown', function (ev) {
          ev.stopPropagation();
          if (eTool === 'node') {
            self.dragState = {
              mode: 'move',
              nodeId: n.id,
              startX: self._clientToSvg(ev.clientX, ev.clientY).x,
              startY: self._clientToSvg(ev.clientX, ev.clientY).y,
              moved: false
            };
          } else if (eTool === 'edge') {
            if (self.cb.onEditorNodeClick) self.cb.onEditorNodeClick(n.id);
          } else if (eTool === 'start') {
            if (self.cb.onEditorSetStart) self.cb.onEditorSetStart(n.id);
          } else if (eTool === 'delete') {
            if (self.cb.onEditorDeleteNode) self.cb.onEditorDeleteNode(n.id);
          }
        });
      });
    } else if (state.predicting) {
      graph.nodes.forEach(function (n, idx) {
        var np = coords[idx];
        var nh = el('circle', {
          cx: np.x, cy: np.y, r: 24,
          class: 'svg-node-hit'
        }, self.gHit);
        nh.addEventListener('click', function () {
          if (self.cb.onPredictNode) self.cb.onPredictNode(n.id);
        });
      });
    } else if (interactivePlay) {
      legalList.forEach(function (mv) {
        var e = graph.edges[mv.edgeId];
        var ep1 = coords[e.u];
        var ep2 = coords[e.v];
        var eh = el('line', {
          x1: ep1.x, y1: ep1.y, x2: ep2.x, y2: ep2.y,
          class: 'svg-edge-hit'
        }, self.gHit);
        eh.addEventListener('pointerenter', function () { highlightLegalEdge(mv.edgeId, true); });
        eh.addEventListener('pointerleave', function () { highlightLegalEdge(mv.edgeId, false); });
        eh.addEventListener('click', function () {
          if (self.cb.onMove) self.cb.onMove(mv.edgeId);
        });
      });

      Object.keys(nodeReachable).forEach(function (toIdxStr) {
        var toIdx = Number(toIdxStr);
        var edgeId = nodeReachable[toIdx];
        var np = coords[toIdx];
        var nh = el('circle', {
          cx: np.x, cy: np.y, r: 24,
          class: 'svg-node-hit'
        }, self.gHit);
        nh.addEventListener('pointerenter', function () { highlightLegalEdge(edgeId, true); });
        nh.addEventListener('pointerleave', function () { highlightLegalEdge(edgeId, false); });
        nh.addEventListener('click', function () {
          if (self.cb.onMove) self.cb.onMove(edgeId);
        });
      });
    }
  };

  GT.Board = Board;
})(window);
