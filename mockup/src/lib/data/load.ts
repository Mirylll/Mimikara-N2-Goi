import { base } from '$app/paths';
import type { Unit } from '$lib/types';
import { DATA_VERSION } from './catalog.generated';

const unitPromises = new Map<string, Promise<Unit | null>>();

/**
 * Tải dữ liệu một bài từ file tĩnh `static/data/unitXX.json` (có version chống cache cũ).
 * Promise được cache theo bài để prefetch (hover/focus lộ trình, kết quả tìm kiếm)
 * và lúc chuyển bài dùng chung một request; lỗi/không có dữ liệu thì xoá cache để thử lại.
 */
export function loadUnit(fetchFn: typeof fetch, no: string): Promise<Unit | null> {
  const cached = unitPromises.get(no);
  if (cached) return cached;

  const promise = fetchFn(`${base}/data/unit${no}.json?v=${DATA_VERSION}`, {
    cache: 'force-cache',
  })
    .then(async (res) => {
      if (!res.ok) return null;
      const data = (await res.json()) as { unit?: Unit };
      return data.unit ?? null;
    })
    .then((unit) => {
      if (!unit) unitPromises.delete(no);
      return unit;
    })
    .catch((error: unknown) => {
      unitPromises.delete(no);
      throw error;
    });

  unitPromises.set(no, promise);
  return promise;
}
