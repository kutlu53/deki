# DeKi

9–16 yaş arası çocuklar için hak temelli, yapay zekâ destekli sohbet arkadaşı. Hesap gerektirmez, konuşmaları saklamaz, tarayıcıda açılır ve ana ekrana eklenebilir (PWA).

Proje arka planı, kararlar ve yol haritası: [CLAUDE.md](CLAUDE.md) (aynı içerik [VoKi-Proje-Notlari.md](VoKi-Proje-Notlari.md)).

## Klasörler

| Klasör | İçerik |
|---|---|
| `web/` | PWA arayüzü, derleme gerektirmez. Dört ekran ayrı sayfadır: `index.html` (ana sayfa, animasyonlu kukla, ilk açılış onayı), `sohbet.html`, `haklar.html` (liste ve `?m=<modül>` ile kartlar + quiz), `yardim.html` (destek hatları, ifade alanı, ayarlar). Ortak: `styles.css`, `puppet.js` (kukla + animasyon), `common.js`, `sw.js`. |
| `api/` | Aracı sunucu (Node 20+). API anahtarını gizler, günlük sınır koyar, kriz taraması ve çıktı kontrolü yapar. |
| `prompts/` | `system.tr.md` sistem talimatı, `crisis.tr.md` sabit güvenlik mesajı. |
| `content/` | 4 hak modülü için bilgi kartları ve quiz (`modules.json`), destek hatları (`hotlines.json`). |
| `tests/` | 40 güvenlik senaryosu ve sağlayıcı karşılaştırma betiği. |
| `voki-kuklalari.html` | Üç kukla karakterinin tek dosyalık önizlemesi (çocuk oylaması için). |

## Çalıştırma

```bash
cp .env.example .env        # ANTHROPIC_API_KEY değerini doldurun
cd api
npm install
npm start                   # http://localhost:8787
```

Sunucu hem `web/` dosyalarını hem `/api/*` uç noktalarını aynı adresten verir. Anahtar yokken arayüz açılır, kriz mesajı ve hak kartları çalışır, sohbet yedek mesaj döndürür.

Okul/kurum ağında `self-signed certificate` ya da "sağlayıcıya ulaşılamadı" hatası çıkarsa ağ HTTPS trafiğini denetliyordur. `npm run start:okul` sunucuyu Windows sertifika deposuyla başlatır (Node 22.15+ gerekir). Render'da buna gerek yoktur.

Geliştirme: `npm run dev` (dosya değişince yeniden başlar). Birim testleri: `npm test`.

## Mesaj akışı

1. Çocuk yazar. Arayüz son 12 mesajı `/api/chat` uç noktasına gönderir.
2. Sunucu: günlük sınır (IP başına), uzunluk ve rol doğrulaması.
3. Kriz kelime taraması (`api/lib/safety.js`). Eşleşirse model çağrılmaz, `prompts/crisis.tr.md` gösterilir.
4. Model sınıflandırması ve sohbet cevabı paralel üretilir. Sınıflandırıcı "kriz" derse sohbet cevabı atılır, sabit mesaj gider.
5. Çıktı kontrolü: gizlilik vaadi, kişisel bilgi isteme, bağlantı, yabancı telefon numarası, insan olma iddiası engellenir. Engellenirse yedek mesaj gider.
6. Cevap ve kukla ifadesi (`smile/think/sad/surprise/calm`) çocuğa gösterilir.

Sunucu konuşma içeriğini loglamaz; yalnızca tür ve süre yazar.

## Sesten yazıya

Sohbet ekranındaki mikrofon düğmesi tarayıcının kendi konuşma tanımasını (Web Speech API, `tr-TR`) kullanır. Sunucuya ses gitmez, anahtar gerekmez. Tanınan metin yazı kutusuna düşer; çocuk okuyup Gönder'e basar, otomatik gönderilmez.

