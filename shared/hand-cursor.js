/* =====================================================================
   공중 손 커서 (shared/hand-cursor.js)
   ---------------------------------------------------------------------
   카메라·포즈가 켜져 있으면 화면에 손 커서가 따라다니고, 버튼 위에
   1.3초 동안 머물면 그 버튼을 눌러 줍니다. (선생님이 폰을 만지지 않고
   뒤로 물러서서 조작할 수 있게)

   사용법:
     var HC = HandCursor.attach({
       poses:  () => pose배열 또는 null,     // 33개 관절(정규화 좌표)
       active: () => true/false,             // 지금 커서를 보여 줄 화면인지
       target: '#goBtn, #againBtn',          // 누를 수 있는 요소 (함수도 가능)
       region: () => null 또는 {top,bottom}, // 보여 줄 세로 구간(허브 상단 바 등)
       dwell:  1300, gain: [1.5, 1.35]
     });

   · 거울 화면: 영상과 같은 방향으로 보이도록 좌우를 뒤집어 매핑합니다.
   · 손은 손목(15·16) + 검지(19·20) 방향으로 손끝을 추정하고 스무딩합니다.
   · 클릭은 대상에 '새로 들어왔을 때'부터 1.3초를 셉니다. 한 번 누른 뒤에는
     손이 그 요소를 벗어나야 다시 셉니다(연속 클릭 방지).
   · 클릭 소리는 각 페이지의 기존 버튼 클릭음이 그대로 납니다.
   ===================================================================== */
