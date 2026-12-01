/* Tüm ekranların ortak parçası: tercih deposu, sekme çubuğu, ilk açılış kapısı, içerik yükleme, service worker. */
(function (global) {
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) { } }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var Voki = {
    get: lsGet, set: lsSet, del: lsDel, esc: esc,
    kind: function () { return lsGet('voki.kind', 'tag'); },
    age: function () { return lsGet('voki.age', '9-12'); },
    accepted: function () { return lsGet('voki.ok', '') === '1'; },

    /** Sunucu uç noktası. config.js'teki DEKI_API boşsa aynı adres kullanılır. */
    api: function (p) { return String(global.DEKI_API || '').replace(/\/+$/, '') + '/api/' + p; },

    /** İlk açılış onayı yoksa ana sayfaya gönder. index.html dışındaki sayfalar çağırır. */
    requireOnboard: function () {
      if (!Voki.accepted()) { location.replace('index.html?onboard=1'); return false; }
      return true;
    },

    /** Alt sekme çubuğunda aktif sayfayı işaretle. */
    tabbar: function (page) {
      var links = document.querySelectorAll('.tabbar a');
      for (var i = 0; i < links.length; i++) {
        if (links[i].getAttribute('data-tab') === page) links[i].setAttribute('aria-current', 'page');
        else links[i].removeAttribute('aria-current');
      }
    },

    /** Hak kartları ve destek hatları: önce önbellek, sonra sunucu, sunucu yoksa statik content.json (GitHub Pages). */
    content: function (cb) {
      var cached = lsGet('voki.content', null);
      if (cached) { try { cb(JSON.parse(cached), true); } catch (e) { } }
      function getJson(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
      getJson(Voki.api('content')).catch(function () { return getJson('content.json'); }).then(function (data) {
        lsSet('voki.content', JSON.stringify(data)); cb(data, false);
      }).catch(function () { if (!cached) cb(null, false); });
    }
  };

  global.Voki = Voki;

  if ('serviceWorker' in navigator) {
    global.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { }); });
  }
})(window);
