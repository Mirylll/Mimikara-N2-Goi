import { base } from '$app/paths';
import type { SearchDoc, SearchDocTuple } from '$lib/types';
import { DATA_VERSION } from './catalog.generated';

let indexPromise: Promise<SearchDoc[]> | null = null;

function decodeDoc(row: SearchDocTuple): SearchDoc {
  return {
    id: `${row[0]}-${row[1]}`,
    unitNo: row[0],
    no: row[1],
    kanji: row[2],
    kana: row[3],
    meaning: row[4],
    headingMeaning: row[5],
    extra: row[6],
    exampleVi: row[7],
    exampleJa: row[8],
  };
}

/**
 * Tải `search-index.json` một lần rồi dùng chung promise. Dùng cho cả prefetch
 * (hover/focus nút tìm kiếm) lẫn lúc mở hộp thoại tìm kiếm.
 */
export function loadSearchIndex(): Promise<SearchDoc[]> {
  if (!indexPromise) {
    indexPromise = fetch(`${base}/data/search-index.json?v=${DATA_VERSION}`, {
      cache: 'force-cache',
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<{ docs?: unknown }>;
      })
      .then((data) => {
        if (!Array.isArray(data.docs)) throw new Error('Dữ liệu tìm kiếm không hợp lệ');
        return (data.docs as SearchDocTuple[]).map(decodeDoc);
      })
      .catch((error) => {
        indexPromise = null;
        throw error;
      });
  }
  return indexPromise;
}
