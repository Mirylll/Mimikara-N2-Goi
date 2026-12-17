import type { PageLoad } from './$types';
import unit01 from '$lib/data/unit01.json';
import type { Unit } from '$lib/types';

export const load: PageLoad = () => {
  return { unit: (unit01 as { unit: Unit }).unit };
};
