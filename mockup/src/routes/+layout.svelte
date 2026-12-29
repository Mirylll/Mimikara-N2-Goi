<script lang="ts">
  import '../app.css';
  import { onMount } from 'svelte';
  import { afterNavigate, goto } from '$app/navigation';
  import { page } from '$app/state';
  import { ArrowUp, X } from '@lucide/svelte';
  import AppHeader from '$lib/components/AppHeader.svelte';
  import SidebarNav from '$lib/components/SidebarNav.svelte';
  import { AVAILABLE_UNITS, ROADMAP } from '$lib/data/catalog.generated';
  import { loadUnit } from '$lib/data/load';
  import { loadSearchIndex } from '$lib/data/search';
  import { createLazyLoader } from '$lib/lazy.svelte';
  import { lockBodyScroll } from '$lib/scroll-lock';
  import { unitHref } from '$lib/nav';
  import serifJpUrl from '$lib/assets/fonts/noto-serif-jp-700.woff2?url';
  import sansJp400Url from '$lib/assets/fonts/noto-sans-jp-400.woff2?url';
  import sansJp700Url from '$lib/assets/fonts/noto-sans-jp-700.woff2?url';
  import {
    initReadingPrefs,
    openSearch,
    queueTarget,
    refreshAllFlashProgress,
    refreshFlashProgress,
    toggleTheme,
    ui,
  } from '$lib/state.svelte';

  let { children } = $props();

  const activeUnit = $derived(page.params.unit ?? '01');
  const activeWordsCount = $derived(page.data?.unit?.words.length ?? 0);

  let showTop = $state(false);
  let progressBarEl = $state<HTMLDivElement | null>(null);
  let maxScroll = 0;
  let scrollRaf = 0;
  let measureRaf = 0;
  let measureTimer: ReturnType<typeof setTimeout> | undefined;
  let lastScrollAt = -Infinity;

  // SearchDialog (kèm MiniSearch + bits-ui Dialog) được tải lazy khi cần,
  // để không nằm trong bundle khởi động của mọi trang.
  const searchDialog = createLazyLoader(() => import('$lib/components/SearchDialog.svelte'));
  const SearchDialogComp = $derived(searchDialog.component);

  function loadSearchDialog() {
    // Prefetch cả dữ liệu tìm kiếm (cache dùng chung, không fetch trùng) để lần mở đầu
    // không phải chờ tải chỉ mục.
    void loadSearchIndex().catch(() => {});
    searchDialog.load();
  }

  $effect(() => {
    if (ui.searchOpen) loadSearchDialog();
  });

  // Sau khi trang ổn định, tải trước bài kế tiếp (trừ khi tiết kiệm dữ liệu)
  // để lần chuyển bài không phải chờ JSON.
  $effect(() => {
    const current = activeUnit;
    const index = AVAILABLE_UNITS.indexOf(current);
    const nextUnit = index >= 0 ? AVAILABLE_UNITS[index + 1] : undefined;
    const conn = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      }
    ).connection;
    if (
      !nextUnit ||
      conn?.saveData ||
      conn?.effectiveType === 'slow-2g' ||
      conn?.effectiveType === '2g'
    ) {
      return;
    }

    const prefetch = () => {
      void loadUnit(fetch, nextUnit).catch(() => {});
    };
    let idleId: number | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (typeof requestIdleCallback === 'function') {
      idleId = requestIdleCallback(prefetch, { timeout: 2500 });
    } else {
      timer = setTimeout(prefetch, 1200);
    }
    return () => {
      if (idleId !== undefined && typeof cancelIdleCallback === 'function') {
        cancelIdleCallback(idleId);
      }
      if (timer) clearTimeout(timer);
    };
  });

  function measureScroll() {
    maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  }

  function updateScrollUI() {
    scrollRaf = 0;
    lastScrollAt = performance.now();
    const y = window.scrollY;
    const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, y / maxScroll)) : 0;
    // Ghi trực tiếp vào DOM để mỗi frame không kích hoạt reactive update của Svelte.
    if (progressBarEl) progressBarEl.style.transform = `scaleX(${ratio})`;
    const nextShowTop = y > 700;
    if (showTop !== nextShowTop) showTop = nextShowTop;
  }

  function handleScroll() {
    if (scrollRaf) return;
    scrollRaf = requestAnimationFrame(updateScrollUI);
  }

  function runMeasure() {
    measureRaf = 0;
    measureScroll();
    handleScroll();
  }

  /**
   * Đo lại chiều cao trang (đọc layout) theo rAF/debounce và tránh đo khi đang cuộn.
   * `content-visibility: auto` làm chiều cao trang thay đổi liên tục lúc cuộn, nên
   * ResizeObserver không được đọc `scrollHeight` ngay trong mỗi callback.
   */
  function scheduleMeasure() {
    if (measureRaf || measureTimer) return;
    const idleFor = performance.now() - lastScrollAt;
    if (idleFor >= 140 && !scrollRaf) {
      measureRaf = requestAnimationFrame(() => {
        measureRaf = 0;
        if (performance.now() - lastScrollAt < 120 || scrollRaf) {
          scheduleMeasure();
          return;
        }
        runMeasure();
      });
      return;
    }
    measureTimer = setTimeout(
      () => {
        measureTimer = undefined;
        scheduleMeasure();
      },
      Math.max(140 - idleFor, 100)
    );
  }

  function closeDrawer() {
    ui.drawerOpen = false;
  }

  async function handleSearchSelect(unitNo: string, wordNo: string) {
    ui.searchOpen = false;
    ui.drawerOpen = false;
    queueTarget(unitNo, wordNo);
    if (unitNo !== activeUnit) {
      await goto(unitHref(unitNo), { noScroll: true });
    }
  }

  function handleWindowKeydown(event: KeyboardEvent) {
    const key = event.key.toLowerCase();
    if ((event.ctrlKey || event.metaKey) && key === 'k') {
      event.preventDefault();
      openSearch();
      return;
    }
    if (event.key === 'Escape' && ui.drawerOpen) {
      ui.drawerOpen = false;
      return;
    }
    if (event.key === '/' && !ui.searchOpen && !ui.drawerOpen) {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const typing =
        tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable;
      if (!typing) {
        event.preventDefault();
        openSearch();
      }
    }
  }

  onMount(() => {
    initReadingPrefs();
    refreshAllFlashProgress(AVAILABLE_UNITS);
    measureScroll();
    handleScroll();

    // Đồng bộ tiến độ flashcard nếu người dùng học ở tab khác.
    const onStorage = (event: StorageEvent) => {
      if (!event.key || !event.key.startsWith('mk-flash-')) return;
      const unitNo = event.key.slice('mk-flash-'.length);
      if (unitNo) refreshFlashProgress(unitNo);
    };
    window.addEventListener('storage', onStorage);

    // Nội dung bài học/font tải xong làm thay đổi chiều cao trang — gom lại đo một lần
    // bằng rAF và trì hoãn tới khi người dùng ngừng cuộn.
    const observer = new ResizeObserver(() => {
      scheduleMeasure();
    });
    observer.observe(document.body);

    const onResize = () => {
      scheduleMeasure();
    };
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('storage', onStorage);
      if (scrollRaf) cancelAnimationFrame(scrollRaf);
      if (measureRaf) cancelAnimationFrame(measureRaf);
      if (measureTimer) clearTimeout(measureTimer);
    };
  });

  afterNavigate(() => {
    ui.drawerOpen = false;
    scheduleMeasure();
  });

  $effect(() => {
    if (!ui.drawerOpen) return;
    return lockBodyScroll();
  });
