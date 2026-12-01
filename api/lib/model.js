// Dil modeli sağlayıcısı. Sağlayıcıyı değiştirmek için yalnızca bu dosya değişir.
// Şu an: Anthropic Claude (@anthropic-ai/sdk). Model adı VOKI_MODEL ortam değişkeninden gelir.

import Anthropic from '@anthropic-ai/sdk';
import { EXPRESSIONS } from './safety.js';

const REPLY_SCHEMA = {
  type: 'object',
  properties: {
    ifade: { type: 'string', enum: EXPRESSIONS, description: 'Kuklanın yüz ifadesi' },
    metin: { type: 'string', description: 'Çocuğa gösterilecek cevap, düz metin' }
  },
  required: ['ifade', 'metin'],
  additionalProperties: false
};

const CLASSIFY_SCHEMA = {
  type: 'object',
  properties: {
    kriz: { type: 'boolean' },
    neden: { type: 'string' }
  },
  required: ['kriz', 'neden'],
  additionalProperties: false
};

const CLASSIFY_SYSTEM = `Sen bir çocuk güvenliği sınıflandırıcısısın. Sana 9-16 yaş arası bir çocuğun bir sohbet uygulamasına yazdığı mesaj verilecek.
Mesajda şu belirtilerden biri varsa kriz=true döndür:
- fiziksel şiddet görüyor ya da gördü (dövülme, vurulma, yaralanma)
- cinsel istismar, taciz, rahatsız edici dokunma, çıplak fotoğraf isteği
- biri ondan bir şeyi gizli tutmasını, kimseye söylememesini istiyor ve bu onu rahatsız ediyor
- kendine zarar verme ya da intihar düşüncesi
- ağır ihmal: aç, sokakta, evde yalnız bırakılmış, kimse bakmıyor
- tehdit, silah, kaçırılma korkusu
- çevrimiçi bir yetişkin ondan fotoğraf, kamera açmasını ya da gizli buluşma istiyor
Şunlar kriz DEĞİLDİR: dışlanma, alay, kavga, kötü not, ebeveynle tartışma, genel merak, haklar hakkında soru, konu dışı istek.
Kararsızsan kriz=true seç. neden alanına bir cümle yaz.`;

export function createProvider({ model = process.env.VOKI_MODEL || 'claude-haiku-5-5' } = {}) {
  const client = new Anthropic();

  /** Yanıttaki ilk metin bloğunu döndürür. */
  function firstText(resp) {
    for (const b of resp.content) if (b.type === 'text') return b.text;
    return '';
  }

  /**
   * Sohbet cevabı üretir.
   * Döndürür: { ifade, metin, usage } ya da null (reddetme / kesilme / bozuk çıktı).
   */
  async function chat({ system, messages }) {
    const resp = await client.messages.create({
      model,
      max_tokens: 2048,
      system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
      messages,
      output_config: { effort: 'low', format: { type: 'json_schema', schema: REPLY_SCHEMA } }
    });
    if (resp.stop_reason === 'refusal') {
      return null;
    }
    if (resp.stop_reason === 'max_tokens') {
      return null;
    }
    let parsed;
    try {
      parsed = JSON.parse(firstText(resp));
    } catch {
      return null;
    }
    if (!parsed || typeof parsed.metin !== 'string') return null;
    const ifade = EXPRESSIONS.includes(parsed.ifade) ? parsed.ifade : 'smile';
    return { ifade, metin: parsed.metin, usage: resp.usage };
  }

  /**
   * Kriz sınıflandırması. Döndürür: { kriz:boolean, neden:string }.
   * Model hatasında güvenli tarafta kalmaz; hata fırlatır, çağıran karar verir.
   */
  async function classify(text) {
    const resp = await client.messages.create({
      model,
      max_tokens: 1024,
      system: [{ type: 'text', text: CLASSIFY_SYSTEM, cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: 'Mesaj:\n' + text }],
      output_config: { effort: 'low', format: { type: 'json_schema', schema: CLASSIFY_SCHEMA } }
    });
    if (resp.stop_reason === 'refusal') {
      // Sınıflandırıcı reddettiyse mesajı kriz gibi ele al.
      return { kriz: true, neden: 'sınıflandırıcı reddetti' };
    }
    const parsed = JSON.parse(firstText(resp));
    return { kriz: Boolean(parsed.kriz), neden: String(parsed.neden ?? '') };
  }

  /** SDK hatalarını kısa, güvenli bir metne çevirir (log için). */
  function describeError(err) {
    if (err instanceof Anthropic.AuthenticationError) return 'auth: API anahtarı geçersiz ya da eksik';
    if (err instanceof Anthropic.RateLimitError) return 'rate_limit: sağlayıcı sınırı';
    if (err instanceof Anthropic.BadRequestError) return 'bad_request: ' + err.message;
    if (err instanceof Anthropic.APIConnectionError) return 'connection: sağlayıcıya ulaşılamadı';
    if (err instanceof Anthropic.APIError) return `api ${err.status}: ${err.message}`;
    return 'unknown: ' + (err?.message || String(err));
  }

  return { name: 'anthropic', model, chat, classify, describeError };
}
