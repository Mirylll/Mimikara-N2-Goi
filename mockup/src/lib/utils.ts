export type InlineSegment = { text: string; strong: boolean };

/** Bỏ dấu tiếng Việt + đ→d để tìm kiếm không dấu. */
export function normalizeText(input: string): string {
  return String(input)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export function stripMarkdown(input: string): string {
  return String(input).replace(/\*\*(.+?)\*\*/g, '$1').replace(/`/g, '').trim();
}

/** Tách **highlight** thành các đoạn để render bằng thẻ <strong>. */
export function parseInline(input: string): InlineSegment[] {
  const parts = String(input).split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  return parts.map((part) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return { text: part.slice(2, -2), strong: true };
    }
    return { text: part, strong: false };
  });
}

/** Tách các mục trong Mở rộng bởi dấu phẩy ngoài ngoặc (giống site gốc). */
export function splitTopLevelCommas(input: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (const ch of input) {
    if (ch === '(' || ch === '（') depth++;
    if (ch === ')' || ch === '）') depth = Math.max(0, depth - 1);
    if (ch === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

export function sortWordNo(a: { no: string }, b: { no: string }): number {
  return Number(a.no) - Number(b.no);
}
