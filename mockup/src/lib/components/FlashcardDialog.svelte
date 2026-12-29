<script lang="ts">
  import { tick, untrack } from 'svelte';
  import {
    ArrowLeft,
    ArrowLeftRight,
    ArrowRight,
    Check,
    GalleryVerticalEnd,
    RotateCcw,
    Shuffle,
    X,
  } from '@lucide/svelte';
  import type { Example, Unit, Word } from '$lib/types';
  import { containsKanji, getFuriganaTokens, hasFurigana } from '$lib/furigana';
  import { lockBodyScroll } from '$lib/scroll-lock';
  import { refreshFlashProgress } from '$lib/state.svelte';
  import FuriganaInline from './FuriganaInline.svelte';

  let {
    open = $bindable(false),
    unit,
  }: {
    open?: boolean;
    unit: Unit;
  } = $props();

  type Direction = 'jp-vi' | 'vi-jp';
  type Filter = 'all' | 'unlearned';

  const DIR_KEY = 'mk-flash-dir';

  let known = $state<string[]>([]);
  let deck = $state<Word[]>([]);
  /** Các từ đã từng bị đánh “Chưa nhớ” trong lượt này — chỉ xếp lại cuối hàng đợi một lần. */
  let requeued = $state<Set<string>>(new Set());
  let index = $state(0);
  let flipped = $state(false);
  let finished = $state(false);
  let filter = $state<Filter>('all');
  let direction = $state<Direction>('jp-vi');

  let panelEl = $state<HTMLDivElement | null>(null);
  let cardEl = $state<HTMLButtonElement | null>(null);
  let opener: HTMLElement | null = null;
  let swipeStart: { x: number; y: number; pointerId: number } | null = null;
  let suppressCardClick = false;

  const knownSet = $derived(new Set(known));
  const knownCount = $derived(unit.words.filter((w) => knownSet.has(w.no)).length);
  const current = $derived(finished ? null : (deck[index] ?? null));
  const currentKnown = $derived(current ? knownSet.has(current.no) : false);
  const progressPct = $derived(
    deck.length ? Math.min(100, ((index + 1) / deck.length) * 100) : 0
  );

  const hasKanji = $derived(
    Boolean(current?.kanji) &&
      current?.kanji !== '—' &&
      current?.kanji !== '-' &&
      containsKanji(current?.kanji ?? '')
  );
  const jaWord = $derived.by(() => {
    if (!current) return '';
    return hasKanji ? current.kanji : current.kana;
  });
  const wordTokens = $derived(current ? getFuriganaTokens(jaWord, current.kana) : null);
  const meaning = $derived(current ? current.meaning || current.headingMeaning : '');
  const example = $derived<Example | null>(current ? firstExample(current) : null);
  const exampleHasRuby = $derived(example ? hasFurigana(example.ja, example.kana) : false);
  const displayNo = $derived(current ? String(current.no).padStart(2, '0') : '');
  const cardAriaLabel = $derived.by(() => {
    if (!current) return 'Thẻ flashcard';
    if (direction === 'jp-vi') {
      return flipped
        ? `Mặt sau: ${jaWord} — ${meaning}. Nhấn để lật lại`
        : `Mặt trước: ${jaWord}. Nhấn để lật thẻ`;
    }
    return flipped
      ? `Mặt sau: ${meaning} — ${jaWord}. Nhấn để lật lại`
      : `Mặt trước: ${meaning}. Nhấn để lật thẻ`;
  });

  // Bỏ bản trùng (thẻ được xếp lại cuối hàng đợi khi “Chưa nhớ”) khỏi thống kê tổng kết.
  const uniqueDeck = $derived([...new Map(deck.map((w) => [w.no, w])).values()]);
  const knownInDeck = $derived(uniqueDeck.filter((w) => knownSet.has(w.no)).length);
  const remainingInDeck = $derived(uniqueDeck.length - knownInDeck);

  function firstExample(word: Word): Example | null {
    for (const sense of word.senses) {
      if (sense.examples.length) return sense.examples[0];
    }
    return null;
  }

  function readKnown() {
    try {
      const raw = localStorage.getItem(`mk-flash-${unit.no}`);
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      known = Array.isArray(parsed)
        ? parsed.filter((item): item is string => typeof item === 'string')
        : [];
    } catch {
      known = [];
    }
  }

  function persistKnown() {
    try {
      localStorage.setItem(`mk-flash-${unit.no}`, JSON.stringify(known));
    } catch {
      /* bỏ qua khi trình duyệt chặn localStorage */
    }
    refreshFlashProgress(unit.no);
  }

  function readDirection(): Direction {
    try {
      return localStorage.getItem(DIR_KEY) === 'vi-jp' ? 'vi-jp' : 'jp-vi';
    } catch {
      return 'jp-vi';
    }
  }

  function makeDeck(nextFilter: Filter, nextKnown = known): Word[] {
    if (nextFilter === 'unlearned') {
      const set = new Set(nextKnown);
      return unit.words.filter((word) => !set.has(word.no));
    }
    return [...unit.words];
  }

  function focusCard() {
    tick().then(() => (cardEl ?? panelEl)?.focus());
  }

  function setFilter(next: Filter) {
    filter = next;
    deck = makeDeck(next);
    requeued = new Set();
    index = 0;
    flipped = false;
    finished = false;
    focusCard();
  }

  function toggleDirection() {
    direction = direction === 'jp-vi' ? 'vi-jp' : 'jp-vi';
    flipped = false;
    try {
      localStorage.setItem(DIR_KEY, direction);
    } catch {
      /* bỏ qua */
    }
    // Trả focus về thẻ để Space tiếp tục lật thẻ thay vì bấm lại nút đổi chiều.
    focusCard();
  }

  function shuffleDeck() {
    if (deck.length < 2) return;
    const next = [...deck];
    for (let i = next.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [next[i], next[j]] = [next[j], next[i]];
    }
    deck = next;
    requeued = new Set();
    index = 0;
    flipped = false;
    finished = false;
    focusCard();
  }

  function resetProgress() {
    known = [];
    persistKnown();
    filter = 'all';
    deck = makeDeck('all', []);
    requeued = new Set();
    index = 0;
    flipped = false;
    finished = false;
    focusCard();
  }

  function flip() {
    if (!current) return;
    flipped = !flipped;
  }

  function onCardClick() {
    if (suppressCardClick) {
      suppressCardClick = false;
      return;
    }
    flip();
  }

  function onCardPointerDown(event: PointerEvent) {
    if (event.pointerType === 'mouse') return;
    swipeStart = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
    suppressCardClick = false;
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
  }

  function onCardPointerUp(event: PointerEvent) {
    if (!swipeStart || swipeStart.pointerId !== event.pointerId) return;
    const dx = event.clientX - swipeStart.x;
    const dy = event.clientY - swipeStart.y;
    swipeStart = null;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    suppressCardClick = true;
    if (dx < 0) goNext();
    else goPrev();
  }

  function onCardPointerCancel() {
    swipeStart = null;
  }

  function goPrev() {
    if (!deck.length) return;
    if (finished) {
      finished = false;
      index = deck.length - 1;
    } else if (index > 0) {
      index -= 1;
    } else {
      return;
    }
    flipped = false;
    focusCard();
  }

  function goNext() {
    if (!deck.length) return;
    if (finished) return;
    if (index < deck.length - 1) {
      index += 1;
      flipped = false;
      focusCard();
    } else {
      finished = true;
      focusCard();
    }
  }

  function rate(remembered: boolean) {
    if (!current) return;
    const no = current.no;
    if (remembered) {
      if (!known.includes(no)) {
        known = [...known, no];
        persistKnown();
      }
    } else if (known.includes(no)) {
      known = known.filter((item) => item !== no);
      persistKnown();
    }

    // “Chưa nhớ”: xếp thẻ về cuối hàng đợi (mỗi từ chỉ xếp lại một lần mỗi lượt)
    // để ôn lại ngay trong cùng lượt học mà không lặp vô hạn.
    if (!remembered && current && !requeued.has(no)) {
      const nextRequeued = new Set(requeued);
      nextRequeued.add(no);
      requeued = nextRequeued;
      deck = [...deck, current];
    }

    flipped = false;
    if (index >= deck.length - 1) {
      finished = true;
      focusCard();
    } else {
      index += 1;
      focusCard();
    }
  }

  function studyUnlearned() {
    setFilter('unlearned');
  }

  function restartDeck() {
    if (!deck.length) {
      setFilter('all');
      return;
    }
    deck = [...uniqueDeck];
    requeued = new Set();
    index = 0;
    flipped = false;
    finished = false;
    focusCard();
  }

  function close() {
    open = false;
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }

    if (event.key === 'Tab') {
      const root = panelEl;
      if (!root) return;
      const focusables = Array.from(
        root.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.getClientRects().length > 0);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
      return;
    }

    if (event.ctrlKey || event.metaKey || event.altKey) return;

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goPrev();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      goNext();
    } else if (flipped && event.key === '1') {
      event.preventDefault();
      rate(false);
    } else if (flipped && event.key === '2') {
      event.preventDefault();
      rate(true);
    }
  }

  $effect(() => {
    if (open) {
      untrack(() => {
        const trigger = document.activeElement;
        opener = trigger instanceof HTMLElement ? trigger : null;

        readKnown();
        refreshFlashProgress(unit.no);
        direction = readDirection();
        filter = 'all';
        deck = makeDeck('all', known);
        requeued = new Set();
        index = 0;
        flipped = false;
        finished = false;
        focusCard();
      });
    } else if (opener) {
      const trigger = opener;
      opener = null;
      trigger.focus();
    }
  });

  $effect(() => {
    if (!open) return;
    return lockBodyScroll();
  });
