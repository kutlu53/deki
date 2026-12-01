/* Haklar: liste ekranı (4 renkli kutu) ve modül ekranı (?m=id: kartlar + quiz). */
(function () {
  if (!Voki.requireOnboard()) return;
  var $ = function (id) { return document.getElementById(id); };
  var esc = Voki.esc;
  Voki.tabbar('rights');

  var avatar = VokiPuppet.mount($('avatar'), { kind: Voki.kind(), expr: 'smile', headOnly: true, follow: false });
  var wanted = new URLSearchParams(location.search).get('m');

  function renderList(data) {
    var h = '<div class="rights-grid">';
    data.moduller.forEach(function (m) {
      h += '<a class="rtile ' + esc(m.renk) + '" href="haklar.html?m=' + esc(m.id) + '"><strong>' + esc(m.ad) + '</strong><span>' + esc(m.ozet) + '</span><span class="rcount">' + m.kartlar.length + ' kart · ' + (m.quiz ? m.quiz.length : 0) + ' soru</span></a>';
    });
    h += '</div>';
    $('body').innerHTML = h;
  }

  function renderModule(m) {
    $('title').textContent = m.ad;
    $('lead').textContent = m.ozet;
    $('back').hidden = false;
    avatar.setExpr('surprise');
    var h = '<div class="cards">';
    m.kartlar.forEach(function (k) {
      h += '<article class="card"><h3>' + esc(k.baslik) + '</h3><p>' + esc(k.metin) + '</p><p class="ex">' + esc(k.ornek) + '</p>' +
        (k.chds && k.chds.length ? '<p class="madde">Çocuk Hakları Sözleşmesi madde ' + k.chds.join(', ') + '</p>' : '') +
        '<a class="chip ask" href="sohbet.html?sor=' + encodeURIComponent(k.baslik + ' ne demek?') + '">DeKi’ye sor</a></article>';
    });
    h += '</div>';
    if (m.quiz && m.quiz.length) {
      h += '<section class="quiz"><h2>Haklarımı biliyorum</h2>';
      m.quiz.forEach(function (qq) {
        h += '<div class="q" data-dogru="' + qq.dogru + '"><p>' + esc(qq.soru) + '</p><div class="opts">';
        qq.secenekler.forEach(function (s, si) { h += '<button type="button" class="opt" data-i="' + si + '">' + esc(s) + '</button>'; });
        h += '</div><p class="why" hidden>' + esc(qq.aciklama) + '</p></div>';
      });
      h += '</section>';
    }
    $('body').innerHTML = h;
  }

  $('body').addEventListener('click', function (ev) {
    var o = ev.target.closest('.opt'); if (!o) return;
    var qd = o.closest('.q'); if (qd.classList.contains('done')) return;
    qd.classList.add('done');
    var right = +qd.getAttribute('data-dogru');
    var opts = qd.querySelectorAll('.opt');
    for (var i = 0; i < opts.length; i++) { if (i === right) opts[i].classList.add('right'); else if (opts[i] === o) opts[i].classList.add('wrong'); opts[i].disabled = true; }
    qd.querySelector('.why').hidden = false;
    avatar.setExpr(+o.getAttribute('data-i') === right ? 'smile' : 'think');
    avatar.talk(900);
  });

  Voki.content(function (data) {
    if (!data) { $('body').innerHTML = '<p class="muted">Kartlar yüklenemedi. İnternet gelince tekrar dene.</p>'; return; }
    if (wanted) {
      var m = data.moduller.filter(function (x) { return x.id === wanted; })[0];
      if (m) return renderModule(m);
    }
    renderList(data);
  });
})();
