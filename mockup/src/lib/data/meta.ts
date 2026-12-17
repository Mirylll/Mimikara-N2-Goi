export type UnitMeta = { vi: string; ja: string };

export const UNIT_META: Record<string, UnitMeta> = {
  '01': { vi: 'Danh từ A', ja: '名詞 A' },
  '02': { vi: 'Động từ A', ja: '動詞 A' },
  '03': { vi: 'Tính từ A', ja: '形容詞 A' },
  '04': { vi: 'Danh từ B + Tổng hợp 1', ja: '名詞 B + まとめ 1' },
  '05': { vi: 'Katakana A', ja: 'カタカナ A' },
  '06': { vi: 'Phó từ A + Liên từ', ja: '副詞 A + 接続詞' },
  '07': { vi: 'Danh từ C + Tổng hợp 2', ja: '名詞 C + まとめ 2' },
  '08': { vi: 'Động từ B', ja: '動詞 B' },
  '09': { vi: 'Katakana B', ja: 'カタカナ B' },
  '10': { vi: 'Tính từ B', ja: '形容詞 B' },
  '11': { vi: 'Danh từ D', ja: '名詞 D' },
  '12': { vi: 'Động từ C', ja: '動詞 C' },
  '13': { vi: 'Phó từ B + Liên thể từ', ja: '副詞 B + 連体詞' },
};

export const TOTAL_WORDS = 1160;
export const TOTAL_UNITS = 13;