</script>

{#if open}
  <div
    class="flash-panel"
    role="dialog"
    aria-modal="true"
    aria-labelledby="flash-title"
    tabindex="-1"
    bind:this={panelEl}
    onkeydown={handleKeydown}
  >
    <div class="flash-shell">
      <header class="flash-top">
        <div class="flex min-w-0 items-center gap-3">
          <span class="flash-icon" aria-hidden="true">
            <GalleryVerticalEnd size={19} strokeWidth={2} />
          </span>
          <div class="min-w-0">
            <h2 id="flash-title" class="flash-title">Flashcard · Bài {unit.no}</h2>
            <p class="flash-subtitle">
              {unit.nameVi} · Đã thuộc {knownCount}/{unit.words.length} từ
            </p>
          </div>
        </div>
        <button type="button" class="icon-btn h-9 min-w-9 px-0" aria-label="Đóng flashcard" onclick={close}>
          <X size={18} />
        </button>
      </header>

      <div class="flash-toolbar">
        <div class="flash-seg" role="group" aria-label="Lọc thẻ">
          <button
            type="button"
            aria-pressed={filter === 'all'}
            onclick={() => setFilter('all')}
          >
            Tất cả <span>{unit.words.length}</span>
          </button>
          <button
            type="button"
            aria-pressed={filter === 'unlearned'}
            onclick={() => setFilter('unlearned')}
          >
            Chưa thuộc <span>{unit.words.length - knownCount}</span>
          </button>
        </div>

        <div class="flash-tools">
          <button
            type="button"
            class="flash-tool"
            onclick={toggleDirection}
            title="Đổi chiều thẻ"
          >
            <ArrowLeftRight size={14} />
            {direction === 'jp-vi' ? 'Nhật → Việt' : 'Việt → Nhật'}
          </button>
          <button type="button" class="flash-tool" onclick={shuffleDeck} disabled={deck.length < 2}>
            <Shuffle size={14} />
            Xáo trộn
          </button>
          <button
            type="button"
            class="flash-tool"
            onclick={resetProgress}
            title="Xoá tiến độ đã thuộc của bài này"
          >
            <RotateCcw size={14} />
            Đặt lại
          </button>
        </div>
      </div>

      {#if deck.length === 0}
        <div class="flash-summary">
          <div class="flash-summary-icon" aria-hidden="true">
            <Check size={28} strokeWidth={2.2} />
          </div>
          <p class="flash-kicker">Tuyệt vời</p>
          <h2 class="flash-summary-title">
            {filter === 'unlearned'
              ? `Bạn đã thuộc hết ${unit.words.length} từ của bài này`
              : 'Bài này chưa có từ vựng'}
          </h2>
          <p class="flash-summary-text">
            {filter === 'unlearned'
              ? 'Không còn thẻ nào chưa thuộc trong bài. Bạn có thể xem lại toàn bộ thẻ hoặc đặt lại tiến độ để ôn từ đầu.'
              : 'Hãy quay lại sau khi dữ liệu bài học được cập nhật.'}
          </p>
          <div class="flash-summary-actions">
            {#if filter === 'unlearned'}
              <button type="button" class="btn-ghost" onclick={() => setFilter('all')}>
                Xem tất cả thẻ
              </button>
            {/if}
            {#if knownCount > 0}
              <button type="button" class="btn-ghost" onclick={resetProgress}>
                <RotateCcw size={15} />
                Đặt lại tiến độ
              </button>
            {/if}
            <button type="button" class="btn-ghost" onclick={close}>Đóng</button>
          </div>
        </div>
      {:else if finished}
        <div class="flash-summary">
          <div class="flash-summary-icon" aria-hidden="true">
            <Check size={28} strokeWidth={2.2} />
          </div>
          <p class="flash-kicker">Hoàn thành lượt ôn</p>
          <h2 class="flash-summary-title">Đã xem hết {uniqueDeck.length} thẻ</h2>
          <p class="flash-summary-text">
            Đã thuộc {knownInDeck}/{uniqueDeck.length} thẻ trong bộ này · Tổng cộng {knownCount}/{unit.words.length}
            từ của Bài {unit.no}.
          </p>
          <div class="flash-summary-actions">
            {#if remainingInDeck > 0}
              <button type="button" class="btn-primary" onclick={studyUnlearned}>
                <RotateCcw size={15} />
                Ôn {remainingInDeck} từ chưa thuộc
              </button>
            {/if}
            <button type="button" class="btn-ghost" onclick={restartDeck}>Học lại từ đầu</button>
            <button type="button" class="btn-ghost" onclick={close}>Đóng</button>
          </div>
        </div>
      {:else if current}
        <div class="flash-progress-wrap">
          <div class="flash-progress-meta">
            <span>Thẻ <b>{index + 1}</b> / {deck.length}</span>
            <span>{Math.round(progressPct)}%</span>
          </div>
          <div
            class="flash-progress"
            role="progressbar"
            aria-label="Tiến độ bộ thẻ"
            aria-valuemin="1"
            aria-valuemax={deck.length}
            aria-valuenow={index + 1}
          >
            <div class="flash-progress-bar" style={`transform: scaleX(${progressPct / 100})`}></div>
          </div>
        </div>

        <div class="flash-stage-wrap">
          <button
            bind:this={cardEl}
            type="button"
            class="flashcard-stage"
            class:is-flipped={flipped}
            onclick={onCardClick}
            onpointerdown={onCardPointerDown}
            onpointerup={onCardPointerUp}
            onpointercancel={onCardPointerCancel}
            aria-label={cardAriaLabel}
          >
            <span class="flashcard-inner">
              <span class="flash-face flash-front" aria-hidden="true">
                <span class="flash-face-top">
                  <span class="flash-no">#{displayNo}</span>
                  <span>{direction === 'jp-vi' ? 'Nhật → Việt' : 'Việt → Nhật'}</span>
                </span>
                <span class="flash-face-body">
                  {#if direction === 'jp-vi'}
                    <span class="flash-word-ja" class:has-ruby={Boolean(wordTokens)} lang="ja">
                      {#if wordTokens}
                        <FuriganaInline ja={jaWord} kana={current.kana} />
                      {:else}
                        {jaWord}
                      {/if}
                    </span>
                    {#if hasKanji && !wordTokens}
                      <span class="flash-word-kana" lang="ja">{current.kana}</span>
                    {/if}
                  {:else}
                    <span class="flash-word-meaning">{meaning}</span>
                  {/if}
                </span>
                <span class="flash-face-hint">Nhấn để lật thẻ</span>
              </span>

              <span class="flash-face flash-back" aria-hidden="true">
                <span class="flash-face-top">
                  <span class="flash-no">#{displayNo}</span>
                  <span class="flash-known-badge" data-known={currentKnown ? 'true' : 'false'}>
                    {currentKnown ? 'Đã thuộc' : 'Chưa thuộc'}
                  </span>
                </span>
                <span class="flash-face-body flash-back-body">
                  {#if direction === 'vi-jp'}
                    <span class="flash-back-word">
                      <span class="flash-word-ja" class:has-ruby={Boolean(wordTokens)} lang="ja">
                        {#if wordTokens}
                          <FuriganaInline ja={jaWord} kana={current.kana} />
                        {:else}
                          {jaWord}
                        {/if}
                      </span>
                      {#if hasKanji && !wordTokens}
                        <span class="flash-word-kana" lang="ja">{current.kana}</span>
                      {/if}
                    </span>
                  {:else}
                    <span class="flash-back-label">Nghĩa</span>
                    <span class="flash-word-meaning">{meaning}</span>
                  {/if}
                  {#if example}
                    <span class="flash-example">
                      <span class="flash-example-ja" lang="ja">
                        <FuriganaInline ja={example.ja} kana={example.kana} />
                      </span>
                      {#if example.kana && !exampleHasRuby}
                        <span class="flash-example-kana" lang="ja">{example.kana}</span>
                      {/if}
                      {#if example.vi}
                        <span class="flash-example-vi">
                          <span aria-hidden="true">→</span>{example.vi}
                        </span>
                      {/if}
                    </span>
                  {/if}
                </span>
                <span class="flash-face-hint">Nhấn để lật lại</span>
              </span>
            </span>
          </button>
        </div>

        <div class="flash-controls">
          <div class="flash-nav">
            <button
              type="button"
              class="flash-nav-btn"
              onclick={goPrev}
              disabled={index === 0}
              aria-label="Thẻ trước"
            >
              <ArrowLeft size={17} />
            </button>
            <button type="button" class="btn-primary flash-flip-btn" onclick={flip}>
              {flipped ? 'Lật lại' : 'Lật thẻ'}
            </button>
            <button
              type="button"
              class="flash-nav-btn"
              onclick={goNext}
              disabled={index >= deck.length - 1}
              aria-label="Thẻ sau"
            >
              <ArrowRight size={17} />
            </button>
          </div>

          {#if flipped}
            <div class="flash-rate">
              <button
                type="button"
                class="flash-rate-btn flash-rate-no"
                onclick={() => rate(false)}
              >
                <X size={16} />
                Chưa nhớ
                <span class="kbd hidden sm:inline-flex">1</span>
              </button>
              <button
                type="button"
                class="flash-rate-btn flash-rate-yes"
                onclick={() => rate(true)}
              >
                <Check size={16} />
                Đã nhớ
                <span class="kbd hidden sm:inline-flex">2</span>
              </button>
            </div>
          {:else}
            <p class="flash-tip">
              Nhấn <span class="kbd">Space</span> để lật thẻ
              <span class="hidden sm:inline">
                · <span class="kbd">←</span> <span class="kbd">→</span> chuyển thẻ
              </span>
              <span class="sm:hidden"> · Vuốt ngang để chuyển thẻ</span>
              · <span class="kbd">Esc</span> đóng
            </p>
          {/if}
        </div>
      {/if}
    </div>
  </div>
{/if}
