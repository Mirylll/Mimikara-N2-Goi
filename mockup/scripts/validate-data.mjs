#!/usr/bin/env node
/**
 * Kiểm tra dữ liệu sau khi export:
 *   node scripts/validate-data.mjs
 *
 * Kiểm tra:
 *   - frontmatter mỗi file khớp bảng lộ trình (số bài, mã bắt đầu/kết thúc)
 *   - đủ số từ theo lộ trình, số thứ tự liên tục, không trùng
 *   - mỗi từ có kana, nghĩa, ít nhất 1 nét nghĩa + 1 ví dụ đủ ja/kana/vi, ít nhất 1 mở rộng
 *   - không có placeholder / literal \n
 *   - search-index.json có đúng tổng số từ
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(here, '..');
const repoRoot = resolve(appRoot, '..');
const unitsDir = resolve(repoRoot, 'data', 'units');
const roadmapPath = resolve(repoRoot, 'data', 'roadmap.md');
const staticDataDir = resolve(appRoot, 'static', 'data');

const errors = [];
const warnings = [];
const fail = (msg) => errors.push(msg);
const warn = (msg) => warnings.push(msg);

function parseRoadmap() {
  const rows = [];
  for (const line of readFileSync(roadmapPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(
      /^\|\s*\*\*Bài\s+(\d+)\*\*\s*\|\s*(.+?)\s*\|\s*`(\d+)`\s*[—–-]\s*`(\d+)`\s*\|/
    );
    if (m) {
      rows.push({ no: m[1].padStart(2, '0'), start: Number(m[3]), end: Number(m[4]) });
    }
  }
  return rows;
}

function parseFrontmatter(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return {};
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const mm = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (mm) meta[mm[1]] = mm[2].replace(/^["']|["']$/g, '').trim();
  }
  return meta;
}

const roadmap = parseRoadmap();
if (roadmap.length !== 13) fail(`roadmap.md: cần 13 dòng bài, đang có ${roadmap.length}`);
const roadmapByNo = new Map(roadmap.map((r) => [r.no, r]));

const files = readdirSync(unitsDir)
  .filter((f) => /^bai-\d+\.md$/i.test(f))
  .sort();
if (files.length === 0) fail('data/units/: không có file bài nào');

const seenKana = new Map();
const seenNo = new Set();
let totalWords = 0;
let totalExamples = 0;

for (const file of files) {
  const filePath = resolve(unitsDir, file);
  const raw = readFileSync(filePath, 'utf8');
  const meta = parseFrontmatter(raw);
  const no = String(meta.unit ?? '').padStart(2, '0');
  const row = roadmapByNo.get(no);

  if (!meta.unit) fail(`${file}: thiếu frontmatter unit`);
  if (!row) {
    fail(`${file}: Bài ${no || '?'} không có trong roadmap.md`);
    continue;
  }
  if (seenNo.has(no)) fail(`${file}: trùng Bài ${no}`);
  seenNo.add(no);
  if (String(meta.start) !== String(row.start) || String(meta.end) !== String(row.end)) {
    fail(`${file}: frontmatter ${meta.start}–${meta.end} khác roadmap ${row.start}–${row.end}`);
  }
  if (/\\n/.test(raw)) fail(`${file}: có literal \\n`);
  if (/\b(TODO|FIXME|placeholder|undefined)\b/i.test(raw)) fail(`${file}: có placeholder/TODO`);

  const headingCount = (raw.match(/^###\s+\d+\./gm) ?? []).length;
  const jsonPath = resolve(staticDataDir, `unit${no}.json`);
  if (!existsSync(jsonPath)) {
    fail(`${file}: chưa có ${jsonPath} — chạy npm run export:data`);
    continue;
  }
  const { unit } = JSON.parse(readFileSync(jsonPath, 'utf8'));
  if (!unit) {
    fail(`${jsonPath}: thiếu object unit`);
    continue;
  }
  if (unit.no !== no) fail(`${jsonPath}: unit.no=${unit.no}, mong đợi ${no}`);
  if (headingCount !== unit.words.length) {
    fail(`${file}: có ${headingCount} heading từ nhưng export được ${unit.words.length} từ`);
  }

  const expected = row.end - row.start + 1;
  if (unit.words.length !== expected) {
    fail(`${file}: có ${unit.words.length} từ, roadmap yêu cầu ${expected} (${row.start}–${row.end})`);
  }

  const numbers = unit.words.map((w) => Number(w.no));
  const unique = new Set(numbers);
  if (unique.size !== numbers.length) fail(`${file}: có số thứ tự từ trùng`);
  for (let i = 0; i < numbers.length; i++) {
    if (numbers[i] !== row.start + i) {
      fail(`${file}: số thứ tự không liên tục tại vị trí ${i + 1} (thấy ${numbers[i]}, mong đợi ${row.start + i})`);
      break;
    }
  }

  let examples = 0;
  for (const w of unit.words) {
    const label = `Bài ${no} từ ${w.no}`;
    if (!w.kana) fail(`${label}: thiếu Hiragana`);
    if (!w.kanji) fail(`${label}: thiếu Kanji (dùng — nếu không có)`);
    if (!w.meaning) fail(`${label}: thiếu Nghĩa`);
    if (!w.headingMeaning) fail(`${label}: thiếu nghĩa trong heading`);
    if (!Array.isArray(w.senses) || w.senses.length === 0) fail(`${label}: không có nét nghĩa`);
    if (!Array.isArray(w.expand) || w.expand.length === 0) fail(`${label}: không có mở rộng`);
    for (const [si, s] of (w.senses ?? []).entries()) {
      if (!s.label && !s.note) fail(`${label}: nét nghĩa ${si + 1} thiếu mô tả`);
      if (!Array.isArray(s.examples) || s.examples.length === 0) {
        fail(`${label}: nét nghĩa ${si + 1} không có ví dụ`);
      }
      for (const [ei, e] of (s.examples ?? []).entries()) {
        examples++;
        if (!e.ja) fail(`${label}: ví dụ ${si + 1}.${ei + 1} thiếu câu Nhật`);
        if (!e.kana) fail(`${label}: ví dụ ${si + 1}.${ei + 1} thiếu phiên âm`);
        if (!e.vi) fail(`${label}: ví dụ ${si + 1}.${ei + 1} thiếu bản dịch`);
        if (/\b(TODO|FIXME|placeholder|undefined)\b/i.test(`${e.ja} ${e.kana} ${e.vi}`)) {
          fail(`${label}: ví dụ ${si + 1}.${ei + 1} có placeholder`);
        }
      }
    }
    for (const [xi, x] of (w.expand ?? []).entries()) {
      if (!x.label || !x.content) fail(`${label}: mở rộng ${xi + 1} thiếu nhãn/nội dung`);
    }
    const key = `${w.kana}|${w.kanji}`;
    if (seenKana.has(key)) warn(`${label}: trùng từ với ${seenKana.get(key)} (${key})`);
    else seenKana.set(key, label);
  }

  totalWords += unit.words.length;
  totalExamples += examples;
  console.log(
    `✓ Bài ${no}: ${unit.words.length} từ, ${examples} ví dụ — ${file}`
  );
}

const searchPath = resolve(staticDataDir, 'search-index.json');
if (!existsSync(searchPath)) {
  fail('thiếu static/data/search-index.json — chạy npm run export:data');
} else {
  const { docs } = JSON.parse(readFileSync(searchPath, 'utf8'));
  if (!Array.isArray(docs)) fail('search-index.json: thiếu mảng docs');
  else if (docs.length !== totalWords) {
    fail(`search-index.json có ${docs.length} từ, dữ liệu bài có ${totalWords} từ`);
  }
}

console.log(`\nTổng: ${seenNo.size}/13 bài, ${totalWords}/1160 từ, ${totalExamples} ví dụ.`);
if (warnings.length) {
  console.log(`\nCảnh báo (${warnings.length}):`);
  for (const w of warnings.slice(0, 30)) console.log(`  ! ${w}`);
  if (warnings.length > 30) console.log(`  ... và ${warnings.length - 30} cảnh báo khác`);
}
if (errors.length) {
  console.error(`\nLỖI (${errors.length}):`);
  for (const e of errors.slice(0, 80)) console.error(`  ✗ ${e}`);
  if (errors.length > 80) console.error(`  ... và ${errors.length - 80} lỗi khác`);
  process.exit(1);
}
console.log('\nDữ liệu hợp lệ.');
