#!/usr/bin/env node
/**
 * Xuất dữ liệu từ các file `data/units/bai-XX.md` sang file tĩnh cho SvelteKit:
 *   - mockup/static/data/unitXX.json     (web fetch khi mở bài)
 *   - mockup/static/data/search-index.json (web fetch lazy khi mở tìm kiếm)
 *   - mockup/src/lib/data/catalog.generated.ts (metadata nhỏ: lộ trình, bài đã có, version)
 *
 * Cách dùng:
 *   node scripts/export-unit.mjs          # xuất tất cả các bài có dữ liệu
 *   node scripts/export-unit.mjs 05       # chỉ ghi lại unit05.json (catalog/search vẫn tính đủ bài)
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '..');
const repoRoot = resolve(appRoot, '..');
const unitsDir = resolve(repoRoot, 'data', 'units');
const roadmapPath = resolve(repoRoot, 'data', 'roadmap.md');
const staticDataDir = resolve(appRoot, 'static', 'data');
const libDataDir = resolve(appRoot, 'src', 'lib', 'data');
const onlyArg = process.argv[2] ? String(process.argv[2]).padStart(2, '0') : null;

function stripTicks(s) {
  return String(s).replace(/`/g, '').trim();
}

function stripQuotes(s) {
  const v = String(s).trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    return v.slice(1, -1);
  }
  return v;
}

function parseFrontmatter(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { meta: {}, body: raw };
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const mm = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (mm) meta[mm[1]] = stripQuotes(mm[2]);
  }
  return { meta, body: raw.slice(m[0].length) };
}

function parseMarkdown(md) {
  const lines = md.split(/\r?\n/);
  const units = [];
  const roadmap = [];

  let unit = null;
  let word = null;
  let section = null;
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

    if (/^##\s+/.test(line) && !/^###/.test(line)) {
      flushWord();
      const um = line.match(/^##\s+Danh Sách Từ Vựng Chi Tiết\s*[—–-]\s*Bài\s+(\d+)\b[^:]*:\s*(.+)$/);
      if (um) {
        const no = um[1].padStart(2, '0');
        const rest = um[2].trim();
        const meta = rest.match(/\(`([^`]+)`:\s*`(\d+)`\s*[—–-]\s*`(\d+)`\)\s*$/);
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

    const rm = line.match(/^\|\s*\*\*Bài\s+(\d+)\*\*\s*\|\s*(.+?)\s*\|\s*`(\d+)`\s*[—–-]\s*`(\d+)`\s*\|\s*(.+?)\s*\|$/);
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
      const sm = line.match(/^\s{2,3}\*\s+\*\*(.+?)\*\*\s*(.*)$/);
      if (sm) {
        flushExample();
        sense = { label: sm[1].replace(/:\s*$/, '').trim(), note: sm[2].trim(), examples: [] };
        word.senses.push(sense);
        continue;
      }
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
      const km = line.match(/^\s+\*\((.+)\)\*\s*$/);
      if (km && example) {
        example.kana = km[1].trim();
        continue;
      }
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

  return { units: units.filter((u) => u.words.length > 0), roadmap };
}

/**
 * Mỗi doc là một mảng gọn [unitNo, no, kanji, kana, meaning, headingMeaning, searchVi, searchJa]
 * để giảm dung lượng JSON. Không lặp lại kanji/kana/meaning trong searchVi/searchJa
 * (đã có field riêng), bỏ phiên âm ví dụ và ký hiệu ** để index nhẹ hơn.
 * Nội dung expand chỉ nằm ở searchJa (vẫn khớp cả truy vấn tiếng Việt vì MiniSearch
 * tìm trên mọi field).
 */
