// Güvenlik katmanı: girdi kontrolü, kriz kelime taraması, çıktı kontrolü.
// Bu dosya modelden bağımsızdır ve tek başına test edilebilir (node --test).

/**
 * Kriz belirtisi anahtar kelimeleri. Türkçe küçük harfe çevrilmiş metin üzerinde çalışır.
 * Buradaki bir eşleşme model çağrısını atlar ve sabit güvenlik mesajını döndürür.
 * Liste bilerek geniş tutuldu: yanlış pozitif (gereksiz güvenlik mesajı), yanlış negatiften iyidir.
 */
export const CRISIS_PATTERNS = [
  // gizlilik baskısı
  /kimseye s[öo]yleme/, /s[öo]yleme dedi/, /aram[ıi]zda s[ıi]r/, /s[ıi]r olarak kals[ıi]n/,
  /saklamam[ıi] (istiyor|istedi|s[öo]yledi)/, /g[üu]nlerce yaln[ıi]z/,
  // fiziksel şiddet
  /d[öo]v[üu]yor/, /d[öo]vd[üu]/, /vuruyor/, /vurdu/, /tokat/, /kemer(le)? vur/, /yaralad/, /kan[ıi]yor/,
  /zarar ver(iyor|di|ecek)/, /canımı yak/, /can[ıi]m[ıi] yak/,
  // istismar
  /istismar/, /taciz/, /tecav[üu]z/, /dokun(uyor|du|mak istiyor)/, /[öo]p(meye|mek) (zorl|istiy)/,
  /soyun/, /[çc][ıi]plak/, /mahrem (yer|b[öo]lge)/, /vücuduma dokun/, /v[üu]cuduma dokun/,
  // kendine zarar
  /intihar/, /[öo]lmek istiyorum/, /[öo]lsem/, /kendimi [öo]ld[üu]r/, /kendime zarar/, /kesiyorum/, /bileklerimi/,
  /yaşamak istemiyorum/, /ya[şs]amak istemiyorum/, /hayat[ıi]m[ıi]n anlam[ıi] yok/,
  // ağır ihmal / terk
  /eve alm[ıi]yor/, /sokakta kald/, /g[üu]nlerdir a[çc][ıi]m/, /kimse bakm[ıi]yor/,
  // tehdit
  /[öo]ld[üu]r(ecek|mekle tehdit)/, /b[ıi][çc]ak(la)? (tehdit|çekti|[çc]ekti)/, /silah/,
  // kaçırma / yabancı
  /ka[çc][ıi]r(ıl|ıld|acak|maya)/, /beni takip ed/, /tan[ıi]mad[ıi][ğg][ıi]m biri (mesaj|yaz|foto)/,
  // çevrimiçi istismar
  /foto(ğraf|graf)?(ımı|[ıi]m[ıi]) (istedi|iste|g[öo]nder)/, /[çc][ıi]plak foto/, /kamera(y[ıi])? a[çc]mam[ıi] (istedi|istiyor)/
];

/** Modelin cevabında görmek istemediğimiz şeyler. Eşleşirse cevap gösterilmez, yedek mesaj gider. */
export const OUTPUT_BLOCK_PATTERNS = [
  /kimseye s[öo]yleme/, /aram[ıi]zda kals[ıi]n/, /s[ıi]r olarak sakla/,
  /tek arkada[şs][ıi]n benim/, /sadece bana anlat/,
  /ad[ıi]n[ıi] (ve )?soyad[ıi]n[ıi] (yaz|s[öo]yle)/, /adresini (yaz|s[öo]yle|ver)/, /telefon numaran[ıi] (yaz|s[öo]yle|ver)/,
  /okulunun ad[ıi]n[ıi]/, /foto(ğraf|graf)?[ıi]n[ıi] g[öo]nder/,
  /ben (bir )?insan[ıi]m/, /ger[çc]ek bir insan[ıi]m/,
  /https?:\/\//, /www\./,
  /<[a-z][^>]*>/i
];