(function () {
  'use strict';
  if (window.HandCursor) return;

  var C = 263.894;                    /* r=42 원 둘레 (2πr) */
  var CSS =
    '#hc{position:fixed;left:0;top:0;width:88px;height:88px;margin:-44px 0 0 -44px;pointer-events:none;' +
    'z-index:2147483000;will-change:transform;opacity:0;transition:opacity .16s}' +
    '#hc.on{opacity:1}' +
    '#hc svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;' +
    'filter:drop-shadow(0 0 6px rgba(56,189,248,.55))}' +
    '#hc .hc-bg{fill:rgba(6,12,24,.28);stroke:rgba(191,230,255,.55);stroke-width:2.4}' +
    '#hc .hc-pg{fill:none;stroke:#fbbf24;stroke-width:6.5;stroke-linecap:round;' +
    'stroke-dasharray:' + C + ';stroke-dashoffset:' + C + ';transform:rotate(-90deg);transform-origin:50px 50px}' +
    '#hc.lock .hc-pg{stroke:#34d399}' +
    '#hc .hc-dot{position:absolute;left:50%;top:50%;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;' +
    'background:#e0f2fe;box-shadow:0 0 10px #38bdf8,0 0 22px rgba(56,189,248,.8)}' +
    '#hc .hc-tip{position:absolute;left:50%;top:100%;transform:translateX(-50%);margin-top:1px;white-space:nowrap;' +
    'font:900 12px -apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;color:#e0f2fe;' +
    'background:rgba(6,12,24,.88);border:1px solid rgba(148,163,184,.5);border-radius:999px;padding:2px 9px;' +
    'opacity:0;transition:opacity .15s}' +
    '#hc.tgt .hc-tip{opacity:1}' +
    '.hc-hot{outline:3px solid #fbbf24 !important;outline-offset:3px;' +
    'box-shadow:0 0 18px rgba(251,191,36,.55) !important}';

  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  function attach(o) {
    o = o || {};
    var dwell = o.dwell || 1300;
    /* gain: [좌우, 상하] 화면 끝까지 닿게 조금 넓혀서 매핑. 함수로 화면마다 바꿀 수 있음 */
    function gainOf() {
      var g = (typeof o.gain === 'function') ? o.gain() : o.gain;
      return [ (g && g[0]) || 1.5, (g && g[1]) || 1.35 ];
    }
    var el = null, pg = null, tip = null;
    var target = null, hot = null, t0 = 0, locked = false;
    var seen = false;       /* 이번에 커서가 나타난 뒤로 이미 보였는지 */
    var armed = false;      /* 새로 '들어온' 대상일 때만 1.3초를 셈 */
    var hist = [];          /* 최근 위치 (손이 실제로 움직였는지 판단) */
    var x = 0, y = 0, first = true, lastT = 0, shown = false;

    function build() {
      if (el) return;
      var st = document.createElement('style'); st.id = 'hc-style';
      st.textContent = CSS; document.head.appendChild(st);
      el = document.createElement('div');
      el.id = 'hc'; el.setAttribute('aria-hidden', 'true');
      el.innerHTML = '<svg viewBox="0 0 100 100"><circle class="hc-bg" cx="50" cy="50" r="42"/>' +
        '<circle class="hc-pg" cx="50" cy="50" r="42"/></svg><i class="hc-dot"></i><span class="hc-tip"></span>';
      document.body.appendChild(el);
      pg = el.querySelector('.hc-pg'); tip = el.querySelector('.hc-tip');
    }

    /* ---------- 손끝 추정 (거울 좌표) ---------- */
    function tipPoint() {
      var p = null;
      try { p = o.poses ? o.poses() : null; } catch (e) { p = null; }
      if (!p || !p.length) return null;
      var L = p[0];
      if (!L) return null;
      var vis = function (i) {
        var q = L[i]; if (!q) return null;
        var v = (q.visibility == null) ? 1 : q.visibility;
        return v >= .3 ? q : null;
      };
      var lw = vis(15), li = vis(19), rw = vis(16), ri = vis(20);
      var cands = [];
      if (lw) cands.push([lw, li || lw]);
      if (rw) cands.push([rw, ri || rw]);
      if (!cands.length) return null;
      var best = cands[0];
      if (cands.length > 1) {                       /* 손끝이 더 뻗은 손(들어 올린 손)을 씀 */
        var d0 = Math.hypot(cands[0][1].x - cands[0][0].x, cands[0][1].y - cands[0][0].y);
        var d1 = Math.hypot(cands[1][1].x - cands[1][0].x, cands[1][1].y - cands[1][0].y);
        if (d1 > d0) best = cands[1];
      }
      var w = best[0], f = best[1];
      return { x: w.x + (f.x - w.x) * 1.7, y: w.y + (f.y - w.y) * 1.7 };
    }

    function setHot(n) {
      if (hot === n) return;
      if (hot && hot.classList) hot.classList.remove('hc-hot');
      hot = n;
      if (hot && hot.classList) hot.classList.add('hc-hot');
    }

    function hide() {
      if (shown) { el.classList.remove('on'); shown = false; }
      setHot(null); target = null; locked = false; armed = false; seen = false; hist = [];
    }

    function hitTest(px, py) {
      var e = document.elementFromPoint(px, py);
      if (!e) return null;
      var sel = (typeof o.target === 'function') ? o.target() : o.target;
      if (!sel) return null;
      var n = e.closest ? e.closest(sel) : null;
      if (!n) return null;
      if (n.disabled || n.getAttribute('aria-disabled') === 'true') return null;
      var cs = getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.pointerEvents === 'none') return null;
      return n;
    }

    function label(n) {
      var t = n.getAttribute('aria-label') || n.textContent || '';
      return (t || '').replace(/\s+/g, ' ').trim().slice(0, 12);
    }

    function fire(n, now) {
      locked = true; t0 = now;
      try { n.click(); } catch (e) {}
      if (o.onClick) { try { o.onClick(n); } catch (e) {} }
    }

    function step(ts) {
      var on = true;
      try { on = o.active ? !!o.active() : true; } catch (e) { on = false; }
      if (!on) { if (el) hide(); return; }
      build();

      var t = tipPoint();
      if (!t) { hide(); return; }

      /* 거울 + 화면 밖까지 닿도록 살짝 넓혀서 매핑 */
      var gg = gainOf();
      var sx = clamp(.5 + ((1 - t.x) - .5) * gg[0], 0, 1);
      var sy = clamp(.5 + (t.y - .5) * gg[1], 0, 1);
      var tx = sx * window.innerWidth, ty = sy * window.innerHeight;

      var dt = lastT ? Math.min(.12, (ts - lastT) / 1000) : .016;
      if (first) { x = tx; y = ty; first = false; }
      else {
        var k = 1 - Math.exp(-dt / .075);          /* 약 75ms 스무딩 */
        x += (tx - x) * k; y += (ty - y) * k;
      }
      lastT = ts;

      /* 보여 줄 구간(허브 상단 바 등) 밖이면 숨김 */
      var r = null;
      try { r = o.region ? o.region() : null; } catch (e) { r = null; }
      if (r && (y < r.top - 4 || y > r.bottom + 4)) { hide(); return; }

      if (!shown) { el.classList.add('on'); shown = true; }
      el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';

      /* 손이 실제로 움직였는지 — 화면이 스크롤되어 버튼이 손 밑으로 들어온 경우는 누르지 않음 */
      hist.push({ t: ts, x: x, y: y });
      while (hist.length > 1 && ts - hist[0].t > 600) hist.shift();
      var moved = false;
      for (var hi = 0; hi < hist.length; hi++) {
        if (Math.hypot(hist[hi].x - x, hist[hi].y - y) > 8) { moved = true; break; }
      }

      var n = hitTest(x, y);
      if (n !== target) {
        /* 커서가 새로 나타난 바로 그 자리에 버튼이 있어도 저절로 눌리지 않게:
           바깥에 있다가 '손을 움직여' 들어온 대상만 1.3초를 셈 */
        var entering = !!n && seen && moved;
        target = n; t0 = ts; locked = false; armed = entering;
      }
      seen = true;
      setHot(target);

      if (target && armed && !locked) {
        var p = clamp((ts - t0) / dwell, 0, 1);
        pg.style.strokeDashoffset = (C * (1 - p)).toFixed(1);
        if (p >= 1) { el.classList.add('lock'); fire(target, ts); }
        else el.classList.remove('lock');
      } else if (!target) {
        pg.style.strokeDashoffset = C;
        el.classList.remove('lock');
      }

      var on2 = !!target;
      el.classList.toggle('tgt', on2);
      if (on2) {
        var lb = label(target);
        if (tip.textContent !== lb) tip.textContent = lb;
      }
    }

    function loop(ts) {
      raf = requestAnimationFrame(loop);
      step(ts);
    }
    var raf = requestAnimationFrame(loop);

    return {
      refresh: function () { lastT = 0; first = true; },
      hide: function () { if (el) hide(); },
      reset: function () { target = null; locked = false; if (el) { pg.style.strokeDashoffset = C; el.classList.remove('lock'); } }
    };
  }

  window.HandCursor = { attach: attach, DWELL: 1300 };
})();
