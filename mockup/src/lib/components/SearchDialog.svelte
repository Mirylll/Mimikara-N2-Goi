<script lang="ts">
  import { Dialog } from 'bits-ui';
  import MiniSearch from 'minisearch';
  import { CornerDownLeft, RotateCcw, Search, X } from '@lucide/svelte';
  import { tick } from 'svelte';
  import type { SearchDoc } from '$lib/types';
  import { AVAILABLE_UNITS, AVAILABLE_WORDS } from '$lib/data/catalog.generated';
  import { loadUnit } from '$lib/data/load';
  import { loadSearchIndex } from '$lib/data/search';
  import { containsKanji, hasFurigana } from '$lib/furigana';
  import { normalizeText } from '$lib/utils';
  import FuriganaInline from './FuriganaInline.svelte';

  let {
    open = $bindable(false),
    onSelect,
  }: {
    open?: boolean;
    onSelect: (unitNo: string, no: string) => void;
  } = $props();

  const HEAD_FIELDS = ['kanji', 'kana', 'meaning', 'headingMeaning', 'extra'];
  const EXAMPLE_FIELDS = ['exampleVi', 'exampleJa'];
  const JAPANESE_RE = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;
  const MAX_HEAD_RESULTS = 30;
  const MAX_EXAMPLE_RESULTS = 10;

  type SearchEngine = {
    mini: MiniSearch<SearchDoc>;
    docs: SearchDoc[];
    docsByKey: Map<string, SearchDoc>;
    /** Cache chuỗi đã chuẩn hoá cho fallback tìm chuỗi con (chỉ dựng khi cần). */
    headHaystacks: Map<string, string>;
    exampleHaystacks: Map<string, string>;
  };

  function buildEngine(docs: SearchDoc[]): SearchEngine {
    const docsByKey = new Map<string, SearchDoc>();
    for (const doc of docs) {
      docsByKey.set(doc.id, doc);
    }

    const mini = new MiniSearch<SearchDoc>({
      idField: 'id',
      fields: [...HEAD_FIELDS, ...EXAMPLE_FIELDS],
      storeFields: ['unitNo', 'no'],
      processTerm: (term) => normalizeText(term),
      searchOptions: {
        prefix: true,
        fuzzy: (term) => (term.length >= 5 ? 0.15 : false),
        combineWith: 'AND',
        boost: {
          kanji: 3,
          kana: 3,
          meaning: 1.6,
          headingMeaning: 1.5,
          extra: 0.8,
          exampleVi: 0.4,
          exampleJa: 0.3,
        },
      },
    });
    mini.addAll(docs);

    return {
      mini,
      docs,
      docsByKey,
      headHaystacks: new Map(),
      exampleHaystacks: new Map(),
    };
  }

  function headHaystackOf(engine: SearchEngine, doc: SearchDoc): string {
    let haystack = engine.headHaystacks.get(doc.id);
    if (haystack === undefined) {
      haystack = normalizeText(
        `${doc.kanji} ${doc.kana} ${doc.meaning} ${doc.headingMeaning} ${doc.extra}`
      );
      engine.headHaystacks.set(doc.id, haystack);
    }
    return haystack;
  }

  function exampleHaystackOf(engine: SearchEngine, doc: SearchDoc): string {
    let haystack = engine.exampleHaystacks.get(doc.id);
    if (haystack === undefined) {
      haystack = normalizeText(`${doc.exampleVi} ${doc.exampleJa}`);
      engine.exampleHaystacks.set(doc.id, haystack);
    }
    return haystack;
  }

  function displayKanji(doc: SearchDoc): string {
    return doc.kanji && doc.kanji !== '—' && doc.kanji !== '-' ? doc.kanji : '';
  }

  /**
   * Truy vấn kanji/kana: tìm chuỗi con trực tiếp trong kanji & kana để `人` ra đủ
   * 人 / 人間 / 主人 / 他人... (MiniSearch chỉ khớp đầu token nên bỏ sót từ ghép).
   * Ưu tiên khớp chính xác > đầu từ > giữa từ.
   */
  function matchKanjiKana(engine: SearchEngine, raw: string): SearchDoc[] {
    const query = raw.trim();
    if (!query || !JAPANESE_RE.test(query)) return [];
    const isKanjiQuery = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/.test(query);
    const isKanaQuery = /[\u3040-\u30ff]/.test(query);
    const scored: { doc: SearchDoc; score: number }[] = [];

    for (const doc of engine.docs) {
      let score = 0;
      if (isKanjiQuery) {
        const kanji = displayKanji(doc);
        if (kanji === query) score = Math.max(score, 120);
        else if (kanji.startsWith(query)) score = Math.max(score, 90);
        else if (kanji.includes(query)) score = Math.max(score, 60);
      }
      if (isKanaQuery) {
        if (doc.kana === query) score = Math.max(score, 115);
        else if (doc.kana.startsWith(query)) score = Math.max(score, 85);
        else if (doc.kana.includes(query)) score = Math.max(score, 55);
      }
      if (score > 0) scored.push({ doc, score });
    }

    scored.sort(
      (a, b) =>
        b.score - a.score ||
        a.doc.unitNo.localeCompare(b.doc.unitNo) ||
        Number(a.doc.no) - Number(b.doc.no)
    );
    return scored.slice(0, MAX_HEAD_RESULTS).map((item) => item.doc);
  }

  /** Tìm trong đầu mục (kanji, kana, nghĩa, heading, nhóm mở rộng). */
  function searchHead(engine: SearchEngine, raw: string, normalized: string): SearchDoc[] {
    const direct = matchKanjiKana(engine, raw);
    if (direct.length > 0) return direct;

    const options = {
      fields: HEAD_FIELDS,
      prefix: normalized.length >= 2,
      fuzzy: (term: string) => (term.length >= 5 ? 0.15 : false),
      combineWith: 'AND' as const,
      boost: { kanji: 3, kana: 3, meaning: 1.6, headingMeaning: 1.5, extra: 0.8 },
    };
    let hits = engine.mini.search(normalized, options);
    if (hits.length === 0) {
      hits = engine.mini.search(normalized, {
        ...options,
        combineWith: 'OR',
        fuzzy: 0.25,
      });
    }

    const docs: SearchDoc[] = [];
    const seen = new Set<string>();
    for (const hit of hits) {
      const id = String(hit.id);
      if (seen.has(id)) continue;
      const doc = engine.docsByKey.get(id);
      if (!doc) continue;
      seen.add(id);
      docs.push(doc);
      if (docs.length >= MAX_HEAD_RESULTS) break;
    }
    if (docs.length > 0) return docs;

    for (const doc of engine.docs) {
      if (headHaystackOf(engine, doc).includes(normalized)) {
        docs.push(doc);
        if (docs.length >= MAX_HEAD_RESULTS) break;
      }
    }
    return docs;
  }

  /** Fallback: chỉ chạy khi đầu mục không có kết quả, tìm trong câu ví dụ. */
  function searchExamples(engine: SearchEngine, normalized: string): SearchDoc[] {
    const options = {
      fields: EXAMPLE_FIELDS,
      prefix: true,
      fuzzy: (term: string) => (term.length >= 5 ? 0.15 : false),
      combineWith: 'AND' as const,
      boost: { exampleVi: 1, exampleJa: 1 },
    };
    let hits = engine.mini.search(normalized, options);
    if (hits.length === 0) {
      hits = engine.mini.search(normalized, {
        ...options,
        combineWith: 'OR',
        fuzzy: 0.25,
      });
    }

    const docs: SearchDoc[] = [];
    const seen = new Set<string>();
    for (const hit of hits) {
      const id = String(hit.id);
      if (seen.has(id)) continue;
      const doc = engine.docsByKey.get(id);
      if (!doc) continue;
      seen.add(id);
      docs.push(doc);
      if (docs.length >= MAX_EXAMPLE_RESULTS) break;
    }
    if (docs.length > 0) return docs;

    for (const doc of engine.docs) {
      if (exampleHaystackOf(engine, doc).includes(normalized)) {
        docs.push(doc);
        if (docs.length >= MAX_EXAMPLE_RESULTS) break;
      }
    }
    return docs;
  }

  let engine = $state.raw<SearchEngine | null>(null);
  let engineLoading = $state(false);
  let engineError = $state<string | null>(null);
  let query = $state('');
  let inputValue = $state('');
  let activeIndex = $state(0);
  let inputEl = $state<HTMLInputElement | null>(null);
  let pending = $state<{ unitNo: string; no: string } | null>(null);
  let debounceTimer: ReturnType<typeof setTimeout> | undefined;
  const SEARCH_DEBOUNCE_MS = 70;

  const suggestions = ['binh thuong', 'cuoc doi', 'kho khan', '人生', 'じんせい', 'that thuong'];
  const trimmed = $derived(query.trim());
  const totalWords = AVAILABLE_WORDS;
  const unitCount = AVAILABLE_UNITS.length;

  async function fetchSearchIndex() {
    engineLoading = true;
    engineError = null;
    try {
      engine = buildEngine(await loadSearchIndex());
    } catch {
      engineError = 'Không tải được dữ liệu tìm kiếm. Kiểm tra kết nối rồi thử lại.';
    } finally {
      engineLoading = false;
    }
  }

  function retrySearchIndex() {
    if (engineLoading) return;
    engineError = null;
    void fetchSearchIndex();
  }

  $effect(() => {
    if (!open || engine || engineLoading || engineError) return;
    void fetchSearchIndex();
  });

  const searchState = $derived.by(() => {
    const q = trimmed;
    const eng = engine;
    if (!q || !eng) return { head: [] as SearchDoc[], examples: [] as SearchDoc[] };
    const normalized = normalizeText(q).trim();
    if (!normalized) return { head: [] as SearchDoc[], examples: [] as SearchDoc[] };

    const head = searchHead(eng, q, normalized);
    if (head.length > 0) return { head, examples: [] as SearchDoc[] };
    // Tách riêng kết quả khớp trong câu ví dụ để `人` không lẫn các từ chỉ
    // tình cờ có chữ 人 trong ví dụ (ví dụ 例える với 「人生は…」).
    const examples = searchExamples(eng, normalized);
    return { head: [] as SearchDoc[], examples };
  });

  const headResults = $derived(searchState.head);
  const exampleResults = $derived(searchState.examples);
  const isExampleOnly = $derived(headResults.length === 0 && exampleResults.length > 0);
  const results = $derived(isExampleOnly ? exampleResults : headResults);

  function cancelDebounce() {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = undefined;
    }
  }

  $effect(() => {
    if (open) {
      cancelDebounce();
      query = '';
      inputValue = '';
      activeIndex = 0;
      tick().then(() => inputEl?.focus());
    }
  });

  $effect(() => () => cancelDebounce());

  function clearQuery() {
    cancelDebounce();
    query = '';
    inputValue = '';
    activeIndex = 0;
    tick().then(() => inputEl?.focus());
  }

  function applySuggestion(value: string) {
    cancelDebounce();
    query = value;
    inputValue = value;
    activeIndex = 0;
    tick().then(() => inputEl?.focus());
  }

  function onInput(event: Event) {
    const value = (event.currentTarget as HTMLInputElement).value;
    inputValue = value;
    activeIndex = 0;
    cancelDebounce();
    // Gõ nhanh không chạy lại MiniSearch + render kết quả ở từng phím.
    debounceTimer = setTimeout(() => {
      debounceTimer = undefined;
      query = value;
    }, SEARCH_DEBOUNCE_MS);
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
      if (debounceTimer) {
        cancelDebounce();
        query = inputValue;
        tick().then(() => {
          const chosen = results[activeIndex];
          if (chosen) select(chosen.unitNo, chosen.no);
        });
        return;
      }
      const chosen = results[activeIndex];
      if (chosen) select(chosen.unitNo, chosen.no);
    }
  }

  function select(unitNo: string, no: string) {
    void loadUnit(fetch, unitNo).catch(() => {});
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
          value={inputValue}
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
        {#if inputValue}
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
              Gõ tiếng Việt không dấu, kanji hoặc kana. Ưu tiên khớp từ vựng; nếu không có mới tìm
              trong câu ví dụ.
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
        {:else if engineError}
          <div class="px-4 py-10 text-center">
            <p class="font-display text-[1rem] font-semibold text-ink">Chưa tải được dữ liệu tìm kiếm</p>
            <p class="mx-auto mt-1.5 max-w-[36ch] text-[0.8rem] leading-relaxed text-ink-3">
              {engineError}
            </p>
            <button type="button" class="search-chip mt-4" onclick={retrySearchIndex}>
              <RotateCcw size={12} />
              Thử lại
            </button>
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
            <span>{isExampleOnly ? 'Khớp trong ví dụ' : 'Kết quả phù hợp'}</span>
            <span>{results.length} từ</span>
          </div>
          {#if isExampleOnly}
            <p class="px-3 pb-2 text-[0.75rem] leading-relaxed text-ink-3">
              Không có từ nào khớp đầu mục. Đây là các từ có câu ví dụ chứa “{trimmed}”.
            </p>
          {/if}
          <div role="listbox" aria-label="Kết quả tìm kiếm" class="space-y-0.5">
            {#each results as doc, i (doc.id)}
              {@const docHasKanji = Boolean(doc.kanji) && doc.kanji !== '—' && doc.kanji !== '-' && containsKanji(doc.kanji)}
              {@const docRuby = docHasKanji && hasFurigana(doc.kanji, doc.kana)}
              <button
                type="button"
                id={`search-opt-${i}`}
                role="option"
                aria-selected={i === activeIndex}
                tabindex="-1"
                class="search-result"
                data-active={i === activeIndex ? 'true' : 'false'}
                onclick={() => select(doc.unitNo, doc.no)}
                onmouseenter={() => {
                  activeIndex = i;
                  void loadUnit(fetch, doc.unitNo).catch(() => {});
                }}
              >
                <span class="search-result-no">{String(doc.no).padStart(2, '0')}</span>
                <span class="min-w-0 flex-1">
                  <span class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span
                      class="search-result-word font-jp-serif text-[1.05rem] font-bold leading-tight text-ink"
                      lang="ja"
                    >
                      {#if docRuby}
                        <FuriganaInline ja={doc.kanji} kana={doc.kana} />
                      {:else}
                        {docHasKanji ? doc.kanji : doc.kana}
                      {/if}
                    </span>
                    {#if docHasKanji && !docRuby}
                      <span class="font-jp-sans text-[0.72rem] text-indigo" lang="ja">{doc.kana}</span>
                    {/if}
                  </span>
                  <span class="mt-0.5 flex items-center gap-1.5 text-[0.78rem] text-ink-2">
                    <span class="search-unit-badge">Bài {doc.unitNo}</span>
                    <span class="min-w-0 flex-1 truncate">{doc.meaning || doc.headingMeaning}</span>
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
