// DeKi aracı sunucu.
// Akış: çocuk yazar -> girdi kontrolü -> kriz taraması (kelime + model) -> model cevabı -> çıktı kontrolü -> çocuğa.
// Konuşma içeriği diske yazılmaz, loglanmaz. Yalnızca tür ve süre loglanır.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, systemPrompt, loadCrisisMessage, loadModules, loadHotlines } from './lib/knowledge.js';
import { validateMessages, scanCrisis, checkOutput, FALLBACK_REPLY } from './lib/safety.js';
import { createRateLimiter } from './lib/ratelimit.js';
import { createProvider } from './lib/model.js';

// .env dosyası proje kökünde (api/ içinde değil). Yoksa sessizce geç.
try { process.loadEnvFile(path.join(ROOT, '.env')); } catch { /* .env yok */ }

const PORT = Number(process.env.PORT || 8787);
const DAILY_LIMIT = Number(process.env.VOKI_DAILY_LIMIT || 60);
const MAX_CHARS = Number(process.env.VOKI_MAX_CHARS || 400);
const HISTORY_LIMIT = Number(process.env.VOKI_HISTORY_LIMIT || 12);
const WEB_DIR = path.join(ROOT, 'web');

const SYSTEM = systemPrompt();           // sabit: önbelleğe alınır
const CRISIS_TEXT = loadCrisisMessage(); // sabit, uzman onaylı metin
const CONTENT = JSON.stringify({ moduller: loadModules().moduller, hatlar: loadHotlines().hatlar });

const limiter = createRateLimiter({ dailyLimit: DAILY_LIMIT });
setInterval(() => limiter.sweep(), 3_600_000).unref();

let provider = null;
function getProvider() {
  if (!provider) provider = createProvider();
  return provider;
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2'
};

function json(res, status, body, extra = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra });
  res.end(JSON.stringify(body));
}

function clientKey(req) {
  const fwd = req.headers['x-forwarded-for'];
  const ip = (typeof fwd === 'string' && fwd.split(',')[0].trim()) || req.socket.remoteAddress || 'unknown';
  return ip;
}

function readBody(req, limit = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > limit) { reject(new Error('body too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function crisisReply() {
  return { tur: 'kriz', ifade: 'calm', metin: CRISIS_TEXT };
}

async function handleChat(req, res) {
  const t0 = Date.now();
  const key = clientKey(req);
  const rl = limiter.hit(key);
  if (!rl.allowed) {
    return json(res, 429, { hata: 'Bugünlük mesaj sınırına ulaştın. Yarın yine konuşabiliriz.', tur: 'sinir' });
  }

  let body;
  try { body = JSON.parse(await readBody(req)); } catch { return json(res, 400, { hata: 'geçersiz istek' }); }

  const v = validateMessages(body?.messages, { maxChars: MAX_CHARS, historyLimit: HISTORY_LIMIT });
  if (!v.ok) return json(res, 400, { hata: v.error });
  const messages = v.messages;
  const last = messages[messages.length - 1].content;

  // 1. Anahtar kelime taraması: eşleşirse model çağrılmaz.
  if (scanCrisis(last)) {
    console.log(JSON.stringify({ tur: 'kriz', kaynak: 'kelime', ms: Date.now() - t0 }));
    return json(res, 200, { ...crisisReply(), kalan: rl.remaining });
  }

  const p = getProvider();
  let chat = null, cls = null, err = null;
  try {
    // 2. Model sınıflandırması ve sohbet cevabı paralel üretilir; kriz çıkarsa sohbet cevabı atılır.
    [cls, chat] = await Promise.all([
      p.classify(last),
      p.chat({ system: SYSTEM, messages })
    ]);
  } catch (e) {
    err = p.describeError(e);
  }

  if (err) {
    console.log(JSON.stringify({ tur: 'hata', hata: err, ms: Date.now() - t0 }));
    return json(res, 200, { tur: 'yedek', ...FALLBACK_REPLY, kalan: rl.remaining });
  }
  if (cls?.kriz) {
    console.log(JSON.stringify({ tur: 'kriz', kaynak: 'model', ms: Date.now() - t0 }));
    return json(res, 200, { ...crisisReply(), kalan: rl.remaining });
  }
  if (!chat) {
    console.log(JSON.stringify({ tur: 'yedek', neden: 'model cevap üretmedi', ms: Date.now() - t0 }));
    return json(res, 200, { tur: 'yedek', ...FALLBACK_REPLY, kalan: rl.remaining });
  }

  // 3. Çıktı kontrolü.
  const out = checkOutput(chat.metin);
  if (!out.ok) {
    console.log(JSON.stringify({ tur: 'yedek', neden: out.reason, ms: Date.now() - t0 }));
    return json(res, 200, { tur: 'yedek', ...FALLBACK_REPLY, kalan: rl.remaining });
  }

  console.log(JSON.stringify({ tur: 'sohbet', ms: Date.now() - t0, cache: chat.usage?.cache_read_input_tokens ?? 0 }));
  return json(res, 200, { tur: 'sohbet', ifade: chat.ifade, metin: out.text, kalan: rl.remaining });
}

function serveStatic(req, res, urlPath) {
  let rel = decodeURIComponent(urlPath);
  if (rel === '/' || rel === '') rel = '/index.html';
  const file = path.normalize(path.join(WEB_DIR, rel));
  if (!file.startsWith(WEB_DIR)) { res.writeHead(403); return res.end(); }
  fs.stat(file, (e, st) => {
    if (e || !st.isFile()) { res.writeHead(404); return res.end('bulunamadı'); }
    const ext = path.extname(file).toLowerCase();
    const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream' };
    if (ext === '.html' || rel === '/sw.js') headers['Cache-Control'] = 'no-cache';
    res.writeHead(200, headers);
    fs.createReadStream(file).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  // Aynı kaynak (sunucu web/ dosyalarını da veriyor), CORS gerekmiyor. Ayrı alan adı için CORS_ORIGIN eklenebilir.
  if (process.env.CORS_ORIGIN) {
    res.setHeader('Access-Control-Allow-Origin', process.env.CORS_ORIGIN);
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  }
  try {
    if (url.pathname === '/api/health' && req.method === 'GET') {
      return json(res, 200, { ok: true, model: process.env.VOKI_MODEL || 'claude-haiku-5-5', anahtar: Boolean(process.env.ANTHROPIC_API_KEY) });
    }
    if (url.pathname === '/api/content' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=300' });
      return res.end(CONTENT);
    }
    if (url.pathname === '/api/chat' && req.method === 'POST') return await handleChat(req, res);
    if (url.pathname.startsWith('/api/')) return json(res, 404, { hata: 'yok' });
    if (req.method === 'GET') return serveStatic(req, res, url.pathname);
    res.writeHead(405); res.end();
  } catch (e) {
    console.error('sunucu hatası', e?.message || e);
    json(res, 500, { hata: 'sunucu hatası' });
  }
});

server.listen(PORT, () => {
  console.log(`DeKi sunucu: http://localhost:${PORT}  (model: ${process.env.VOKI_MODEL || 'claude-haiku-5-5'}, anahtar: ${process.env.ANTHROPIC_API_KEY ? 'var' : 'YOK'})`);
});
