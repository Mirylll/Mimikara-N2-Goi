<script lang="ts">
  import { Dialog } from 'bits-ui';
  import MiniSearch from 'minisearch';
  import { CornerDownLeft, RotateCcw, Search, X } from '@lucide/svelte';
  import { tick } from 'svelte';
  import type { Unit, Word } from '$lib/types';
  import { AVAILABLE_UNITS, AVAILABLE_WORDS } from '$lib/data/catalog.generated';
  import { normalizeText } from '$lib/utils';

  let {
    open = $bindable(false),
    onSelect,
  }: {
    open?: boolean;
    onSelect: (unitNo: string, no: string) => void;
  } = $props();

  type SearchDoc = {
    id: string;
    unitNo: string;
    no: string;
    kanji: string;
    kana: string;
    meaning: string;
    headingMeaning: string;
    searchVi: string;
    searchJa: string;
  };

  type SearchEntry = { unitNo: string; key: string; word: Word };

  type SearchEngine = {
    mini: MiniSearch<SearchDoc>;
    entryByKey: Map<string, SearchEntry>;
    normalizedDocs: { unitNo: string; no: string; haystack: string }[];
  };

  function buildEngine(allUnits: Unit[]): SearchEngine {
    const docs: SearchDoc[] = [];
    const entryByKey = new Map<string, SearchEntry>();

    for (const unit of allUnits) {
      for (const w of unit.words) {
        const key = `${unit.no}-${w.no}`;
        docs.push({
          id: key,
          unitNo: unit.no,
          no: w.no,
          kanji: w.kanji || '',
          kana: w.kana || '',
          meaning: w.meaning || w.headingMeaning || '',
          headingMeaning: w.headingMeaning || '',
          searchVi: [
            w.meaning,
            w.headingMeaning,
            ...w.senses.flatMap((s) => [s.label, s.note, ...s.examples.map((e) => e.vi)]),
            ...w.expand.flatMap((e) => [e.label, e.content]),
          ].join(' '),
          searchJa: [
            w.kanji,
            w.kana,
            ...w.senses.flatMap((s) => s.examples.flatMap((e) => [e.ja, e.kana])),
            ...w.expand.map((e) => e.content),
          ].join(' '),
        });
        entryByKey.set(key, { unitNo: unit.no, key, word: w });
      }
    }

    const mini = new MiniSearch<SearchDoc>({
      idField: 'id',
      fields: ['kanji', 'kana', 'meaning', 'headingMeaning', 'searchVi', 'searchJa'],
      storeFields: ['unitNo', 'no'],
      processTerm: (term) => normalizeText(term),
      searchOptions: {
        prefix: true,
        fuzzy: (term) => (term.length >= 5 ? 0.15 : false),
        combineWith: 'AND',
        boost: { kanji: 3, kana: 3, meaning: 1.6, headingMeaning: 1.5, searchVi: 0.6, searchJa: 0.5 },
      },
    });
    mini.addAll(docs);

    const normalizedDocs = docs.map((d) => ({
      unitNo: d.unitNo,
      no: d.no,
      haystack: normalizeText(
        `${d.kanji} ${d.kana} ${d.meaning} ${d.headingMeaning} ${d.searchVi} ${d.searchJa}`
      ),
    }));

    return { mini, entryByKey, normalizedDocs };
  }

  let engine = $state.raw<SearchEngine | null>(null);
  let engineLoading = $state(false);
  let query = $state('');
  let activeIndex = $state(0);
  let inputEl = $state<HTMLInputElement | null>(null);
  let pending = $state<{ unitNo: string; no: string } | null>(null);

  const suggestions = ['binh thuong', 'cuoc doi', 'kho khan', '人生', 'じんせい', 'that thuong'];
  const trimmed = $derived(query.trim());
  const totalWords = AVAILABLE_WORDS;
  const unitCount = AVAILABLE_UNITS.length;

  $effect(() => {
    if (!open || engine || engineLoading) return;
    engineLoading = true;
    import('$lib/data/all-units.generated')
      .then(({ ALL_UNITS }) => {
        engine = buildEngine(ALL_UNITS);
      })
      .finally(() => {
        engineLoading = false;
      });
  });

  const results = $derived.by(() => {
    const q = trimmed;
    const eng = engine;
    if (!q || !eng) return [] as SearchEntry[];
    const normalized = normalizeText(q);
    const ids = new Set<string>();

    let hits = eng.mini.search(normalized);
    if (hits.length === 0) {
      hits = eng.mini.search(normalized, { combineWith: 'OR', fuzzy: 0.25 });
    }

    for (const hit of hits) {
      ids.add(String(hit.id));
      if (ids.size >= 30) break;
    }

    if (ids.size === 0) {
      for (const doc of eng.normalizedDocs) {
        if (doc.haystack.includes(normalized)) {
          ids.add(`${doc.unitNo}-${doc.no}`);
          if (ids.size >= 30) break;
        }
      }
    }

    return [...ids]
      .map((id) => eng.entryByKey.get(id))
      .filter((entry): entry is SearchEntry => Boolean(entry));
  });

  $effect(() => {
    if (open) {
      query = '';
      activeIndex = 0;
      tick().then(() => inputEl?.focus());
    }
  });

  function clearQuery() {
    query = '';
    activeIndex = 0;
    tick().then(() => inputEl?.focus());
  }

  function applySuggestion(value: string) {
    query = value;
    activeIndex = 0;
    tick().then(() => inputEl?.focus());
  }

  function onInput(event: Event) {
    query = (event.currentTarget as HTMLInputElement).value;
    activeIndex = 0;
  }

  function scrollActiveIntoView() {
    tick().then(() => {
      document.getElementById(`search-opt-${activeIndex}`)?.scrollIntoView({ block: 'nearest' });
    });
  }

  function onInputKeydown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (results.length) {
        activeIndex = (activeIndex + 1) % results.length;
        scrollActiveIntoView();
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (results.length) {
        activeIndex = (activeIndex - 1 + results.length) % results.length;
        scrollActiveIntoView();
      }
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const chosen = results[activeIndex];
      if (chosen) select(chosen.unitNo, chosen.word.no);
    }
  }

  function select(unitNo: string, no: string) {
    pending = { unitNo, no };
    open = false;
  }

  function handleOpenChangeComplete(isOpen: boolean) {
    if (!isOpen && pending) {
      const chosen = pending;
      pending = null;
      onSelect(chosen.unitNo, chosen.no);
    }
  }
