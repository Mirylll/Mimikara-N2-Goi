import { error } from '@sveltejs/kit';
import type { EntryGenerator, PageLoad } from './$types';
import { AVAILABLE_UNITS } from '$lib/data/catalog.generated';
import type { Unit } from '$lib/types';

const unitLoaders = import.meta.glob<{ default: { unit: Unit } }>('/src/lib/data/unit*.json');

export const entries: EntryGenerator = () => {
  return AVAILABLE_UNITS.filter((no) => no !== '01').map((unit) => ({ unit }));
};

export const load: PageLoad = async ({ params }) => {
  const loader = unitLoaders[`/src/lib/data/unit${params.unit}.json`];
  if (!loader) {
    error(404, 'Không tìm thấy bài học');
  }
  const mod = await loader();
  return { unit: mod.default.unit };
};
