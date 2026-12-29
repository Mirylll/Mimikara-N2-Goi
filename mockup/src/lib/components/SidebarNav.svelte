<script lang="ts">
  import { ChevronRight, Sparkles } from '@lucide/svelte';
  import type { RoadmapItem } from '$lib/types';
  import { TOTAL_UNITS, TOTAL_WORDS, UNIT_META } from '$lib/data/meta';
  import { AVAILABLE_UNITS, AVAILABLE_WORDS } from '$lib/data/catalog.generated';
  import { loadUnit } from '$lib/data/load';
  import { flashKnown } from '$lib/state.svelte';
  import { unitHref } from '$lib/nav';

  let {
    roadmap,
    activeUnit,
    wordsCount,
    onNavigate,
  }: {
    roadmap: RoadmapItem[];
    activeUnit: string;
    wordsCount: number;
    onNavigate?: () => void;
  } = $props();

  const availableSet = new Set(AVAILABLE_UNITS);
  const percent = $derived(Math.min(100, (Number(activeUnit) / TOTAL_UNITS) * 100));
  const currentIndex = $derived(Math.max(1, roadmap.findIndex((r) => r.no === activeUnit) + 1));

  function prefetchUnit(no: string) {
    if (no === activeUnit) return;
    void loadUnit(fetch, no).catch(() => {});
  }
</script>

<div class="flex h-full flex-col">
  <div class="px-5 pb-5 pt-6">
    <div class="flex items-center justify-between gap-3">
      <span class="text-[10px] font-bold uppercase tracking-[0.2em] text-ink-3">
        Lộ trình {TOTAL_UNITS} bài
      </span>
      <span class="font-display text-[11px] font-semibold text-vermilion">
        {currentIndex.toString().padStart(2, '0')} / {TOTAL_UNITS}
      </span>
    </div>
    <div class="mt-3 h-1.5 overflow-hidden rounded-full bg-paper-3">
      <div
        class="h-full w-full origin-left rounded-full bg-vermilion transition-transform duration-500"
        style="transform: scaleX({percent / 100})"
      ></div>
    </div>
    <p class="mt-2 text-[11px] leading-relaxed text-ink-3">
      Đã có <span class="font-semibold text-ink-2">{AVAILABLE_UNITS.length}</span>/{TOTAL_UNITS} bài
      · <span class="font-semibold text-ink-2">{AVAILABLE_WORDS}</span>/{TOTAL_WORDS.toLocaleString('vi-VN')} từ
    </p>
  </div>

  <nav
    class="scroll-thin min-h-0 flex-1 space-y-1 overflow-y-auto px-3 pb-4"
    aria-label="Lộ trình bài học"
  >
    {#each roadmap as item (item.no)}
      {@const meta = UNIT_META[item.no] ?? { vi: item.nameVi || item.name, ja: item.nameJa }}
      {#if item.no === activeUnit}
        <a
          href="#top"
          class="nav-item is-active"
          aria-current="page"
          onclick={() => onNavigate?.()}
        >
          <span class="nav-no">{item.no}</span>
          <span class="min-w-0 flex-1">
            <span class="nav-vi block leading-snug">{meta.vi}</span>
            <span class="nav-ja block truncate">{meta.ja}</span>
          </span>
          {#if (flashKnown[item.no] ?? 0) > 0 && item.words}
            <span class="nav-known" title={`Đã thuộc ${flashKnown[item.no]}/${item.words} từ`}>
              {flashKnown[item.no]}/{item.words}
            </span>
          {/if}
        </a>
      {:else if availableSet.has(item.no)}
        <a
          href={unitHref(item.no)}
          class="nav-item is-available"
          aria-label={`Mở Bài ${item.no} — ${meta.vi}`}
          onclick={() => onNavigate?.()}
          onpointerenter={() => prefetchUnit(item.no)}
          onpointerdown={() => prefetchUnit(item.no)}
          onfocus={() => prefetchUnit(item.no)}
        >
          <span class="nav-no">{item.no}</span>
          <span class="min-w-0 flex-1">
            <span class="nav-vi block leading-snug">{meta.vi}</span>
            <span class="nav-ja block truncate">{meta.ja}</span>
          </span>
          {#if (flashKnown[item.no] ?? 0) > 0 && item.words}
            <span class="nav-known" title={`Đã thuộc ${flashKnown[item.no]}/${item.words} từ`}>
              {flashKnown[item.no]}/{item.words}
            </span>
          {/if}
          <ChevronRight size={14} strokeWidth={2} class="ml-auto shrink-0 text-ink-3" />
        </a>
      {:else}
        <div
          class="nav-item is-planned"
          aria-disabled="true"
          title="Bài này sắp ra mắt"
        >
          <span class="nav-no">{item.no}</span>
          <span class="min-w-0 flex-1">
            <span class="nav-vi block leading-snug">{meta.vi}</span>
            <span class="nav-ja block truncate">{meta.ja}</span>
          </span>
          <span
            class="shrink-0 rounded-full border border-line px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.08em] text-ink-3"
          >
            sắp có
          </span>
        </div>
      {/if}
    {/each}
  </nav>

  <div class="mt-auto p-4 pt-2">
    <div class="rounded-2xl border border-line bg-surface/65 p-3.5">
      <div
        class="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-vermilion"
      >
        <Sparkles size={12} strokeWidth={2} />
        Mẹo tra nhanh
      </div>
      <p class="mt-1.5 text-[11px] leading-relaxed text-ink-3">
        Nhấn <span class="kbd">Ctrl</span> + <span class="kbd">K</span> để tra không dấu trên toàn bộ
        {AVAILABLE_WORDS} từ đã có.
      </p>
    </div>
  </div>
</div>
