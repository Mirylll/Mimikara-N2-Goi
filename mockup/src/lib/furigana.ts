export type FuriganaToken =
  | { type: 'text'; text: string; strong: boolean }
  | { type: 'ruby'; base: string; rt: string; strong: boolean };

type JaChar = { c: string; strong: boolean };

const KANJI_RE = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff々]/;
const MAX_CACHE = 2000;
const cache = new Map<string, FuriganaToken[] | null>();

function isKanji(ch: string): boolean {
  return KANJI_RE.test(ch);
}

function isWhitespace(ch: string): boolean {
  return /\s/.test(ch);
}

export function containsKanji(input: string): boolean {
  return [...String(input)].some(isKanji);
}

function parseChars(raw: string): JaChar[] {
  const chars: JaChar[] = [];
  let strong = false;
  for (let i = 0; i < raw.length; ) {
    if (raw[i] === '*' && raw[i + 1] === '*') {
      strong = !strong;
      i += 2;
      continue;
    }
    chars.push({ c: raw[i], strong });
    i += 1;
  }
  return chars;
}

function textToken(text: string, strong: boolean): FuriganaToken {
  return { type: 'text', text, strong };
}

function mergeText(tokens: FuriganaToken[]): FuriganaToken[] {
  const merged: FuriganaToken[] = [];
  for (const token of tokens) {
    const last = merged[merged.length - 1];
    if (token.type === 'text' && last?.type === 'text' && last.strong === token.strong) {
      last.text += token.text;
    } else {
      merged.push(token);
    }
  }
  return merged;
}

function align(chars: JaChar[], reading: string): FuriganaToken[] | null {
  const n = chars.length;
  const m = reading.length;
  const stride = m + 1;
  const memo = new Map<number, FuriganaToken[] | null>();

  function solve(i: number, ri: number): FuriganaToken[] | null {
    if (i >= n) return ri === m ? [] : null;
    const key = i * stride + ri;
    if (memo.has(key)) return memo.get(key) ?? null;

    const c = chars[i].c;
    let result: FuriganaToken[] | null = null;

    if (isWhitespace(c)) {
      const rest = solve(i + 1, ri);
      if (rest) result = [textToken(c, chars[i].strong), ...rest];
    } else if (isKanji(c)) {
      let j = i + 1;
      while (j < n && isKanji(chars[j].c)) j += 1;

      // Neo phía sau cụm kanji (phần kana/punctuation không đổi khi có phiên âm)
      // giúp xác định chính xác đoạn reading thuộc cụm kanji.
      let ae = j;
      while (ae < n && !isKanji(chars[ae].c) && !isWhitespace(chars[ae].c)) ae += 1;
      const anchor = chars
        .slice(j, ae)
        .map((item) => item.c)
        .join('');
      const base = chars
        .slice(i, j)
        .map((item) => item.c)
        .join('');
      const strong = chars.slice(i, j).some((item) => item.strong);

      if (!anchor) {
        let onlySpace = true;
        for (let k = j; k < n; k += 1) {
          if (!isWhitespace(chars[k].c)) {
            onlySpace = false;
            break;
          }
        }
        if (onlySpace && ri < m) {
          const tail = chars.slice(j).map((item) => textToken(item.c, item.strong));
          result = [{ type: 'ruby', base, rt: reading.slice(ri), strong }, ...tail];
        }
      } else {
        let pos = reading.indexOf(anchor, ri);
        while (pos >= 0) {
          if (pos > ri) {
            const rest = solve(j, pos);
            if (rest) {
              result = [{ type: 'ruby', base, rt: reading.slice(ri, pos), strong }, ...rest];
              break;
            }
          }
          pos = reading.indexOf(anchor, pos + 1);
        }
      }
    } else if (ri < m && reading[ri] === c) {
      const rest = solve(i + 1, ri + 1);
      if (rest) result = [textToken(c, chars[i].strong), ...rest];
    }

    memo.set(key, result);
    return result;
  }

  const tokens = solve(0, 0);
  if (!tokens || !tokens.some((token) => token.type === 'ruby')) return null;
  return mergeText(tokens);
}

/**
 * Căn phiên âm (kana) lên từng cụm kanji của câu tiếng Nhật.
 * Trả `null` khi không căn khớp hoàn toàn để component dùng cách hiển thị fallback.
 * Hỗ trợ cú pháp `**highlight**` và giữ nguyên khoảng trắng hiếm gặp trong câu.
 */
export function getFuriganaTokens(jaRaw: string, kanaRaw: string): FuriganaToken[] | null {
  const ja = String(jaRaw ?? '');
  const kana = String(kanaRaw ?? '');
  if (!ja || !kana) return null;

  const key = `${ja}\u0000${kana}`;
  if (cache.has(key)) return cache.get(key) ?? null;

  const chars = parseChars(ja);
  let tokens: FuriganaToken[] | null = null;
  if (chars.some((item) => isKanji(item.c))) {
    tokens = align(chars, kana.replace(/\s+/g, ''));
  }

  if (cache.size >= MAX_CACHE) cache.clear();
  cache.set(key, tokens);
  return tokens;
}

export function hasFurigana(ja: string, kana: string): boolean {
  return getFuriganaTokens(ja, kana) !== null;
}