</script>

<Dialog.Root bind:open onOpenChangeComplete={handleOpenChangeComplete}>
  <Dialog.Portal>
    <Dialog.Overlay class="search-overlay fixed inset-0 z-[80]" />
    <Dialog.Content
      class="search-panel fixed inset-x-3 top-[8vh] z-[90] mx-auto flex max-h-[84vh] w-auto max-w-[680px] flex-col overflow-hidden rounded-[1.4rem] border border-line bg-surface shadow-[var(--shadow-float)] sm:inset-x-6"
      onOpenAutoFocus={(e) => {
        e.preventDefault();
        inputEl?.focus();
      }}
    >
      <Dialog.Title class="sr-only">Tìm kiếm từ vựng toàn bộ</Dialog.Title>
      <Dialog.Description class="sr-only">
        Tìm theo kanji, kana, tiếng Việt có dấu hoặc không dấu trong tất cả các bài.
      </Dialog.Description>

      <div class="flex items-center gap-2.5 border-b border-line-soft px-4 py-3.5">
        <Search size={18} strokeWidth={2.1} class="shrink-0 text-vermilion" />
        <input
          bind:this={inputEl}
          value={query}
          oninput={onInput}
          onkeydown={onInputKeydown}
          type="search"
          enterkeyhint="search"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          placeholder="Tra từ không dấu, kanji hoặc kana…"
          aria-label="Từ khóa tìm kiếm"
          class="min-w-0 flex-1 bg-transparent text-[0.95rem] font-medium text-ink outline-none placeholder:text-ink-3"
        />
        {#if query}
          <button
            type="button"
            class="icon-btn h-8 min-w-8 px-0"
            aria-label="Xóa từ khóa"
            onclick={clearQuery}
          >
            <RotateCcw size={14} />
          </button>
        {/if}
        <Dialog.Close class="kbd hidden sm:inline-flex" aria-label="Đóng tìm kiếm">Esc</Dialog.Close>
        <Dialog.Close class="icon-btn h-8 min-w-8 px-0 sm:hidden" aria-label="Đóng tìm kiếm">
          <X size={15} />
        </Dialog.Close>
      </div>

      <div class="scroll-thin min-h-0 flex-1 overflow-y-auto px-2 py-2">
        {#if !trimmed}
          <div class="px-4 pb-4 pt-6 text-center">
            <div
              class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-paper-2 text-vermilion"
            >
              <Search size={21} strokeWidth={1.9} />
            </div>
            <p class="mt-3 font-display text-[1.05rem] font-semibold text-ink">
              Tìm nhanh trong {totalWords} từ của {unitCount} bài
            </p>
            <p class="mx-auto mt-1.5 max-w-[38ch] text-[0.8rem] leading-relaxed text-ink-3">
              Gõ tiếng Việt không dấu, kanji hoặc kana. Kết quả khớp cả nghĩa, ví dụ và nhóm mở
              rộng.
            </p>
            <div class="mt-4 flex flex-wrap items-center justify-center gap-1.5">
              <span class="mr-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-3">
                Thử
              </span>
              {#each suggestions as s}
                <button type="button" class="search-chip" onclick={() => applySuggestion(s)}>
                  {s}
                </button>
              {/each}
            </div>
          </div>
        {:else if !engine}
          <div class="px-4 py-10 text-center text-[0.82rem] text-ink-3">
            Đang tải dữ liệu tìm kiếm…
          </div>
        {:else if results.length === 0}
          <div class="px-4 py-10 text-center">
            <div
              class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-paper-2 text-ink-3"
            >
              <Search size={20} strokeWidth={1.9} />
            </div>
            <p class="mt-3 font-display text-[1.02rem] font-semibold text-ink">
              Không tìm thấy từ nào khớp với “{trimmed}”
            </p>
            <p class="mx-auto mt-1.5 max-w-[36ch] text-[0.8rem] leading-relaxed text-ink-3">
              Thử một từ khóa ngắn hơn, bỏ dấu tiếng Việt hoặc tra bằng kanji / kana.
            </p>
            <button type="button" class="search-chip mt-4" onclick={clearQuery}>
              <RotateCcw size={12} />
              Xóa từ khóa
            </button>
          </div>
        {:else}
          <div
            class="flex items-center justify-between px-3 pb-1.5 pt-1 text-[10px] font-bold uppercase tracking-[0.15em] text-ink-3"
          >
            <span>Kết quả phù hợp</span>
            <span>{results.length} từ</span>
          </div>
          <div role="listbox" aria-label="Kết quả tìm kiếm" class="space-y-0.5">
            {#each results as entry, i (entry.key)}
              {@const w = entry.word}
              <button
                type="button"
                id={`search-opt-${i}`}
                role="option"
                aria-selected={i === activeIndex}
                tabindex="-1"
                class="search-result"
                data-active={i === activeIndex ? 'true' : 'false'}
                onclick={() => select(entry.unitNo, w.no)}
                onmouseenter={() => (activeIndex = i)}
              >
                <span class="search-result-no">{String(w.no).padStart(2, '0')}</span>
                <span class="min-w-0 flex-1">
                  <span class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span
                      class="font-jp-serif text-[1.05rem] font-bold leading-tight text-ink"
                      lang="ja"
                    >
                      {w.kanji && w.kanji !== '—' && w.kanji !== '-' ? w.kanji : w.kana}
                    </span>
                    {#if w.kanji && w.kanji !== '—' && w.kanji !== '-'}
                      <span class="font-jp-sans text-[0.72rem] text-indigo" lang="ja">{w.kana}</span>
                    {/if}
                  </span>
                  <span class="mt-0.5 flex items-center gap-1.5 text-[0.78rem] text-ink-2">
                    <span class="search-unit-badge">Bài {entry.unitNo}</span>
                    <span class="min-w-0 flex-1 truncate">{w.meaning || w.headingMeaning}</span>
                  </span>
                </span>
                <CornerDownLeft
                  size={15}
                  class="shrink-0 text-vermilion transition-opacity {i === activeIndex
                    ? 'opacity-100'
                    : 'opacity-0'}"
                />
              </button>
            {/each}
          </div>
        {/if}
      </div>

      <div
        class="flex items-center justify-between gap-3 border-t border-line-soft bg-surface-2/60 px-4 py-2.5 text-[11px] text-ink-3"
      >
        <span class="hidden items-center gap-1.5 sm:flex">
          <span class="kbd">↑</span>
          <span class="kbd">↓</span>
          chọn
          <span class="kbd ml-1.5">Enter</span>
          mở từ
        </span>
        <span class="sm:hidden">Chạm để mở từ</span>
        <span>
          Không dấu vẫn tìm được ·
          <b class="font-semibold text-ink-2">{totalWords} từ / {unitCount} bài</b>
        </span>
      </div>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
