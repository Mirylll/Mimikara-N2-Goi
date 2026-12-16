#!/usr/bin/env node
/**
 * Sinh nội dung index.html (sidebar + danh sách thẻ từ vựng) từ file markdown dữ liệu.
 *
 * Cách dùng:
 *   node scripts/build.mjs                         # đọc data/Mimikara-N2-Goi.md
 *   node scripts/build.mjs "duong/dan/file.md"     # đọc file md khác
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dataPath = process.argv[2] ? resolve(process.argv[2]) : resolve(root, 'data', 'Mimikara-N2-Goi.md');
const htmlPath = resolve(root, 'index.html');

const CIRCLED = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩'];

/* ---------- helpers ---------- */
function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Escape HTML rồi đổi **chữ** thành <strong>chữ</strong> */
function inline(s) {
  return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}

function stripTicks(s) {
  return String(s).replace(/`/g, '').trim();
}

/* ---------- parser ---------- */
function parseMarkdown(md) {
  const lines = md.split(/\r?\n/);
  const units = [];
  const roadmap = [];

  let unit = null;
  let word = null;
  let section = null; // 'senses' | 'expand' | null
  let sense = null;
  let example = null;

  const flushExample = () => {
    if (example && sense) {
      sense.examples.push(example);
      example = null;
    }
  };
  const flushWord = () => {
    flushExample();
    if (word && unit) unit.words.push(word);
    word = null;
    sense = null;
    section = null;
  };

  for (const raw of lines) {
    const line = raw.replace(/\s+$/, '');
    if (!line.trim()) continue;

    /* ## Unit heading */
    if (/^##\s+/.test(line) && !/^###/.test(line)) {
      flushWord();
      const um = line.match(/^##\s+Danh Sách Từ Vựng Chi Tiết\s*[—–-]\s*Bài\s+(\d+)\b[^:]*:\s*(.+)$/);
      if (um) {
        const no = um[1].padStart(2, '0');
        const rest = um[2].trim();
        const meta = rest.match(/\(`([^`]+)`:\s*`(\d+)`\s*[–—-]\s*`(\d+)`\)\s*$/);
        unit = {
          no,
          nameVi: stripTicks(rest.replace(/\s*\([^)]*\)\s*$/, '') || rest),
          nameJa: meta ? meta[1] : '',
          start: meta ? meta[2] : '',
          end: meta ? meta[3] : '',
          words: [],
        };
        units.push(unit);
      } else {
        unit = null;
      }
      continue;
    }

    /* Roadmap table rows: | **Bài 01** | 名詞 A (Danh từ A) | `1` – `100` | ... | */
    const rm = line.match(/^\|\s*\*\*Bài\s+(\d+)\*\*\s*\|\s*(.+?)\s*\|\s*`(\d+)`\s*[–—-]\s*`(\d+)`\s*\|\s*(.+?)\s*\|$/);
    if (rm) {
      const rawName = stripTicks(rm[2]);
      const nm = rawName.match(/^(.+?)\s*\((.+)\)$/);
      roadmap.push({
        no: rm[1].padStart(2, '0'),
        name: nm ? `${nm[2]} (${nm[1]})` : rawName,
        nameVi: nm ? nm[2] : rawName,
        nameJa: nm ? nm[1] : '',
        start: rm[3],
        end: rm[4],
        scope: stripTicks(rm[5]),
      });
      continue;
    }

    /* ### Word heading */
    const wm = line.match(/^###\s+(\d+)\.\s+`([^`]+)`\s*\|\s*`([^`]*)`\s*[—–-]\s*(.+)$/);
    if (wm) {
      flushWord();
      if (!unit) continue;
      word = {
        no: wm[1],
        kana: wm[2].trim(),
        kanji: wm[3].trim(),
        headingMeaning: wm[4].trim(),
        meaning: '',
        senses: [],
        expand: [],
      };
      section = null;
      sense = null;
      continue;
    }

    if (!word) continue;

    /* Indent 0 fields: * **Nhãn:** giá trị */
    const field = line.match(/^\*\s+\*\*(.+?):\*\*\s*(.*)$/);
    if (field) {
      const label = field[1].trim();
      const value = field[2].trim();
      if (label === 'Hiragana') word.kana = value;
      else if (label === 'Kanji') word.kanji = value;
      else if (label === 'Nghĩa') word.meaning = value;
      else if (label === 'Số thứ tự') word.no = value || word.no;
      else if (label.startsWith('Ví dụ')) {
        section = 'senses';
        sense = null;
        example = null;
      } else if (label.startsWith('Mở rộng')) {
        flushExample();
        section = 'expand';
      }
      continue;
    }

    if (section === 'senses') {
      /* Sense: 2 spaces + * **① ...:** */
      const sm = line.match(/^\s{2,3}\*\s+\*\*(.+?)\*\*\s*(.*)$/);
      if (sm) {
        flushExample();
        sense = { label: sm[1].replace(/:\s*$/, '').trim(), note: sm[2].trim(), examples: [] };
        word.senses.push(sense);
        continue;
      }
      /* Example sentence: 4 spaces + * 「...」 */
      const jm = line.match(/^\s{4,}\*\s+(.+)$/);
      if (jm) {
        flushExample();
        if (!sense) {
          sense = { label: '', note: '', examples: [] };
          word.senses.push(sense);
        }
        let ja = jm[1].trim();
        ja = ja.replace(/^「/, '').replace(/」$/, '');
        example = { ja, kana: '', vi: '' };
        continue;
      }
      /* Reading: *( ... )* */
      const km = line.match(/^\s+\*\((.+)\)\*\s*$/);
      if (km && example) {
        example.kana = km[1].trim();
        continue;
      }
      /* Vietnamese: → ... */
      const vm = line.match(/^\s*→\s*(.+)$/);
      if (vm && example) {
        example.vi = vm[1].trim();
        continue;
      }
      continue;
    }

    if (section === 'expand') {
      const em = line.match(/^\s{2,3}\*\s+\*\*(.+?):\*\*\s*(.*)$/);
      if (em) {
        const label = em[1].trim();
        const content = em[2].trim();
        const lm = label.match(/^(\S+)\s*\((.+?)\)$/);
        word.expand.push({
          type: lm ? lm[1] : label.split(/\s+/)[0],
          label: lm ? lm[2] : label,
          content,
        });
      }
    }
  }
  flushWord();

  // Bỏ unit rỗng
  return { units: units.filter(u => u.words.length > 0), roadmap };
}

