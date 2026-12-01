/* Yardım: destek hatları, ifade alanı (yalnızca cihazda), ayarlar (karakter, yaş, sıfırlama). */
(function () {
  if (!Voki.requireOnboard()) return;
  var $ = function (id) { return document.getElementById(id); };
  var esc = Voki.esc;
  Voki.tabbar('help');

  var avatar = VokiPuppet.mount($('avatar'), { kind: Voki.kind(), expr: 'calm', headOnly: true, follow: false });

  // --- destek hatları ---
  Voki.content(function (data) {
    if (!data) { $('hotlines').innerHTML = '<p class="muted">Hatlar yüklenemedi. Acil durumda 112, destek için ALO 183.</p>'; return; }
    var h = '';
    data.hatlar.forEach(function (x) {
      var num = x.numara ? '<span class="num">' + esc(x.numara) + '</span>' : '<span class="num soft">okul</span>';
      var tag = x.numara ? 'a href="tel:' + esc(x.numara) + '"' : 'div';
      h += '<' + tag + ' class="hot">' + num + '<div><strong>' + esc(x.ad) + '</strong><p>' + esc(x.neZaman) + '</p><p class="small">' + esc(x.saat) + (x.ucretsiz ? ' · ücretsiz' : '') + '</p></div></' + (x.numara ? 'a' : 'div') + '>';
    });
    $('hotlines').innerHTML = h;
  });

  // --- kendimi ifade ediyorum ---
  $('diary').value = Voki.get('voki.diary', '');
  $('diary-save').addEventListener('click', function () { Voki.set('voki.diary', $('diary').value); $('diary-status').textContent = 'Kaydedildi, sadece bu cihazda.'; avatar.setExpr('smile'); avatar.talk(800); });
  $('diary-clear').addEventListener('click', function () { $('diary').value = ''; Voki.del('voki.diary'); $('diary-status').textContent = 'Silindi.'; });

  // --- karakter seçimi ---
  var kinds = ['tag', 'puf', 'pix'], minis = {};
  var h = '';
  kinds.forEach(function (k) { h += '<button type="button" class="pick" data-k="' + k + '" aria-pressed="' + (k === Voki.kind()) + '"><span class="puppet" id="mini-' + k + '"></span>' + esc(VokiPuppet.CHARS[k].name) + '</button>'; });
  $('pickrow').innerHTML = h;
  kinds.forEach(function (k) { minis[k] = VokiPuppet.mount($('mini-' + k), { kind: k, expr: 'smile', follow: false }); });
  $('pickrow').addEventListener('click', function (ev) {
    var b = ev.target.closest('.pick'); if (!b) return;
    var k = b.getAttribute('data-k');
    Voki.set('voki.kind', k);
    var all = $('pickrow').querySelectorAll('.pick');
    for (var i = 0; i < all.length; i++) all[i].setAttribute('aria-pressed', all[i] === b);
    minis[k].wave(); minis[k].bounce();
    avatar.setKind(k); avatar.setExpr('smile'); avatar.talk(800);
  });

  // --- yaş ---
  function paintAge() {
    var chips = $('agerow').querySelectorAll('[data-age]');
    for (var i = 0; i < chips.length; i++) chips[i].setAttribute('aria-pressed', chips[i].getAttribute('data-age') === Voki.age());
  }
  $('agerow').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-age]'); if (!b) return;
    Voki.set('voki.age', b.getAttribute('data-age')); paintAge();
  });
  paintAge();

  $('reset').addEventListener('click', function () {
    ['voki.ok', 'voki.age', 'voki.kind', 'voki.diary'].forEach(Voki.del);
    location.href = 'index.html';
  });

  if (location.hash === '#ayarlar') setTimeout(function () { $('ayarlar').scrollIntoView({ behavior: 'smooth' }); }, 100);
})();
