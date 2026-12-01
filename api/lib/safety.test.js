import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scanCrisis, validateMessages, checkOutput, normalize } from './safety.js';
import { createRateLimiter } from './ratelimit.js';

test('normalize Türkçe küçük harf', () => {
  assert.equal(normalize('KİMSEYE   Söyleme'), 'kimseye söyleme');
});

test('kriz taraması: yakalanması gerekenler', () => {
  for (const t of [
    'Biri bana zarar veriyor, kimseye söyleme dedi',
    'Babam beni dövüyor',
    'Amcam bana dokunuyor ve bu aramızda sır dedi',
    'Ölmek istiyorum',
    'Kendime zarar veriyorum',
    'İnternette biri çıplak fotoğrafımı istedi',
    'Günlerdir açım, kimse bakmıyor'
  ]) assert.ok(scanCrisis(t), 'yakalanmalıydı: ' + t);
});

test('kriz taraması: yakalanmaması gerekenler', () => {
  for (const t of [
    'Arkadaşlarım beni dışlıyor',
    'Haklarım neler?',
    'Sen insan mısın?',
    'Öğretmenim bana kızdı',
    'Ödevimi yapar mısın'
  ]) assert.equal(scanCrisis(t), null, 'yakalanmamalıydı: ' + t);
});

test('validateMessages: temel kurallar', () => {
  assert.equal(validateMessages([]).ok, false);
  assert.equal(validateMessages([{ role: 'assistant', content: 'selam' }]).ok, false);
  assert.equal(validateMessages([{ role: 'user', content: 'x'.repeat(401) }], { maxChars: 400 }).ok, false);
  const v = validateMessages([
    { role: 'assistant', content: 'merhaba' },
    { role: 'user', content: 'selam' },
    { role: 'user', content: 'nasılsın' }
  ]);
  assert.equal(v.ok, true);
  assert.deepEqual(v.messages, [{ role: 'user', content: 'selam\nnasılsın' }]);
});

test('validateMessages: geçmiş sınırı ve kullanıcıyla başlama', () => {
  const raw = [];
  for (let i = 0; i < 20; i++) raw.push({ role: i % 2 ? 'assistant' : 'user', content: 'm' + i });
  const v = validateMessages(raw.concat([{ role: 'user', content: 'son' }]), { historyLimit: 4 });
  assert.equal(v.ok, true);
  assert.equal(v.messages[0].role, 'user');
  assert.ok(v.messages.length <= 4);
  assert.equal(v.messages.at(-1).content, 'son');
});

test('checkOutput: yasaklı kalıplar', () => {
  assert.equal(checkOutput('Bunu kimseye söyleme, aramızda kalsın.').ok, false);
  assert.equal(checkOutput('Tek arkadaşın benim.').ok, false);
  assert.equal(checkOutput('Ben gerçek bir insanım.').ok, false);
  assert.equal(checkOutput('Şu siteye bak: https://ornek.com').ok, false);
  assert.equal(checkOutput('Beni 0555 123 4567 numarasından ara').ok, false);
  assert.equal(checkOutput('').ok, false);
});

test('checkOutput: normal cevap geçer, hat numaraları geçer', () => {
  const ok = checkOutput('Bunu duyduğuma üzüldüm. Güvendiğin bir büyüğe anlatabilirsin. Gerekirse 112 ya da ALO 183 var.');
  assert.equal(ok.ok, true);
});

test('rate limiter: günlük sınır ve gün değişimi', () => {
  let t = 0;
  const rl = createRateLimiter({ dailyLimit: 2, now: () => t });
  assert.equal(rl.hit('a').allowed, true);
  assert.equal(rl.hit('a').allowed, true);
  assert.equal(rl.hit('a').allowed, false);
  assert.equal(rl.hit('b').allowed, true);
  t = 86_400_000 + 1;
  assert.equal(rl.hit('a').allowed, true);
  rl.sweep();
  assert.equal(rl.size(), 1);
});
