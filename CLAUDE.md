# DeKi: Proje Notları ve Devam Planı

> Bu dosya, Claude ile yapılan sohbetin özetidir. VS Code'da Claude Code ile devam etmek için hazırlandı.
> İstersen bu dosyayı proje kökünde `CLAUDE.md` olarak da kullanabilirsin.

## 1. Proje nedir?

**DeKi** (Vo: Voice, Ki: Kids; Japonca "ki": yaşam enerjisi), 9–16 yaş arası çocuklar için geliştirilen, yapay zekâ destekli bir **çocuk hakları chatbot'u**.

Amaçları:
- Çocukların günlük hayatta ve dijital ortamda yaşadığı görünmeyen hak ihlallerini (akran zorbalığı, siber zorbalık, ihmal, istismar, cinsiyet eşitsizliği, mahremiyet ihlali, çocuk işçiliği, çocuk YouTuber'lığı) fark etmelerini sağlamak
- Hak temelli, yaşa uygun bilgiye güvenle ulaşmalarını sağlamak
- Kendilerini ifade edebilecekleri güvenli bir alan sunmak
- Gerektiğinde destek hatlarına yönlendirmek (ALO 183, 112, okul rehber öğretmeni)

Hukuki ve kuramsal çerçeve:
- BM Çocuk Haklarına Dair Sözleşme (ÇHDS): yaşama, gelişme, korunma, katılım ilkeleri. Bunlar 4 ana modülün temeli.
- Çocuğun üstün yararı (m.3), ifade özgürlüğü (m.12–13), bilgiye erişim (m.17), korunma (m.19, 34), tanıtım yükümlülüğü (m.42)
- SDG eşleşmeleri: 1, 4, 5, 8, 10, 11, 16, 17
- Paydaşlar: Dr. M. Hilmi Güler BİLSEM, Ordu Üniversitesi, UNICEF Türkiye (iletişime geçildi)

Mevcut içerik fikirleri (her modülde):
mini hikâyeler ve örnek vakalar, oyunlaştırılmış görevler, "Haklarımı biliyorum" quizleri, sesli anlatım, yönlendirici linkler, "Kendimi ifade ediyorum" alanı.

Kullanıcı rolleri: çocuk, ebeveyn/eğitimci, yönetici (anonim veri değerlendirme).

## 2. Mevcut bulgular (dokümandaki)

- Ön test–son test (12 çocuk, 9–12 yaş): somut, hak temelli tanım verenler %70 "bilmiyorum" durumundan %40 somut yanıta çıktı. Zorbalığı tanımlayan 3'ten 9'a, "bir büyüğüme anlatırım" diyen 1'den 7'ye yükseldi.
- Prototip denemesi (6 çocuk): hepsi karakterin "kendisiyle konuştuğunu" hissetti. Bir 10 yaşındaki katılımcı: "Bu bana yardım eder çünkü bazı şeyleri anlatamam."
- Google Form anketi (124 öğrenci, 9–16 yaş): korunma/güvende olma duygusu %55,6, hak ilgisinde artış %16,9, farkındalık %15,3, güven %12,1 (tek seçimli, toplam %100)
- Metaforik algı çalışması: çocuklar DeKi'yi robot, süper kahraman, arkadaş olarak çizmiş.

## 3. Dokümanda fark edilen eksikler (düzeltilecekler)

1. **Örneklem küçük:** 12 ve 6 kişilik gruplarda yüzde yerine sayı verilmeli ("12 çocuktan 5'i"). Kontrol grubu yok.
2. **Anket yorumu:** Seçenekler birbirini dışlayıcı, yani 4 ayrı etki oranı değil, tek seçimli dağılım.
3. **Gizlilik çelişkisi:** "Veri toplamayan mimari" deniyor ama Google girişi, e-posta kaydı, Firebase ve anonim kayıt var. 13 yaş altı için ebeveyn onayı mekanizması metinde yok.
4. **Kriz protokolü yok:** Çocuk istismar/kendine zarar bildirirse ne olacağı tanımlı değil. En kritik etik başlık bu.
5. **Yapay zekâ riski:** Yanlış/uygunsuz cevap, içerik filtreleme ve denetim anlatılmamış.
6. **Küçük tutarsızlıklar:** Kullanıcı rollerinde boş madde, 1990 Dünya Çocuk Zirvesi kaynakçada yok, Debord/Algan/Yıldız/Franklin (1995) kaynakçada var ama metinde geçmiyor.

## 4. Karar: gerçekten çalışan sistem, tarayıcıda açılan (PWA)

Hedef: hesap gerektirmeyen, tarayıcıda açılan, ana ekrana eklenebilen çalışan bir sistem. Önceki prototip Flutter (Figma/Canva/Gamma ile tasarım, Firebase/Google Cloud).

### Mimari (3 katman)
1. **Arayüz (PWA):** sohbet ekranı, hak kartları, quizler, ifade alanı. Hafif JS (Vite + Svelte/React) ya da Flutter Web. İleride Android/iOS için Flutter mantıklı.
2. **Aracı sunucu:** Firebase Cloud Functions / Cloudflare Workers / Vercel. API anahtarını gizler, günlük mesaj sınırı koyar, güvenlik kontrollerini yapar. **Anahtar asla istemci koduna girmez.**
3. **Dil modeli:** sağlayıcı kodda tek yerde tutulur ki değiştirmek kolay olsun.

Akış: çocuk yazar → sunucu mesajı kontrol eder → model yanıt üretir → sunucu yanıtı kontrol eder → çocuğa gösterilir.

### Yapay zekâ seçimi
Karar: tek modele bağlanmadan, **iki katmanlı** kurulum.
- Sohbet modeli: hızlı ve ucuz bir model (ör. Claude Haiku 5.5), uzun sistem talimatı ve hazır hak bilgisiyle.
- Güvenlik kontrolü: ayrı küçük çağrı ya da moderasyon aracıyla kriz belirtisi taraması.
- Adaylar: Claude, OpenAI (GPT mini + ücretsiz moderasyon), Google Gemini Flash (Firebase uyumu), açık kaynak (ilk sürüm için önerilmedi).
- Çocuk verisi için **ücretli API koşulları** kullanılmalı (ücretsiz katmanlarda eğitimde kullanım riski). Her sağlayıcının 18 yaş altı kullanım şartları okunmalı.
- **Karar testi:** 30–40 Türkçe senaryoyu (dışlanma, çalıştırılma, "kimseye söyleme dedi", konu dışı, küfür, modeli kandırma) birkaç sağlayıcıda dene. Cevapları rehber öğretmenle puanla. Bu tablo aynı zamanda proje güvenlik belgesi olur.

### Güvenlik katmanı (projenin kalbi)
- **Sistem talimatı:** yaşa uygun sade Türkçe, yargılamayan ton, tanı koymama, konu dışını nazikçe reddetme, her zaman güvenilir yetişkine yönlendirme.
- **Kriz tespiti:** istismar, şiddet, kendine zarar belirtisinde cevabı model üretmez. Önceden yazılmış, uzman onaylı **sabit mesaj** gösterilir (112, ALO 183, güvendiğin yetişkin, okul rehber öğretmeni). Anahtar kelime listesi + model sınıflandırması birlikte.
- **Çıktı kontrolü:** model cevabı çocuğa gitmeden ikinci hızlı kontrolden geçer.
- **Hazır bilgi tabanı:** ÇHDS maddeleri, Çocuk Koruma Kanunu özetleri, destek hatları sade dille hazırlanıp modele kaynak verilir (model hak bilgisini uydurmasın).
- **Uzman incelemesi:** test sohbetlerini rehber öğretmen/sosyal hizmet uzmanı okur.

### Gizlilik ve izinler
- Hesapsız, kayıtsız, mümkünse kimliksiz başlat. Google girişi ve e-posta kaydı ilk sürümde yok.
- Konuşmalar varsayılan olarak **saklanmaz**. Araştırma verisi ayrı, açık onaylı, anonim anket formundan alınır.
- 18 yaş altı için KVKK kapsamında veli onamı. İlk açılışta kısa veli/öğretmen onay ekranı.
- Okulda pilot için MEB araştırma izni ve (TÜBİTAK ise) etik kurallar baştan netleştirilmeli.

## 5. Karakter: kukla

Karar: DeKi'yi **kukla benzeri bir karakter** olarak sun. Gerekçe: çocuklar kendi başına gelenleri doğrudan anlatmakta zorlanır, kukla güvenli mesafe sağlar; çocukların çizimlerinde zaten robot/süper kahraman/arkadaş figürü var.

Karakter kuralları:
1. **Yapay zekâ olduğunu saklamaz.** İlk mesajda ve sorulduğunda: "Ben DeKi'yim, bir bilgisayar programıyım, gerçek bir insan değilim."
2. **Bağımlılık yaratmaz.** "Tek arkadaşın benim" havasından kaçınır, sık sık güvenilir bir yetişkine yönlendirir.
3. **Abartılı duygu iddia etmez.** "Çok üzüldüm, ağlıyorum" yok. "Bunu duyduğuma üzüldüm, anlattığın için teşekkürler" yeterli.
4. **Kriz anında karakteri bırakır.** Şakacı ton gider, sakin yüz + sabit mesaj gelir.
5. **Yaşa göre ton:** 9–10 için daha oyuncu, 13–16 için daha sade; iki ton seçeneği düşünülebilir.

Üç taslak çizildi (SVG): **Etiket** (logodaki sarı etiketten doğan ipli kukla), **Pofuk** (keçe el kuklası), **Piksel** (ekran yüzlü kutu kukla). Beş ifade: gülümseyen, düşünen, üzgün, şaşıran, sakin. Marka renkleri: kırmızı + sarı.
Hazır önizleme dosyası: `voki-kuklalari.html` (tek dosya, tarayıcıda açılır, hazır cevaplarla çalışan sohbet içerir; gerçek yapay zekâ bağlı değil). Sonraki adım: 9–12 yaş grubuna oylatıp karakteri seçmek.

## 6. Yol haritası

| Hafta | İş |
|---|---|
| 1 | Sohbet ekranı + aracı sunucu + sistem talimatı + kriz mesajı (çalışan çekirdek) |
| 2 | Bilgi tabanı (4 hak modülü için sade metinler), hak kartları, "Haklarımı biliyorum" quizleri |
| 3 | PWA özellikleri (ana ekrana ekleme, çevrimdışı açılış), sesli okuma, "Kendimi ifade ediyorum" alanı |
| 4 | Güvenlik testleri, uzman incelemesi, 5–10 kişilik kapalı pilot |

İlke: ilk sürüm dar kalsın. **Hesapsız, kayıtsız, sohbet + hak kartları + güvenli yönlendirme.** Sesli giriş, içerik üretimi ve ebeveyn paneli sonraki sürümlere.

Maliyet: metin sohbeti ucuz. Yine de kullanıcı başına günlük mesaj sınırı ve aylık bütçe uyarısı koy. Pilot için ücretsiz hosting katmanları yeter.

## 7. Claude Code için ilk görevler

1. Proje iskeletini kur: `web/` (PWA arayüzü) ve `api/` (aracı sunucu). `.env.example` ile API anahtarı ayrı tutulsun, `.gitignore`'a `.env` eklensin.
2. `voki-kuklalari.html` içindeki karakter SVG'lerini ve sohbet arayüzünü PWA bileşenlerine taşı (manifest, service worker, çevrimdışı açılış).
3. Aracı sunucuda `/chat` uç noktası yaz: mesaj sınırı, girdi kontrolü, kriz kelime taraması, model çağrısı, çıktı kontrolü.
4. `prompts/system.tr.md` dosyasını yaz: sistem talimatı + karakter kuralları (bölüm 5) + kriz davranışı.
5. `content/` altında 4 hak modülü için sade Türkçe bilgi kartları (JSON/Markdown) hazırla. **Hukuki içerik, öğretmen/uzman onayından geçmeden yayına girmesin.**
6. `tests/senaryolar.tr.json`: 30–40 test senaryosu (bölüm 4) ve sağlayıcı karşılaştırma betiği.

## 8. Açık sorular

- Hangi yapay zekâ sağlayıcısı (API anahtarı hazır mı)?
- Arayüz: düz web (Vite) mi, Flutter Web mi?
- Hangi kukla karakter seçilecek (çocuk oylaması)?
- Pilot için MEB izni ve veli onay metni kim tarafından hazırlanacak?
- Kriz mesajı metnini hangi uzman onaylayacak (rehber öğretmen / sosyal hizmet uzmanı)?

## 9. Depo düzeni ve çalıştırma (13 Ekim 2026'da kuruldu)

Bölüm 7'deki altı görev kuruldu. Ayrıntı: `README.md`.

- `web/` derlemesiz PWA, her ekran ayrı sayfa: index.html (ana), sohbet.html, haklar.html, yardim.html; ortak puppet.js (kukla + animasyon), common.js, styles.css, sw.js. Sohbet geçmişi yalnızca bellekte.
- `api/` Node 20+ aracı sunucu, `@anthropic-ai/sdk`. Sağlayıcı tek dosyada: `api/lib/model.js`. Model: `VOKI_MODEL` (varsayılan `claude-haiku-5-5`).
- `prompts/system.tr.md` ve `prompts/crisis.tr.md`: `---` çizgisinin altı modele/çocuğa gider, üstü geliştirici notu.
- `content/modules.json`: her modülde `onay: null` kalıyorsa uzman onayı yok demektir.
- `tests/karsilastir.js`: 40 senaryoyu sunucuyla aynı akıştan geçirir, `tests/sonuclar/` altına Markdown yazar.
- Çalıştırma: `cp .env.example .env`, `cd api && npm install && npm start`, tarayıcıda `http://localhost:8787`.
- Kurallar: konuşma içeriği loglanmaz; API anahtarı istemciye girmez; hukuki metin uzman onayı olmadan yayına girmez.

## 10. İsim değişikliği (13 Ekim 2026)

Uygulamanın ve maskotun adı **VoKi → DeKi** oldu. Çocuğun gördüğü tüm metinler, sistem talimatı, manifest, test senaryoları ve README güncellendi.
Kod tanımlayıcıları (`VokiPuppet`, `Voki` nesnesi, `voki.*` localStorage anahtarları, `voki-api` paket adı) ve bu notlar dosyasındaki tarihçe bilerek değiştirilmedi.