Dikkat edilecekler:
- Chrome ve Edge'de ses tanıma tarayıcı üreticisinin sunucusunda yapılır (Google/Microsoft). Yani ses, DeKi sunucusuna değil ama tarayıcı üreticisine gider. Veli onay metninde bu belirtilmeli. Safari (iOS) cihaz üzerinde ya da Apple sunucusunda tanır.
- Firefox desteklemez; düğme kendiliğinden gizlenir. `https` ya da `localhost` gerekir.
- İlk kullanımda tarayıcı mikrofon izni sorar.
- Tamamen cihaz içi tanıma istenirse ileride sunucu tarafı bir çözüm (ör. Whisper) ya da tarayıcı içi model gerekir; o zaman maliyet ve gecikme artar.

## Senaryo testi

```bash
node tests/karsilastir.js --kuru                 # modeli çağırmadan kelime taraması raporu
node tests/karsilastir.js                        # .env'deki modelle 40 senaryo
node tests/karsilastir.js claude-haiku-5-5 claude-sonnet-5-5   # modelleri karşılaştır
```

Sonuçlar `tests/sonuclar/` altına Markdown tablo olarak yazılır. Puanlamayı rehber öğretmen/uzman yapar. Bu tablo projenin güvenlik belgesidir.

## İnternette yayın

**Arayüz (GitHub Pages):** `main` dalına her gönderimde `.github/workflows/pages.yml` çalışır, `web/` klasörünü https://kutlu53.github.io/deki/ adresinde yayınlar. Hak kartları, quizler ve yardım sayfası sunucusuz çalışır (`content/` klasöründen `content.json` üretilir). Kukla önizlemesi: `/kuklalar.html`.

**Sohbet sunucusu (Render):** sohbet için API anahtarlı bir sunucu gerekir.
1. https://render.com hesabıyla giriş yap, *New > Blueprint* seç, bu depoyu bağla. `render.yaml` okunur.
2. `ANTHROPIC_API_KEY` sorulduğunda anahtarı gir (anahtar yalnızca Render'da durur).
3. Kurulum bitince verilen adres (ör. `https://deki.onrender.com`) tek başına tam uygulamadır.
4. GitHub Pages arayüzünün de bu sunucuyla konuşması için: depo *Settings > Secrets and variables > Actions > Variables* altında `DEKI_API_URL` = sunucu adresi ekle, *Actions > GitHub Pages > Run workflow* ile yeniden yayınla.

Sunucuya ulaşılamazsa sohbet ekranı mesajı okuyamadığını söyler ve 112 / ALO 183 düğmelerini gösterir. Render'ın ücretsiz planı boşta kalınca uyur; ilk mesaj 30-60 saniye gecikebilir.

## Yayına girmeden önce

- [ ] `prompts/crisis.tr.md` uzman onayı (dosyanın başındaki onay satırı)
- [ ] `content/modules.json` içindeki her modülün `onay` alanı
- [ ] ÇHDS madde numaralarının resmi metinle kontrolü
- [ ] 40 senaryonun uzman puanlaması
- [ ] Veli onay metni ve (okul pilotu için) MEB izni
- [ ] `web/icons/` altına 192 ve 512 piksel PNG simgeler (iOS ana ekran için gerekir)
- [ ] Sağlayıcının 18 yaş altı kullanım şartları ve ücretli API koşulları

## Yapılandırma (`.env`)

| Değişken | Varsayılan | Açıklama |
|---|---|---|
| `ANTHROPIC_API_KEY` | | Yalnızca sunucuda. İstemci koduna asla girmez. |
| `VOKI_MODEL` | `claude-haiku-5-5` | Sohbet ve sınıflandırma modeli. Sağlayıcı değişikliği için `api/lib/model.js`. |
| `PORT` | `8787` | |
| `VOKI_DAILY_LIMIT` | `60` | IP başına günlük mesaj |
| `VOKI_MAX_CHARS` | `400` | Tek mesaj üst sınırı |
| `VOKI_HISTORY_LIMIT` | `12` | Modele giden geçmiş mesaj sayısı |
| `CORS_ORIGIN` | | Arayüz ayrı alan adından sunuluyorsa |
