<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { replaceState } from '$app/navigation';
  import { Minus, Plus, Type } from '@lucide/svelte';
  import type { Unit } from '$lib/types';
  import { TOTAL_WORDS, UNIT_META } from '$lib/data/meta';
  import { openSearch, stepScale, ui } from '$lib/state.svelte';
  import UnitHero from './UnitHero.svelte';
  import WordCard from './WordCard.svelte';
  import type FlashcardComponent from './FlashcardDialog.svelte';

  let { unit }: { unit: Unit } = $props();

  let flashOpen = $state(false);
  let FlashcardComp = $state<typeof FlashcardComponent | null>(null);
  let flashLoading = false;

  function loadFlashcards() {
    if (FlashcardComp || flashLoading) return;
    flashLoading = true;
    void import('./FlashcardDialog.svelte')
      .then((mod) => {
        FlashcardComp = mod.default;
      })
      .finally(() => {
        flashLoading = false;
      });
  }

  function openFlashcards() {
    flashOpen = true;
    loadFlashcards();
  }

  const words = $derived(unit.words);
  const meta = $derived(UNIT_META[unit.no] ?? { vi: unit.nameVi, ja: unit.nameJa });

  const exampleCount = $derived(
    words.reduce(
      (total, word) =>
        total + word.senses.reduce((sum, sense) => sum + sense.examples.length, 0),
      0
    )
  );
  const expandCount = $derived(words.reduce((total, word) => total + word.expand.length, 0));

  const jumpRanges = $derived.by(() => {
    const ranges: { from: number; to: number; targetNo: string }[] = [];
    for (let index = 0; index < words.length; index += 10) {
      const chunk = words.slice(index, index + 10);
      ranges.push({
        from: Number(chunk[0].no),
        to: Number(chunk[chunk.length - 1].no),
        targetNo: chunk[0].no,
      });
    }
    return ranges;
  });

  let targetNo = $state<string | null>(null);
  let renderAll = $state(false);
  let flashTimer: ReturnType<typeof setTimeout> | undefined;
  let renderTimer: ReturnType<typeof setTimeout> | undefined;
  let scrollEndHandler: (() => void) | null = null;

  async function scrollToWord(no: string, updateHash = true) {
    const el = document.getElementById(`word-${no}`);
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Tạm tắt content-visibility để đích cuộn không bị lệch do chiều cao ước lượng.
    renderAll = true;
    await tick();
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });

    if (scrollEndHandler) window.removeEventListener('scrollend', scrollEndHandler);
    const stopRenderAll = () => {
      scrollEndHandler = null;
      renderAll = false;
    };
    scrollEndHandler = stopRenderAll;
    window.addEventListener('scrollend', stopRenderAll, { once: true });
    if (renderTimer) clearTimeout(renderTimer);
    renderTimer = setTimeout(stopRenderAll, 1500);

    targetNo = no;
    if (flashTimer) clearTimeout(flashTimer);
    flashTimer = setTimeout(() => {
      if (targetNo === no) targetNo = null;
    }, 3000);
    if (updateHash) {
      try {
        replaceState(`#word-${no}`, history.state);
      } catch {
        /* bỏ qua */
      }
    }
  }

  $effect(() => {
    const target = ui.pendingTarget;
    if (!target || target.unitNo !== unit.no) return;
    ui.pendingTarget = null;
    requestAnimationFrame(() => scrollToWord(target.wordNo));
  });

  onMount(() => {
    const match = window.location.hash.match(/^#word-(\d+)$/);
    let hashTimer: ReturnType<typeof setTimeout> | undefined;
    if (match && words.some((word) => word.no === match[1])) {
      hashTimer = setTimeout(() => scrollToWord(match[1], false), 120);
    }
    return () => {
      if (hashTimer) clearTimeout(hashTimer);
      if (flashTimer) clearTimeout(flashTimer);
      if (renderTimer) clearTimeout(renderTimer);
      if (scrollEndHandler) window.removeEventListener('scrollend', scrollEndHandler);
    };
  });
</script>

<UnitHero
  {unit}
  {exampleCount}
  {expandCount}
  onOpenSearch={openSearch}
  onOpenFlashcards={openFlashcards}
  onPrefetchFlashcards={loadFlashcards}
/>

{#if FlashcardComp}
  <FlashcardComp bind:open={flashOpen} {unit} />
{/if}

<section class="mt-8 sm:mt-10" aria-labelledby="list-title">
  <div class="flex flex-wrap items-end justify-between gap-3">
    <div>
      <p class="text-[10px] font-bold uppercase tracking-[0.2em] text-vermilion">Từ vựng</p>
      <h2
        id="list-title"
        class="mt-1 font-display text-[1.55rem] font-semibold tracking-[-0.02em] text-ink"
      >
        Danh sách {words.length} từ
      </h2>
    </div>

    <div class="flex items-center gap-1.5" role="group" aria-label="Cỡ chữ">
      <span class="mr-1 hidden items-center gap-1 text-[11px] font-medium text-ink-3 sm:flex">
        <Type size={13} />
        Cỡ chữ
      </span>
      <button
        type="button"
        class="font-step-btn"
        onclick={() => stepScale(-0.05)}
        disabled={ui.scale <= 0.9}
        aria-label="Giảm cỡ chữ"
        title="Giảm cỡ chữ"
      >
        <Minus size={13} />
      </button>
      <span
        class="min-w-[2.6rem] text-center text-[11px] font-semibold tabular-nums text-ink-2"
      >
        {Math.round(ui.scale * 100)}%
      </span>
      <button
        type="button"
        class="font-step-btn"
        onclick={() => stepScale(0.05)}
        disabled={ui.scale >= 1.25}
        aria-label="Tăng cỡ chữ"
        title="Tăng cỡ chữ"
      >
        <Plus size={13} />
      </button>
    </div>
  </div>

  <div class="mt-4">
    <div
      class="mb-1.5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-3"
    >
      <span>Nhảy nhanh</span>
      <span class="h-px flex-1 bg-line-soft"></span>
    </div>
    <div
      class="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
    >
      {#each jumpRanges as range (range.from)}
        <button
          type="button"
          class="jump-chip"
          onclick={() => scrollToWord(range.targetNo)}
          aria-label={`Đi đến từ ${range.from}–${range.to}`}
        >
          {range.from}–{range.to}
        </button>
      {/each}
    </div>
  </div>

  <div class="word-list mt-5 space-y-4 sm:space-y-5" class:is-jumping={renderAll}>
    {#each words as word, index (word.no)}
      <WordCard {word} index={index} flashing={targetNo === word.no} />
    {/each}
  </div>
</section>

<footer
  class="mt-10 flex flex-col items-center gap-1.5 border-t border-line/70 pb-6 pt-6 text-center text-[11px] leading-relaxed text-ink-3"
>
  <p>
    Dữ liệu biên soạn theo
    <span class="font-medium text-ink-2">Mimikara Oboeru N2</span>
    · 耳から覚える 語彙トレーニング N2
  </p>
  <p>
    JLPT N2 · 語彙 {words.length} từ · {TOTAL_WORDS.toLocaleString('vi-VN')} từ toàn bộ lộ trình
  </p>
</footer>

<svelte:head>
  <meta
    name="description"
    content={`Bài ${unit.no} ${meta.vi} (${meta.ja}): ${words.length} từ vựng JLPT N2 kèm ${exampleCount} ví dụ, phiên âm và nhóm mở rộng.`}
  />
</svelte:head>
