(function (global) {
  'use strict';

  var GT = (global.GraphTake = global.GraphTake || {});
  var ctx = null;
  var enabled = true;

  function ensureContext() {
    if (!enabled) return null;
    if (ctx) {
      if (ctx.state === 'suspended') {
        try { ctx.resume(); } catch (e) { /* ignore */ }
      }
      return ctx;
    }
    var AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
    } catch (e) {
      return null;
    }
    return ctx;
  }

  function playTone(freq, duration, gainPeak, type) {
    var c = ensureContext();
    if (!c) return;
    try {
      var now = c.currentTime;
      var osc = c.createOscillator();
      var gain = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (e) {
      /* ignore audio errors gracefully */
    }
  }

  GT.Audio = {
    setEnabled: function (flag) {
      enabled = !!flag;
    },
    isEnabled: function () {
      return enabled;
    },
    playMove: function (player) {
      // Soft wooden tap: slightly different pitch for player 1 vs player 2
      var base = player === 2 ? 310 : 390;
      playTone(base, 0.09, 0.07, 'triangle');
    },
    playTick: function () {
      playTone(520, 0.05, 0.04, 'sine');
    },
    playUndo: function () {
      playTone(280, 0.08, 0.04, 'sine');
    },
    playSoftError: function () {
      playTone(230, 0.14, 0.05, 'triangle');
    },
    playFinish: function () {
      // Calm gentle fifth chord (C4 - G4)
      playTone(261.6, 0.55, 0.05, 'sine');
      setTimeout(function () {
        playTone(392.0, 0.65, 0.045, 'sine');
      }, 90);
    },
    playCorrect: function () {
      playTone(330.0, 0.25, 0.05, 'sine');
      setTimeout(function () {
        playTone(493.88, 0.35, 0.045, 'sine');
      }, 85);
    }
  };
})(window);