function buildSearchDocs(units) {
  const clean = (value) =>
    String(value || '')
      .replace(/\*\*/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  const join = (parts) =>
    parts
      .map(clean)
      .filter(Boolean)
      .join(' ');

  const docs = [];
  for (const unit of units) {
    for (const w of unit.words) {
      docs.push([
        unit.no,
        w.no,
        w.kanji || '',
        w.kana || '',
        w.meaning || w.headingMeaning || '',
        w.headingMeaning || '',
        join([
          ...w.senses.flatMap((s) => [s.label, s.note, ...s.examples.map((e) => e.vi)]),
          ...w.expand.map((e) => e.label),
        ]),
        join([
          ...w.senses.flatMap((s) => s.examples.map((e) => e.ja)),
          ...w.expand.map((e) => e.content),
        ]),
      ]);
    }
  }
  return docs;
}

// 1. Đọc tất cả file bài trong data/units
const unitFiles = readdirSync(unitsDir)
  .filter((f) => /^bai-\d+\.md$/i.test(f))
  .sort();

if (unitFiles.length === 0) {
  console.error(`Không tìm thấy file bài nào trong ${unitsDir}`);
  process.exit(1);
}

const units = [];
const seen = new Set();
for (const file of unitFiles) {
  const filePath = resolve(unitsDir, file);
  const { meta, body } = parseFrontmatter(readFileSync(filePath, 'utf8'));
  const parsed = parseMarkdown(body);
  if (parsed.units.length !== 1) {
    console.error(`${file}: cần đúng 1 tiêu đề "## Danh Sách Từ Vựng Chi Tiết — Bài XX...", tìm thấy ${parsed.units.length}`);
    process.exit(1);
  }
  const unit = parsed.units[0];
  if (meta.unit) {
    const frontNo = String(meta.unit).padStart(2, '0');
    if (frontNo !== unit.no) {
      console.error(`${file}: frontmatter unit="${meta.unit}" không khớp tiêu đề Bài ${unit.no}`);
      process.exit(1);
    }
  }
  if (meta.nameVi) unit.nameVi = meta.nameVi;
  if (meta.nameJa) unit.nameJa = meta.nameJa;
  if (meta.start) unit.start = String(meta.start);
  if (meta.end) unit.end = String(meta.end);
  if (unit.words.length === 0) {
    console.error(`${file}: không parse được từ vựng nào`);
    process.exit(1);
  }
  if (seen.has(unit.no)) {
    console.error(`Trùng Bài ${unit.no} (${file})`);
    process.exit(1);
  }
  seen.add(unit.no);
  units.push(unit);
  console.log(`Đọc ${file}: Bài ${unit.no} — ${unit.nameVi} (${unit.words.length} từ)`);
}

// 2. Roadmap 13 bài + gộp metadata mới nhất từ frontmatter các bài đã soạn
const roadmapParsed = parseMarkdown(readFileSync(roadmapPath, 'utf8')).roadmap;
if (roadmapParsed.length === 0) {
  console.error(`Không parse được bảng lộ trình trong ${roadmapPath}`);
  process.exit(1);
}
const unitByNo = new Map(units.map((u) => [u.no, u]));
const roadmap = roadmapParsed.map((item) => {
  const unit = unitByNo.get(item.no);
  if (!unit) return item;
  return {
    ...item,
    name: unit.nameJa ? `${unit.nameVi} (${unit.nameJa})` : unit.nameVi,
    nameVi: unit.nameVi,
    nameJa: unit.nameJa,
    start: unit.start || item.start,
    end: unit.end || item.end,
    words: unit.words.length,
  };
});

// 3. Dữ liệu xuất
const availableUnits = units.map((u) => u.no);
const targets = onlyArg ? units.filter((u) => u.no === onlyArg) : units;
if (targets.length === 0) {
  console.error(`Không tìm thấy Bài ${onlyArg} trong data/units/`);
  process.exit(1);
}

const searchDocs = buildSearchDocs(units);
const unitsJsonMap = new Map(units.map((u) => [u.no, JSON.stringify({ unit: u }) + '\n']));
const searchJson = JSON.stringify({ docs: searchDocs }) + '\n';
const version = createHash('sha256')
  .update([...unitsJsonMap.values()].join(''), 'utf8')
  .update(searchJson, 'utf8')
  .digest('hex')
  .slice(0, 10);

mkdirSync(staticDataDir, { recursive: true });
mkdirSync(libDataDir, { recursive: true });

for (const unit of targets) {
  const outFile = resolve(staticDataDir, `unit${unit.no}.json`);
  writeFileSync(outFile, unitsJsonMap.get(unit.no), 'utf8');
  const examples = unit.words.reduce(
    (n, w) => n + w.senses.reduce((m, s) => m + s.examples.length, 0),
    0
  );
  console.log(`Đã xuất Bài ${unit.no}: ${unit.words.length} từ, ${examples} ví dụ → ${outFile}`);
}

const searchFile = resolve(staticDataDir, 'search-index.json');
writeFileSync(searchFile, searchJson, 'utf8');
console.log(`Chỉ mục tìm kiếm: ${searchDocs.length} từ → ${searchFile}`);

// 4. Catalog nhỏ cho UI + build-time route entries
const catalog = [
  '// Tệp sinh tự động bởi scripts/export-unit.mjs — không sửa tay.',
  "import type { RoadmapItem } from '$lib/types';",
  '',
  `export const DATA_VERSION = '${version}';`,
  '',
  `export const ROADMAP: RoadmapItem[] = ${JSON.stringify(roadmap, null, 2)};`,
  '',
  `export const AVAILABLE_UNITS: readonly string[] = [${availableUnits
    .map((no) => `'${no}'`)
    .join(', ')}];`,
  '',
  `export const AVAILABLE_WORDS: number = ${units.reduce((sum, u) => sum + u.words.length, 0)};`,
  '',
].join('\n');
const catalogFile = resolve(libDataDir, 'catalog.generated.ts');
writeFileSync(catalogFile, catalog, 'utf8');
console.log(`Catalog: ${catalogFile} (${availableUnits.join(', ')} · v${version})`);
console.log(`Roadmap: ${roadmap.length} bài`);
