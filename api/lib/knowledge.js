// Bilgi tabanı: sistem talimatını, sabit kriz mesajını ve hak kartlarını diskten okur.
// Sistem talimatı sabit tutulur ki prompt önbelleği (cache) çalışsın: içine tarih, kimlik vb. koymayın.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '..', '..');

/** Markdown dosyasında ilk `---` satırından sonrasını döndürür (üstü geliştirici notudur). */
function afterRule(md) {
  const i = md.indexOf('\n---');
  return (i === -1 ? md : md.slice(i + 4)).trim();
}

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

export function loadModules() {
  return JSON.parse(read('content/modules.json'));
}

export function loadHotlines() {
  return JSON.parse(read('content/hotlines.json'));
}

export function loadCrisisMessage() {
  return afterRule(read('prompts/crisis.tr.md'));
}

/** Hak kartlarını modele verilecek sade metne çevirir. */
export function knowledgeText() {
  const mods = loadModules();
  const hot = loadHotlines();
  const lines = ['# Bilgi kartları (yalnızca bunlara dayan)'];
  for (const m of mods.moduller) {
    lines.push('', `## ${m.ad}: ${m.ozet}`);
    for (const k of m.kartlar) {
      const madde = k.chds?.length ? ` (ÇHDS madde ${k.chds.join(', ')})` : '';
      lines.push(`- ${k.baslik}${madde}: ${k.metin} Örnek: ${k.ornek}`);
    }
  }
  lines.push('', '# Destek hatları');
  for (const h of hot.hatlar) {
    lines.push(`- ${h.ad}${h.numara ? ' (' + h.numara + ')' : ''}: ${h.neZaman}`);
  }
  return lines.join('\n');
}

/** Tam sistem talimatı: prompts/system.tr.md + bilgi kartları. */
export function systemPrompt() {
  return afterRule(read('prompts/system.tr.md')) + '\n\n' + knowledgeText();
}
