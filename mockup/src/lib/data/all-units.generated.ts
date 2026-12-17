// Tệp sinh tự động bởi scripts/export-unit.mjs — không sửa tay.
import type { Unit } from '$lib/types';
import unit01 from './unit01.json';
import unit02 from './unit02.json';
import unit03 from './unit03.json';
import unit04 from './unit04.json';

type UnitJson = { unit: Unit };

export const ALL_UNITS: Unit[] = [
  (unit01 as UnitJson).unit,
  (unit02 as UnitJson).unit,
  (unit03 as UnitJson).unit,
  (unit04 as UnitJson).unit,
];