/* ---------- render ---------- */
function renderSources(item) {
  if (!item.content) return '';
  // Tách các mục cách nhau bởi dấu phẩy (không tách dấu phẩy trong ngoặc)
  const parts = [];
  let depth = 0;
  let cur = '';
  for (const ch of item.content) {
    if (ch === '(' || ch === '（') depth++;
    if (ch === ')' || ch === '）') depth = Math.max(0, depth - 1);
    if (ch === ',' && depth === 0) {
      parts.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) parts.push(cur.trim());
  const strings = parts.length > 1 ? parts.map(esc) : [inline(item.content)];
  return strings.join('<span class="expand-sep">,</span> ');
}

function renderCard(word, unit) {
  const kanjiShown = word.kanji && word.kanji !== '-' && word.kanji !== '—' ? word.kanji : '';
  const titleJa = kanjiShown ? kanjiShown : word.kana;
  const kanaLine = kanjiShown && word.kana && word.kana !== kanjiShown
    ? `\n            <span class="word-kana">${esc(word.kana)}</span>`
    : '';
  const meaning = word.meaning || word.headingMeaning || '';
  const badge = unit && unit.nameJa ? `\n          <div class="card-tags"><span class="tag-badge">${esc(unit.nameJa)}</span></div>` : '';

  const sensesHtml = word.senses.map((s) => {
    const exHtml = s.examples.map((ex, i) => {
      const num = CIRCLED[i] || `${i + 1}.`;
      const kana = ex.kana ? `\n              <div class="ex-kana">(${esc(ex.kana)})</div>` : '';
      const vi = ex.vi ? `\n              <div class="ex-vi">→ ${esc(ex.vi)}</div>` : '';
      return `            <li>
              <div class="ex-ja">${num} ${inline(ex.ja)}</div>${kana}${vi}
            </li>`;
    }).join('\n');
    const title = s.label ? `\n            <div class="sense-title">${esc(s.label)}</div>` : '';
    const list = exHtml ? `\n            <ul class="examples-list">\n${exHtml}\n            </ul>` : '';
    return `          <div class="sense-block">${title}${list}\n          </div>`;
  }).join('\n');

  const expandHtml = word.expand.length
    ? `\n          <div class="expand-box">
            <div class="expand-title">Mở rộng</div>
            <div class="expand-list">
${word.expand.map((it) => `              <div class="expand-item">
                <span class="expand-key" data-type="${esc(it.type)}">${esc(it.type)}</span>
                <span class="expand-label">${esc(it.label)}</span>
                <span class="expand-content">${renderSources(it)}</span>
              </div>`).join('\n')}
            </div>
          </div>`
    : '';

  return `        <article class="vocab-card" id="word-${esc(word.no)}">
          <div class="card-top">
            <div class="word-head">
              <span class="word-no">${esc(word.no)}</span>
              <span class="word-kanji">${esc(titleJa)}</span>${kanaLine}
            </div>${badge}
          </div>
          <div class="card-body">
            <div class="meaning-row">
              <div class="meaning-vi">${esc(meaning)}</div>
            </div>
${sensesHtml}${expandHtml}
          </div>
        </article>`;
}

function renderMain(units) {
  return units.map((u) => {
    const cards = u.words.map((w) => renderCard(w, u)).join('\n');
    const kicker = u.nameJa ? `Bài học · ${esc(u.nameJa)}` : 'Bài học';
    const meta = [];
    if (u.start && u.end) meta.push(`<span>Từ ${esc(u.start)} – ${esc(u.end)}</span>`);
    meta.push(`<span>${u.words.length} từ vựng</span>`);
    return `      <div class="unit-group" data-unit="${esc(u.no)}">
        <div class="unit-hero">
          <div class="unit-no">${esc(u.no)}</div>
          <div class="unit-info">
            <div class="unit-kicker">${kicker}</div>
            <h2 class="unit-title">${esc(u.nameVi)}</h2>
            <div class="unit-meta">${meta.join('')}</div>
          </div>
        </div>
        <section class="lesson-block" id="unit-${esc(u.no)}">
${cards}
        </section>
      </div>`;
  }).join('\n');
}

function renderNav(units, roadmap) {
  const byNo = new Map(units.map((u) => [u.no, u]));
  const list = roadmap.length
    ? roadmap
    : units.map((u) => ({ no: u.no, nameVi: u.nameVi, nameJa: u.nameJa, start: u.start, end: u.end, scope: '' }));

  // Bổ sung unit có trong dữ liệu nhưng chưa có trong roadmap
  for (const u of units) {
    if (!list.some((r) => r.no === u.no)) {
      list.push({ no: u.no, nameVi: u.nameVi, nameJa: u.nameJa, start: u.start, end: u.end, scope: '' });
    }
  }
  list.sort((a, b) => a.no.localeCompare(b.no));

  const items = list.map((r) => {
    const u = byNo.get(r.no);
    const nameVi = u ? u.nameVi : r.nameVi || r.name || '';
    const nameJa = u ? u.nameJa : r.nameJa || '';
    const jaLine = nameJa ? `<em>${esc(nameJa)}</em>` : '';
    if (u) {
      return `      <a class="nav-link" href="#unit-${esc(u.no)}" onclick="closeSidebar()"><span class="nav-no">${esc(u.no)}</span><span class="nav-text">${esc(nameVi)}${jaLine}</span></a>`;
    }
    return `      <span class="nav-link nav-link-planned" title="${esc(r.scope || 'Chưa có dữ liệu')}"><span class="nav-no">${esc(r.no)}</span><span class="nav-text">${esc(nameVi)}${jaLine}</span><span class="nav-soon">sắp có</span></span>`;
  });

  return `      <div class="sidebar-section-title">Lộ trình ${list.length} bài học</div>\n${items.join('\n')}`;
}

/* ---------- inject ---------- */
function inject(html, name, content) {
  const re = new RegExp(`(<!-- @generated:${name}:start -->)[\\s\\S]*?(<!-- @generated:${name}:end -->)`);
  if (!re.test(html)) throw new Error(`Không tìm thấy marker @generated:${name} trong index.html`);
  return html.replace(re, (_, start, end) => `${start}\n${content}\n      ${end}`);
}

/* ---------- main ---------- */
const md = readFileSync(dataPath, 'utf8');
const { units, roadmap } = parseMarkdown(md);
const totalWords = units.reduce((n, u) => n + u.words.length, 0);
if (!units.length) {
  console.error('Không tìm thấy bài/từ vựng nào trong file dữ liệu.');
  process.exit(1);
}

let html = readFileSync(htmlPath, 'utf8');
html = inject(html, 'nav', renderNav(units, roadmap));
html = inject(html, 'main', renderMain(units));
const stats = `${units.length} bài · ${totalWords} từ vựng`;
html = html.replace(/(<!-- @generated:stats:start -->)[\s\S]*?(<!-- @generated:stats:end -->)/, `$1${esc(stats)}$2`);
html = html.replace(/(<!-- @generated:total:start -->)[\s\S]*?(<!-- @generated:total:end -->)/, `$1${totalWords}$2`);

writeFileSync(htmlPath, html, 'utf8');
console.log(`Đã sinh index.html: ${units.length} bài, ${totalWords} từ vựng.`);
for (const u of units) console.log(`  - Bài ${u.no} (${u.nameVi}${u.nameJa ? ` / ${u.nameJa}` : ''}): ${u.words.length} từ`);
