<script lang="ts">
  import {
    ArrowDown,
    BookOpen,
    GalleryVerticalEnd,
    GraduationCap,
    Layers,
    Quote,
    Search,
  } from '@lucide/svelte';
  import type { Unit } from '$lib/types';
  import { TOTAL_UNITS, UNIT_META } from '$lib/data/meta';
  import { flashKnown } from '$lib/state.svelte';

  let {
    unit,
    exampleCount,
    expandCount,
    onOpenSearch,
    onOpenFlashcards,
    onPrefetchFlashcards,
  }: {
    unit: Unit;
    exampleCount: number;
    expandCount: number;
    onOpenSearch: () => void;
    onOpenFlashcards: () => void;
    onPrefetchFlashcards?: () => void;
  } = $props();

  const meta = $derived(UNIT_META[unit.no] ?? { vi: unit.nameVi, ja: unit.nameJa });
  const jaParts = $derived(meta.ja.split(/\s+/).filter(Boolean));
  const jaVertical = $derived(jaParts[0] ?? meta.ja);
  const jaLatin = $derived(jaParts.slice(1).join(' '));
  const firstWordNo = $derived(unit.words[0]?.no ?? '1');
  const knownCount = $derived(flashKnown[unit.no] ?? 0);
</script>

<section class="hero-card" aria-labelledby="unit-title">
  <div class="hero-grid"></div>
  <div class="hero-watermark" aria-hidden="true">{unit.no}</div>

  <div class="relative flex flex-col gap-6 md:flex-row md:items-stretch md:justify-between">
    <div class="min-w-0 flex-1">
      <div class="flex items-center gap-2">
        <span class="h-px w-6 bg-vermilion"></span>
        <span class="hero-kicker">Bài {unit.no} · Mimikara Oboeru N2</span>
      </div>

      <h1 id="unit-title" class="hero-title mt-3 text-[clamp(2.35rem,5.2vw,3.55rem)]">
        {meta.vi}
      </h1>

      <p class="mt-2.5 max-w-[54ch] text-[0.93rem] leading-[1.75] text-ink-2">
        Bộ {unit.words.length} từ vựng nền tảng của
        <span lang="ja" class="font-jp-sans text-[0.88em] text-ink">{meta.ja}</span>
        — kèm ví dụ đặt câu, phiên âm và các nhóm mở rộng 類 · 対 · 連 · 関 · 合.
      </p>

      <div class="mt-5 flex flex-wrap gap-2">
        <span class="stat-chip">
          <BookOpen size={13} class="text-vermilion" />
          <b>{unit.words.length}</b> từ vựng
        </span>
        <span class="stat-chip">
          <Quote size={13} class="text-indigo" />
          <b>{exampleCount}</b> ví dụ
        </span>
        <span class="stat-chip">
          <Layers size={13} class="text-gold" />
          <b>{expandCount}</b> nhóm mở rộng
        </span>
        <span class="stat-chip">
          <GraduationCap size={13} class="text-moss" />
          Bài <b>{unit.no}</b> / {TOTAL_UNITS}
        </span>
      </div>

      <div class="mt-6 flex flex-wrap items-center gap-2.5">
        <a href={`#word-${firstWordNo}`} class="btn-primary">
          <BookOpen size={16} strokeWidth={2.2} />
          Bắt đầu học
        </a>
        <button type="button" class="btn-ghost" onclick={onOpenSearch}>
          <Search size={15} strokeWidth={2.2} />
          Tra từ nhanh
          <span class="ml-1 hidden items-center gap-1 sm:inline-flex">
            <span class="kbd">Ctrl</span>
            <span class="kbd">K</span>
          </span>
        </button>
        <button
          type="button"
          class="btn-ghost"
          onclick={onOpenFlashcards}
          onpointerenter={() => onPrefetchFlashcards?.()}
          onfocus={() => onPrefetchFlashcards?.()}
        >
          <GalleryVerticalEnd size={15} strokeWidth={2.2} />
          Flashcard
          {#if knownCount > 0}
            <span
              class="ml-1 inline-flex h-5 items-center rounded-full bg-moss-soft px-1.5 text-[10px] font-semibold tabular-nums text-moss"
              title={`Đã thuộc ${knownCount}/${unit.words.length} từ`}
            >
              {knownCount}/{unit.words.length}
            </span>
          {/if}
        </button>
      </div>
    </div>

    <div class="relative hidden shrink-0 items-start justify-end gap-3 pr-1 sm:flex md:w-[150px]">
      <div class="flex flex-col items-center gap-2">
        <div class="vertical-ja text-[1.55rem] leading-none" lang="ja">{jaVertical}</div>
        {#if jaLatin}
          <span
            class="whitespace-nowrap text-center font-display text-[0.8rem] font-semibold tracking-[0.04em] text-ink-3"
          >
            {jaLatin}
          </span>
        {/if}
      </div>
      <div class="hero-seal" aria-hidden="true">
        <span lang="ja">語</span>
        <span lang="ja">彙</span>
        <span class="hero-seal-n2">N2</span>
      </div>
    </div>
  </div>

  <a
    href={`#word-${firstWordNo}`}
    class="absolute bottom-4 right-5 hidden h-8 w-8 items-center justify-center rounded-full border border-line bg-surface/80 text-ink-3 transition-colors hover:text-vermilion sm:flex lg:hidden"
    aria-label="Xuống danh sách từ vựng"
  >
    <ArrowDown size={15} />
  </a>
</section>