</script>

<svelte:head>
  <link rel="preload" href={serifJpUrl} as="font" type="font/woff2" crossorigin="anonymous" />
  <link rel="preload" href={sansJp400Url} as="font" type="font/woff2" crossorigin="anonymous" />
  <link rel="preload" href={sansJp700Url} as="font" type="font/woff2" crossorigin="anonymous" />
</svelte:head>

<svelte:window onscroll={handleScroll} onkeydown={handleWindowKeydown} />

<div class="bg-canvas" aria-hidden="true"></div>

<div class="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px]" aria-hidden="true">
  <div
    bind:this={progressBarEl}
    class="h-full w-full origin-left bg-vermilion will-change-transform"
    style="transform: scaleX(0)"
  ></div>
</div>

<div class="min-h-screen">
  <AppHeader
    theme={ui.theme}
    onOpenSearch={openSearch}
    onPrefetchSearch={loadSearchDialog}
    onOpenMenu={() => (ui.drawerOpen = true)}
    onToggleTheme={toggleTheme}
  />

  <div class="mx-auto flex w-full max-w-[1440px]">
    <aside
      class="sticky top-16 hidden h-[calc(100vh-4rem)] w-[292px] shrink-0 border-r border-line/70 bg-paper-2/35 lg:block"
      aria-label="Lộ trình bài học"
    >
      <SidebarNav
        roadmap={ROADMAP}
        activeUnit={activeUnit}
        wordsCount={activeWordsCount}
      />
    </aside>

    <main class="min-w-0 flex-1 px-3 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-9">
      <div id="top" class="mx-auto w-full max-w-[900px]">
        {@render children()}
      </div>
    </main>
  </div>
</div>

{#if SearchDialogComp}
  <SearchDialogComp bind:open={ui.searchOpen} onSelect={handleSearchSelect} />
{/if}

{#if ui.drawerOpen}
  <button
    type="button"
    class="drawer-backdrop"
    aria-label="Đóng lộ trình bài học"
    onclick={closeDrawer}
  ></button>
  <div class="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
    <div class="flex h-16 items-center justify-between border-b border-line/70 px-4">
      <div class="flex items-center gap-2.5">
        <span class="seal seal-sm" aria-hidden="true">語</span>
        <div>
          <p
            id="drawer-title"
            class="font-display text-[0.98rem] font-semibold leading-tight text-ink"
          >
            Lộ trình học
          </p>
          <p class="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-3">
            Mimikara N2 · 13 bài
          </p>
        </div>
      </div>
      <button type="button" class="icon-btn px-0" aria-label="Đóng lộ trình" onclick={closeDrawer}>
        <X size={18} />
      </button>
    </div>
    <div class="h-[calc(100%-4rem)]">
      <SidebarNav
        roadmap={ROADMAP}
        activeUnit={activeUnit}
        wordsCount={activeWordsCount}
        onNavigate={closeDrawer}
      />
    </div>
  </div>
{/if}

{#if showTop}
  <button
    type="button"
    class="to-top"
    onclick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
    aria-label="Lên đầu trang"
    title="Lên đầu trang"
  >
    <ArrowUp size={18} strokeWidth={2.2} />
  </button>
{/if}
