/* DeKi kukla karakterleri (SVG) + animasyon kancaları.
   VokiPuppet.mount(el, {kind, expr, size}) -> kontrol nesnesi: setExpr, talk, wave, bounce, lookAt, destroy.
   Karakterler: tag (Etiket), puf (Pofuk), pix (Piksel). İfadeler: smile, think, sad, surprise, calm.
   Animasyonlar CSS ile (styles.css: .p-float, .p-head, .p-eyes, .p-mouth, .p-hand, .is-talking, .is-waving, .is-bouncing). */
(function (global) {
  var FEAT = '#2B1B3A', RED = '#F0302F', YEL = '#FBC62D', TEAL = '#35B7AE', CORAL = '#FF7A66', PLUM = '#5B3FA0', SCREEN = '#FFF6D6';

  var CHARS = {
    tag: { name: 'Etiket', trait: 'Sarı etiketten doğan ipli kukla. Meraklı ve yumuşak konuşur.' },
    puf: { name: 'Pofuk', trait: 'Keçe dokulu el kuklası. Oyuncu ve sıcak.' },
    pix: { name: 'Piksel', trait: 'Ekran yüzlü kutu kukla. Robot çizimlerine en yakını.' }
  };
  var EXPR = { smile: 'Gülümseyen', think: 'Düşünen', sad: 'Üzgün', surprise: 'Şaşıran', calm: 'Sakin' };

  function st(d, w) { return '<path d="' + d + '" fill="none" stroke="' + FEAT + '" stroke-width="' + (w || 4) + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
  function eye(x, r, dx, dy) {
    var cx = x + dx, cy = -6 + dy;
    return '<g class="p-pupil"><circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + FEAT + '"/><circle cx="' + (cx + r * 0.35) + '" cy="' + (cy - r * 0.35) + '" r="' + (r * 0.32) + '" fill="#fff"/></g>';
  }
  function face(e) {
    var eyes = '', brows = '', mouth = '', extra = '';
    if (e === 'smile') {
      eyes = '<g class="p-eyes">' + eye(-22, 5.5, 0, 0) + eye(22, 5.5, 0, 0) + '</g>';
      mouth = st('M-17 10 Q0 30 17 10');
      extra = '<ellipse cx="-35" cy="14" rx="7" ry="4" fill="#FF3D6E" opacity=".3"/><ellipse cx="35" cy="14" rx="7" ry="4" fill="#FF3D6E" opacity=".3"/>';
    } else if (e === 'think') {
      eyes = '<g class="p-eyes">' + eye(-22, 5.5, 3, -3) + eye(22, 5.5, 3, -3) + '</g>';
      brows = st('M-32 -20 L-14 -20', 3.5) + st('M14 -27 L32 -22', 3.5);
      mouth = st('M-8 20 Q2 15 12 21');
    } else if (e === 'sad') {
      eyes = '<g class="p-eyes">' + eye(-22, 5.5, 0, 1) + eye(22, 5.5, 0, 1) + '</g>';
      brows = st('M-32 -16 L-14 -22', 3.5) + st('M14 -22 L32 -16', 3.5);
      mouth = st('M-13 22 Q0 11 13 22');
    } else if (e === 'surprise') {
      eyes = '<g class="p-eyes">' + eye(-22, 7.5, 0, 0) + eye(22, 7.5, 0, 0) + '</g>';
      brows = st('M-31 -23 Q-22 -31 -13 -23', 3.5) + st('M13 -23 Q22 -31 31 -23', 3.5);
      mouth = '<ellipse cx="0" cy="19" rx="6" ry="8" fill="' + FEAT + '"/>';
    } else {
      eyes = '<g>' + st('M-30 -4 Q-22 -13 -14 -4', 3.5) + st('M14 -4 Q22 -13 30 -4', 3.5) + '</g>';
      mouth = st('M-10 16 Q0 24 10 16');
      extra = '<ellipse cx="-35" cy="12" rx="6" ry="3.5" fill="#FF3D6E" opacity=".22"/><ellipse cx="35" cy="12" rx="6" ry="3.5" fill="#FF3D6E" opacity=".22"/>';
    }
    return brows + eyes + '<g class="p-mouth">' + mouth + '</g>' + extra;
  }

  function svg(kind, expr, headOnly) {
    if (!CHARS[kind]) kind = 'tag';
    if (!EXPR[expr]) expr = 'smile';
    var line = 'stroke="' + FEAT + '" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"';
    var thin = line.replace('3.5', '2');
    var strings = '', body = '', handL = '', handR = '', head = '', ft = '';
    if (kind === 'tag') {
      strings = '<g class="p-strings"><path d="M72 2 L82 44 M128 2 L118 44" stroke="' + FEAT + '" stroke-width="2" opacity=".45" fill="none"/>' +
        '<path d="M44 2 L44 178 M156 2 L156 178" stroke="' + FEAT + '" stroke-width="1.5" opacity=".3" fill="none"/></g>' +
        '<rect x="40" y="-2" width="120" height="7" rx="3.5" fill="' + PLUM + '"/>';
      body = '<path d="M62 150 Q100 138 138 150 L146 212 Q100 224 54 212 Z" fill="' + RED + '" ' + line + '/>' +
        '<circle cx="100" cy="184" r="9" fill="' + YEL + '"/>';
      handL = '<g class="p-hand p-hand-l"><circle cx="44" cy="190" r="11" fill="' + YEL + '" ' + line + '/></g>';
      handR = '<g class="p-hand p-hand-r"><circle cx="156" cy="190" r="11" fill="' + YEL + '" ' + line + '/></g>';
      head = '<rect x="44" y="32" width="112" height="112" rx="30" fill="' + YEL + '" ' + line + ' transform="rotate(-8 100 88)"/>';
      ft = 'translate(100 88) rotate(-8)';
    } else if (kind === 'puf') {
      body = '<path d="M52 150 Q100 170 148 150 L164 226 L36 226 Z" fill="' + PLUM + '" ' + line + '/>' +
        '<path d="M62 148 Q100 170 138 148 L136 164 Q100 184 64 164 Z" fill="' + YEL + '" ' + line + '/>';
      handL = '<g class="p-hand p-hand-l"><ellipse cx="34" cy="192" rx="10" ry="19" fill="' + PLUM + '" ' + line + ' transform="rotate(14 34 192)"/></g>';
      handR = '<g class="p-hand p-hand-r"><ellipse cx="166" cy="192" rx="10" ry="19" fill="' + PLUM + '" ' + line + ' transform="rotate(-14 166 192)"/></g>';
      head = '<circle cx="42" cy="94" r="13" fill="' + CORAL + '" ' + line + '/><circle cx="158" cy="94" r="13" fill="' + CORAL + '" ' + line + '/>' +
        '<circle cx="80" cy="38" r="11" fill="' + YEL + '" ' + line + '/><circle cx="100" cy="31" r="12" fill="' + YEL + '" ' + line + '/><circle cx="120" cy="38" r="11" fill="' + YEL + '" ' + line + '/>' +
        '<circle cx="100" cy="92" r="58" fill="' + CORAL + '" ' + line + '/>';
      ft = 'translate(100 94) scale(1.05)';
    } else {
      body = '<rect x="62" y="146" width="76" height="68" rx="14" fill="' + YEL + '" ' + line + '/>' +
        '<circle cx="84" cy="176" r="7" fill="' + RED + '"/><circle cx="116" cy="176" r="7" fill="' + PLUM + '"/><rect x="82" y="194" width="36" height="7" rx="3.5" fill="' + FEAT + '" opacity=".7"/>';
      handL = '<g class="p-hand p-hand-l"><path d="M62 164 Q40 178 38 198" fill="none" stroke="' + FEAT + '" stroke-width="5" stroke-linecap="round"/><circle cx="38" cy="202" r="9" fill="' + YEL + '" ' + line + '/></g>';
      handR = '<g class="p-hand p-hand-r"><path d="M138 164 Q160 178 162 198" fill="none" stroke="' + FEAT + '" stroke-width="5" stroke-linecap="round"/><circle cx="162" cy="202" r="9" fill="' + YEL + '" ' + line + '/></g>';
      head = '<g class="p-antenna"><line x1="100" y1="38" x2="100" y2="14" ' + line + '/><circle cx="100" cy="12" r="7" fill="' + RED + '" ' + line + '/></g>' +
        '<rect x="30" y="76" width="12" height="28" rx="5" fill="' + YEL + '" ' + line + '/><rect x="158" y="76" width="12" height="28" rx="5" fill="' + YEL + '" ' + line + '/>' +
        '<rect x="40" y="38" width="120" height="106" rx="20" fill="' + TEAL + '" ' + line + '/>' +
        '<rect x="52" y="50" width="96" height="82" rx="12" fill="' + SCREEN + '" stroke="' + FEAT + '" stroke-width="2.5"/>';
      ft = 'translate(100 91) scale(.95)';
    }
    var bubbles = expr === 'think' ? '<g class="p-bubbles"><circle cx="168" cy="46" r="4" fill="#fff" ' + thin + '/><circle cx="178" cy="30" r="6" fill="#fff" ' + thin + '/><circle cx="186" cy="11" r="8" fill="#fff" ' + thin + '/></g>' : '';
    var vb = headOnly ? '28 18 144 144' : '-4 -6 208 240';
    var label = CHARS[kind].name + ', ' + EXPR[expr] + ' ifade';
    return '<svg viewBox="' + vb + '" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + label + '" data-kind="' + kind + '" data-expr="' + expr + '">' +
      '<g class="p-float">' + strings + '<g class="p-body">' + body + handL + handR + '</g>' +
      '<g class="p-head">' + head + '<g transform="' + ft + '">' + face(expr) + '</g></g>' + bubbles + '</g></svg>';
  }

  var reduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Kuklayı bir elemana yerleştirir ve animasyon kontrolü döndürür. */
  function mount(el, opts) {
    opts = opts || {};
    var kind = opts.kind || 'tag', expr = opts.expr || 'smile', headOnly = !!opts.headOnly;
    var talkTimer = null, waveTimer = null, bounceTimer = null, glanceTimer = null;
    el.classList.add('puppet');

    function render() {
      el.innerHTML = svg(kind, expr, headOnly);
      el.classList.add('is-popping');
      setTimeout(function () { el.classList.remove('is-popping'); }, 450);
    }
    function flag(cls, ms, holder) {
      el.classList.add(cls);
      clearTimeout(holder.t);
      holder.t = setTimeout(function () { el.classList.remove(cls); }, ms);
    }
    var talkH = {}, waveH = {}, bounceH = {};

    var api = {
      get kind() { return kind; },
      get expr() { return expr; },
      setKind: function (k) { if (k !== kind) { kind = k; render(); } },
      setExpr: function (e) { if (e !== expr) { expr = e; render(); } },
      talk: function (ms) { flag('is-talking', ms || 1600, talkH); },
      wave: function () { flag('is-waving', 1300, waveH); },
      bounce: function () { flag('is-bouncing', 600, bounceH); },
      /** Göz bebeklerini (dx,dy) birim kaydırır; -1..1 arası normalize değer bekler. */
      lookAt: function (nx, ny) {
        var ps = el.querySelectorAll('.p-pupil');
        var tx = (nx || 0) * 3.5, ty = (ny || 0) * 2.5;
        for (var i = 0; i < ps.length; i++) ps[i].style.transform = 'translate(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px)';
      },
      destroy: function () {
        clearTimeout(talkH.t); clearTimeout(waveH.t); clearTimeout(bounceH.t); clearInterval(glanceTimer);
        if (pointerHandler) document.removeEventListener('pointermove', pointerHandler);
        el.innerHTML = '';
      }
    };

    // Göz takibi: fare varsa imleci izler; yoksa ara sıra rastgele bakar.
    var pointerHandler = null;
    if (!reduced && opts.follow !== false) {
      var raf = 0, lastX = 0, lastY = 0;
      pointerHandler = function (ev) {
        lastX = ev.clientX; lastY = ev.clientY;
        if (raf) return;
        raf = requestAnimationFrame(function () {
          raf = 0;
          var r = el.getBoundingClientRect();
          if (!r.width) return;
          var cx = r.left + r.width / 2, cy = r.top + r.height * 0.4;
          var nx = Math.max(-1, Math.min(1, (lastX - cx) / (r.width * 1.2)));
          var ny = Math.max(-1, Math.min(1, (lastY - cy) / (r.height * 1.2)));
          api.lookAt(nx, ny);
        });
      };
      document.addEventListener('pointermove', pointerHandler, { passive: true });
      glanceTimer = setInterval(function () {
        if (global.matchMedia('(hover: none)').matches) {
          api.lookAt((Math.random() * 2 - 1) * 0.7, (Math.random() * 2 - 1) * 0.4);
          setTimeout(function () { api.lookAt(0, 0); }, 900);
        }
      }, 6000);
    }

    el.addEventListener('click', function () { api.bounce(); });
    render();
    return api;
  }

  global.VokiPuppet = { svg: svg, mount: mount, CHARS: CHARS, EXPR: EXPR };
})(window);
