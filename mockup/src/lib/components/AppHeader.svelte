<script lang="ts">
  import { Menu, Moon, Search, Sun } from '@lucide/svelte';
  import { unitHref } from '$lib/nav';

  let {
    theme,
    onOpenSearch,
    onPrefetchSearch,
    onOpenMenu,
    onToggleTheme,
  }: {
    theme: 'light' | 'dark';
    onOpenSearch: () => void;
    onPrefetchSearch?: () => void;
    onOpenMenu: () => void;
    onToggleTheme: () => void;
  } = $props();
</script>

<header
  class="sticky top-0 z-40 border-b border-line/70 bg-paper/80 backdrop-blur-xl supports-[backdrop-filter]:bg-paper/70"
>
  <div class="mx-auto flex h-16 max-w-[1440px] items-center gap-2.5 px-3 sm:gap-3 sm:px-5 lg:px-7">
    <button
      type="button"
      class="icon-btn px-0 lg:hidden"
      aria-label="Mở lộ trình bài học"
      onclick={onOpenMenu}
    >
      <Menu size={18} strokeWidth={2} />
    </button>

    <a href={unitHref('01')} class="flex min-w-0 items-center gap-2.5" aria-label="Mimikara N2 — về trang chủ Bài 01">
      <span class="seal seal-sm" aria-hidden="true">語</span>
      <span class="min-w-0">
        <span
          class="block truncate font-display text-[0.9rem] font-semibold leading-tight tracking-[-0.01em] text-ink sm:text-[1.02rem]"
        >
          Mimikara N2
        </span>
        <span
          class="block truncate text-[8.5px] font-semibold uppercase tracking-[0.13em] text-ink-3 sm:text-[9.5px] sm:tracking-[0.16em]"
        >
          語彙 · JLPT N2
        </span>
      </span>
    </a>

    <div class="mx-auto hidden w-full max-w-[420px] md:block">
      <button
        type="button"
        class="search-trigger"
        onclick={onOpenSearch}
        onpointerenter={() => onPrefetchSearch?.()}
        onfocus={() => onPrefetchSearch?.()}
        aria-label="Mở bảng tìm kiếm từ vựng"
      >
        <Search size={16} strokeWidth={2} class="shrink-0 text-ink-3" />
        <span class="flex-1 truncate text-left">Tra từ không dấu, kanji, kana, nghĩa…</span>
        <span class="hidden items-center gap-1 sm:flex">
          <span class="kbd">Ctrl</span>
          <span class="kbd">K</span>
        </span>
      </button>
    </div>

    <div class="ml-auto flex shrink-0 items-center gap-2 md:ml-0">
      <button
        type="button"
        class="icon-btn px-0 md:hidden"
        onclick={onOpenSearch}
        onpointerenter={() => onPrefetchSearch?.()}
        onfocus={() => onPrefetchSearch?.()}
        aria-label="Tìm kiếm từ vựng"
      >
        <Search size={18} strokeWidth={2} />
      </button>
      <button
        type="button"
        class="icon-btn"
        onclick={onToggleTheme}
        aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
        title={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
      >
        {#if theme === 'dark'}
          <Sun size={16} strokeWidth={2} class="text-gold" />
        {:else}
          <Moon size={16} strokeWidth={2} class="text-indigo" />
        {/if}
        <span class="hidden sm:inline">{theme === 'dark' ? 'Sáng' : 'Tối'}</span>
      </button>
    </div>
  </div>
</header>
