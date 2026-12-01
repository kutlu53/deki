// Basit günlük mesaj sınırı (bellek içi). Tek sunucu örneği için yeterli.
// Çoklu örnek ya da sunucusuz ortamda (Cloudflare/Vercel) KV benzeri bir depoya taşınmalı.

export function createRateLimiter({ dailyLimit = 60, now = () => Date.now() } = {}) {
  const counts = new Map(); // key -> { day, count }

  function dayOf(ts) {
    return Math.floor(ts / 86_400_000);
  }

  /** Sayacı artırır. Döndürür: { allowed, remaining }. */
  function hit(key) {
    const day = dayOf(now());
    let rec = counts.get(key);
    if (!rec || rec.day !== day) {
      rec = { day, count: 0 };
      counts.set(key, rec);
    }
    if (rec.count >= dailyLimit) return { allowed: false, remaining: 0 };
    rec.count += 1;
    return { allowed: true, remaining: dailyLimit - rec.count };
  }

  /** Eski günlerin kayıtlarını temizler. */
  function sweep() {
    const day = dayOf(now());
    for (const [k, rec] of counts) if (rec.day !== day) counts.delete(k);
  }

  return { hit, sweep, size: () => counts.size };
}
