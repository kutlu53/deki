/* Ana sayfa: büyük animasyonlu kukla, dokununca konuşur; ilk açılışta veli onayı. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  Voki.tabbar('home');

  var LINES = [
    'Merhaba! Ben DeKi.',
    'Ben bir bilgisayar programıyım, insan değilim.',
    'Haklarını merak ediyor musun?',
    'Bana dokun, sallanırım!',
    'Her çocuğun güvende olma hakkı var.',
    'Oynamak da senin hakkın, biliyor muydun?',
    'Zor bir şey varsa güvendiğin bir büyüğe anlat.'
  ];
  var li = 0;

  var puppet = VokiPuppet.mount($('puppet'), { kind: Voki.kind(), expr: 'smile' });

  function say(text, expr) {
    var s = $('speech');
    s.style.animation = 'none'; void s.offsetWidth; s.style.animation = '';
    s.textContent = text;
    if (expr) puppet.setExpr(expr);
    puppet.talk(1400);
  }
  function poke() {
    li = (li + 1) % LINES.length;
    var e = li === 3 ? 'surprise' : (li === 6 ? 'calm' : 'smile');
    puppet.bounce(); puppet.wave();
    say(LINES[li], e);
    setTimeout(function () { puppet.setExpr('smile'); }, 2500);
  }
  $('puppet').addEventListener('click', poke);
  $('puppet').addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); poke(); } });

  // Açılışta el sallar.
  setTimeout(function () { puppet.wave(); puppet.talk(1200); }, 600);

  // --- ilk açılış ---
  var ob = $('onboard');
  var age = Voki.age();
  function showOnboard() {
    VokiPuppet.mount($('ob-puppet'), { kind: Voki.kind(), expr: 'smile', follow: false });
    var chips = ob.querySelectorAll('[data-age]');
    for (var i = 0; i < chips.length; i++) chips[i].setAttribute('aria-pressed', chips[i].getAttribute('data-age') === age);
    if (typeof ob.showModal === 'function') ob.showModal(); else ob.setAttribute('open', '');
  }
  ob.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-age]'); if (!b) return;
    age = b.getAttribute('data-age');
    var chips = ob.querySelectorAll('[data-age]');
    for (var i = 0; i < chips.length; i++) chips[i].setAttribute('aria-pressed', chips[i] === b);
  });
  $('ob-adult').addEventListener('change', function () { $('ob-start').disabled = !this.checked; });
  $('ob-start').addEventListener('click', function () {
    Voki.set('voki.ok', '1'); Voki.set('voki.age', age);
    ob.close ? ob.close() : ob.removeAttribute('open');
    history.replaceState(null, '', 'index.html');
    puppet.wave(); say('Harika! Hadi başlayalım.', 'smile');
  });
  ob.addEventListener('cancel', function (ev) { ev.preventDefault(); });

  if (!Voki.accepted()) showOnboard();
})();
