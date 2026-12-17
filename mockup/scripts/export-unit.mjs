#!/usr/bin/env node
/**
 * Xuất dữ liệu từng bài từ data/Mimikara-N2-Goi.md sang JSON cho SvelteKit
 * và sinh registry `src/lib/data/units.generated.ts`.
 *
 * Cách dùng:
 *   node scripts/export-unit.mjs          # xuất tất cả các bài có dữ liệu
 *   node scripts/export-unit.mjs 02       # chỉ xuất Bài 02 (registry vẫn liệt kê đủ bài)
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '..');
const repoRoot = resolve(appRoot, '..');
const dataPath = resolve(repoRoot, 'data', 'Mimikara-N2-Goi.md');
const onlyArg = process.argv[2] ? String(process.argv[2]).padStart(2, '0') : null;

function stripTicks(s) {
  return String(s).replace(/`/g, '').trim();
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

const md = readFileSync(dataPath, 'utf8');
const { units, roadmap } = parseMarkdown(md);
const availableUnits = units.map((u) => u.no);
const outDir = resolve(appRoot, 'src', 'lib', 'data');
mkdirSync(outDir, { recursive: true });

const targets = onlyArg ? units.filter((u) => u.no === onlyArg) : units;
if (targets.length === 0) {
  console.error(`Không tìm thấy Bài ${onlyArg} trong ${dataPath}`);
  process.exit(1);
}

for (const unit of targets) {
  const outFile = resolve(outDir, `unit${unit.no}.json`);
  writeFileSync(outFile, JSON.stringify({ unit }, null, 2) + '\n', 'utf8');
  const examples = unit.words.reduce(
    (n, w) => n + w.senses.reduce((m, s) => m + s.examples.length, 0),
    0
  );
  console.log(`Đã xuất Bài ${unit.no}: ${unit.words.length} từ, ${examples} ví dụ → ${outFile}`);
}

const catalog = [
  '// Tệp sinh tự động bởi scripts/export-unit.mjs — không sửa tay.',
  "import type { RoadmapItem } from '$lib/types';",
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
writeFileSync(resolve(outDir, 'catalog.generated.ts'), catalog, 'utf8');

const allUnits = [
  '// Tệp sinh tự động bởi scripts/export-unit.mjs — không sửa tay.',
  "import type { Unit } from '$lib/types';",
  ...units.map((u) => `import unit${u.no} from './unit${u.no}.json';`),
  '',
  'type UnitJson = { unit: Unit };',
  '',
  'export const ALL_UNITS: Unit[] = [',
  ...units.map((u) => `  (unit${u.no} as UnitJson).unit,`),
  '];',
  '',
].join('\n');
writeFileSync(resolve(outDir, 'all-units.generated.ts'), allUnits, 'utf8');

console.log(`Catalog: ${resolve(outDir, 'catalog.generated.ts')} (${availableUnits.join(', ')})`);
console.log(`Search registry: ${resolve(outDir, 'all-units.generated.ts')}`);
console.log(`Roadmap: ${roadmap.length} bài`);
