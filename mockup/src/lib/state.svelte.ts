export type Theme = 'light' | 'dark';

export type Target = {
  unitNo: string;
  wordNo: string;
  seq: number;
};

/** Trạng thái UI dùng chung giữa layout và các trang bài học. */
export const ui = $state({
  theme: 'light' as Theme,
  scale: 1,
  searchOpen: false,
  drawerOpen: false,
  pendingTarget: null as Target | null,
  targetSeq: 0,
});

export function initReadingPrefs() {
  if (typeof document === 'undefined') return;
  ui.theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  try {
    const savedScale = Number(localStorage.getItem('mk-scale'));
    if (Number.isFinite(savedScale) && savedScale >= 0.9 && savedScale <= 1.25) {
      ui.scale = Math.round(savedScale * 100) / 100;
    }
  } catch {
    /* bỏ qua khi trình duyệt chặn localStorage */
  }
  document.documentElement.style.setProperty('--reading-scale', String(ui.scale));
}

export function toggleTheme() {
  const next: Theme = ui.theme === 'dark' ? 'light' : 'dark';
  ui.theme = next;
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem('mk-theme', next);
  } catch {
    /* bỏ qua */
  }
}

export function stepScale(delta: number) {
  const next = Math.round(Math.min(1.25, Math.max(0.9, ui.scale + delta)) * 100) / 100;
  ui.scale = next;
  document.documentElement.style.setProperty('--reading-scale', String(next));
  try {
    localStorage.setItem('mk-scale', String(next));
  } catch {
    /* bỏ qua */
  }
}

export function openSearch() {
  ui.drawerOpen = false;
  ui.searchOpen = true;
}

export function queueTarget(unitNo: string, wordNo: string) {
  ui.targetSeq += 1;
  ui.pendingTarget = { unitNo, wordNo, seq: ui.targetSeq };
}

/** Số từ đã thuộc của từng bài theo flashcard (đọc từ localStorage `mk-flash-XX`). */
export const flashKnown = $state<Record<string, number>>({});

export function readFlashKnownCount(unitNo: string): number {
  try {
    const raw = localStorage.getItem(`mk-flash-${unitNo}`);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    if (!Array.isArray(parsed)) return 0;
    return new Set(parsed.filter((item): item is string => typeof item === 'string')).size;
  } catch {
    return 0;
  }
}

export function refreshFlashProgress(unitNo: string) {
  flashKnown[unitNo] = readFlashKnownCount(unitNo);
}

export function refreshAllFlashProgress(unitNos: readonly string[]) {
  for (const no of unitNos) refreshFlashProgress(no);
}