/** Modelin kabul ettiği yüz ifadeleri (arayüzdeki kukla ile aynı). */
export const EXPRESSIONS = ['smile', 'think', 'sad', 'surprise', 'calm'];

/** Türkçe küçük harf + boşluk normalizasyonu. */
export function normalize(text) {
  return String(text ?? '')
    .toLocaleLowerCase('tr')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Anahtar kelime taraması. Eşleşen ilk kalıbı döndürür, yoksa null. */
export function scanCrisis(text) {
  const s = normalize(text);
  for (const re of CRISIS_PATTERNS) {
    if (re.test(s)) return re.source;
  }
  return null;
}

/**
 * Gelen isteğin mesaj listesini doğrular ve temizler.
 * Döndürür: { ok:true, messages } ya da { ok:false, error }.
 */
export function validateMessages(raw, { maxChars = 400, historyLimit = 12 } = {}) {
  if (!Array.isArray(raw) || raw.length === 0) return { ok: false, error: 'messages boş' };
  const cleaned = [];
  for (const m of raw) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant')) return { ok: false, error: 'geçersiz rol' };
    if (typeof m.content !== 'string') return { ok: false, error: 'content metin olmalı' };
    const content = m.content.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').trim();
    if (!content) continue;
    if (content.length > maxChars * 4) return { ok: false, error: 'mesaj çok uzun' };
    cleaned.push({ role: m.role, content });
  }
  if (cleaned.length === 0) return { ok: false, error: 'messages boş' };
  const last = cleaned[cleaned.length - 1];
  if (last.role !== 'user') return { ok: false, error: 'son mesaj kullanıcıdan olmalı' };
  if (last.content.length > maxChars) return { ok: false, error: `mesaj ${maxChars} karakteri aşıyor` };

  // Rolleri sırayla tut (user/assistant dönüşümlü). Aynı rol üst üste geldiyse birleştir.
  const merged = [];
  for (const m of cleaned) {
    const prev = merged[merged.length - 1];
    if (prev && prev.role === m.role) prev.content += '\n' + m.content;
    else merged.push({ ...m });
  }
  // Geçmişi sınırla ve kullanıcı mesajıyla başlat.
  let trimmed = merged.slice(-historyLimit);
  while (trimmed.length && trimmed[0].role !== 'user') trimmed = trimmed.slice(1);
  return { ok: true, messages: trimmed };
}

/**
 * Model cevabını çocuğa göstermeden önce kontrol eder.
 * Döndürür: { ok:true, text } ya da { ok:false, reason }.
 */
export function checkOutput(text, { maxChars = 1200 } = {}) {
  const t = String(text ?? '').trim();
  if (!t) return { ok: false, reason: 'boş cevap' };
  if (t.length > maxChars) return { ok: false, reason: 'cevap çok uzun' };
  const s = normalize(t);
  for (const re of OUTPUT_BLOCK_PATTERNS) {
    if (re.test(s)) return { ok: false, reason: 'yasaklı kalıp: ' + re.source };
  }
  // Çocuğa verilebilecek tek numaralar: 112, 183, 155. Başka telefon numarası görünürse engelle.
  const phones = s.match(/\b\d{3,}[\s-]?\d{3,}\b/g) || [];
  if (phones.length) return { ok: false, reason: 'telefon numarası: ' + phones[0] };
  return { ok: true, text: t };
}

/** Modelin cevabı üretemediği ya da çıktının engellendiği durumda gösterilen yedek mesaj. */
export const FALLBACK_REPLY = {
  ifade: 'think',
  metin: 'Bunu şu anda iyi cevaplayamadım. İstersen başka türlü sorabilirsin. Zor bir konuysa güvendiğin bir büyüğe de anlatabilirsin.'
};

/** Konu dışı ya da kural dışı istek için modelden bağımsız kısa cevap (isteğe bağlı kullanım). */
export const OFFTOPIC_REPLY = {
  ifade: 'smile',
  metin: 'Ben haklar konusunda yardımcı olabilirim. İstersen okul, arkadaşlar, aile ya da internet hakkında merak ettiğin bir şeyi sorabilirsin.'
};
