/* Sohbet ekranı. Geçmiş yalnızca bellekte; sayfa kapanınca gider. */
(function () {
  if (!Voki.requireOnboard()) return;
  var $ = function (id) { return document.getElementById(id); };
  Voki.tabbar('chat');

  var msgs = $('msgs'), stage = $('stage');
  var history = [], busy = false, count = 0;
  var WELCOME = 'Merhaba! Ben DeKi. Bir bilgisayar programıyım, gerçek bir insan değilim. Haklarını birlikte öğrenebiliriz. Ne merak ediyorsun?';
  var QUICK = ['Haklarım neler?', 'Arkadaşlarım beni dışlıyor', 'İnternette biri beni rahatsız ediyor', 'Sen insan mısın?'];

  var puppet = VokiPuppet.mount($('puppet'), { kind: Voki.kind(), expr: 'smile' });
  var avatar = VokiPuppet.mount($('avatar'), { kind: Voki.kind(), expr: 'smile', headOnly: true, follow: false });
  function setExpr(e) { puppet.setExpr(e); avatar.setExpr(e); }

  function add(text, who, opts) {
    opts = opts || {};
    var d = document.createElement('div'); d.className = 'msg ' + who + (opts.safe ? ' safe' : '');
    var b = document.createElement('div'); b.className = 'bubble';
    if (opts.safe) { var l = document.createElement('strong'); l.className = 'safe-label'; l.textContent = 'Güvenlik mesajı'; b.appendChild(l); }
    var p = document.createElement('p'); p.textContent = text; b.appendChild(p);
    if (opts.safe) {
      var a1 = document.createElement('a'); a1.className = 'call'; a1.href = 'tel:112'; a1.textContent = '112’yi ara';
      var a2 = document.createElement('a'); a2.className = 'call'; a2.href = 'tel:183'; a2.textContent = 'ALO 183';
      b.appendChild(a1); b.appendChild(a2);
    }
    d.appendChild(b); msgs.appendChild(d); msgs.scrollTop = msgs.scrollHeight;
    count++;
    if (count > 3) stage.classList.add('compact');
    return d;
  }
  function typing(on) {
    var t = $('typing');
    if (on && !t) {
      t = document.createElement('div'); t.id = 'typing'; t.className = 'msg bot typing';
      t.innerHTML = '<div class="bubble"><i></i><i></i><i></i></div>';
      msgs.appendChild(t); msgs.scrollTop = msgs.scrollHeight;
    } else if (!on && t) t.remove();
  }
  function setBusy(b) { busy = b; $('sendbtn').disabled = b; $('msgin').disabled = b; $('micbtn').disabled = b; }

  function start() {
    msgs.innerHTML = ''; history = []; count = 0;
    stage.classList.remove('compact');
    $('status').textContent = 'Haklarını birlikte öğrenelim';
    setExpr('smile');
    add(WELCOME, 'bot');
    history.push({ role: 'assistant', content: WELCOME });
    puppet.wave(); puppet.talk(1500);
  }

  async function send(text) {
    text = (text || '').trim();
    if (!text || busy) return;
    if (!navigator.onLine) { $('offline').hidden = false; return; }
    add(text, 'me');
    history.push({ role: 'user', content: text });
    setExpr('think'); setBusy(true); typing(true);
    var reply;
    try {
      var r = await fetch(Voki.api('chat'), {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history.slice(-12), yas: Voki.age() })
      });
      reply = await r.json();
      if (!r.ok && !reply.metin) reply = { tur: 'yedek', ifade: 'think', metin: reply.hata || 'Bir sorun oldu, biraz sonra tekrar dener misin?' };
    } catch (e) {
      // Sunucuya ulaşılamadı: kriz taraması da yapılamadı, bu yüzden destek hatları her zaman gösterilir.
      reply = { tur: 'baglanti', ifade: 'calm', metin: 'Şu an sohbet sunucusuna bağlanamadım, mesajını okuyamadım. Acil bir durumdaysan 112’yi ya da ALO 183’ü arayabilir, güvendiğin bir yetişkine anlatabilirsin. Hak kartlarına ve Yardım sayfasına bağlantı olmadan da bakabilirsin.' };
    }
    typing(false); setBusy(false);
    add(reply.metin, 'bot', { safe: reply.tur === 'kriz' || reply.tur === 'baglanti' });
    history.push({ role: 'assistant', content: reply.metin });
    setExpr(reply.ifade || 'smile');
    puppet.talk(Math.min(4000, 600 + reply.metin.length * 18));
    if (reply.tur === 'kriz') $('status').textContent = 'Güvende olmak senin hakkın';
    $('msgin').focus();
  }

  var q = '';
  QUICK.forEach(function (t, i) { q += '<button type="button" class="chip" data-i="' + i + '">' + Voki.esc(t) + '</button>'; });
  $('qrow').innerHTML = q;
  $('qrow').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-i]'); if (!b) return;
    send(QUICK[+b.getAttribute('data-i')]);
  });
  $('form').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var i = $('msgin'); var v = i.value; i.value = ''; send(v);
  });
  $('restart').addEventListener('click', start);
  $('msgin').addEventListener('focus', function () { puppet.lookAt(0, 0.8); });
  $('msgin').addEventListener('blur', function () { puppet.lookAt(0, 0); });
  window.addEventListener('online', function () { $('offline').hidden = true; });
  window.addEventListener('offline', function () { $('offline').hidden = false; });
  if (!navigator.onLine) $('offline').hidden = false;

  // --- sesten yazıya (tarayıcının kendi konuşma tanıması; Chrome, Edge, Safari) ---
  // Metin yazı kutusuna düşer, çocuk okuyup Gönder'e basar. Otomatik gönderilmez.
  (function setupMic() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    var btn = $('micbtn'), hint = $('michint'), input = $('msgin');
    if (!SR || !window.isSecureContext) return; // desteklenmiyor ya da https/localhost değil: düğme gizli kalır
    btn.hidden = false;
    var rec = null, listening = false, baseText = '';

    function showHint(t) { hint.textContent = t; hint.hidden = !t; }
    function stop() {
      listening = false;
      btn.setAttribute('aria-pressed', 'false');
      $('status').textContent = 'Haklarını birlikte öğrenelim';
      puppet.setExpr('smile');
      if (rec) { try { rec.stop(); } catch (e) { } }
    }
    function startRec() {
      if (busy) return;
      rec = new SR();
      rec.lang = 'tr-TR';
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;
      baseText = input.value ? input.value.replace(/\s+$/, '') + ' ' : '';
      rec.onstart = function () {
        listening = true;
        btn.setAttribute('aria-pressed', 'true');
        $('status').textContent = 'Dinliyorum…';
        puppet.setExpr('surprise');
        showHint('Konuş, bitince kendiliğinden durur. Yazıyı okuyup Gönder’e bas.');
      };
      rec.onresult = function (ev) {
        var text = '';
        for (var i = 0; i < ev.results.length; i++) text += ev.results[i][0].transcript;
        input.value = (baseText + text).slice(0, 400);
      };
      rec.onerror = function (ev) {
        var m = { 'not-allowed': 'Mikrofon izni verilmedi. Tarayıcı ayarlarından izin verebilirsin.',
                  'audio-capture': 'Mikrofon bulunamadı.',
                  'no-speech': 'Ses duyamadım, tekrar dener misin?',
                  'network': 'Ses tanıma için internet gerekiyor.' };
        showHint(m[ev.error] || 'Ses tanıma şu an çalışmadı. Yazarak devam edebilirsin.');
        stop();
      };
      rec.onend = function () {
        if (listening) { stop(); showHint(''); }
        input.focus();
      };
      try { rec.start(); } catch (e) { showHint('Ses tanıma başlatılamadı.'); stop(); }
    }
    btn.addEventListener('click', function () { if (listening) { stop(); showHint(''); } else startRec(); });
  })();

  start();
  // Hak kartından "DeKi'ye sor" ile gelindiyse soruyu gönder.
  var ask = new URLSearchParams(location.search).get('sor');
  if (ask) { history.replaceState(null, '', 'sohbet.html'); setTimeout(function () { send(ask); }, 400); }
})();
