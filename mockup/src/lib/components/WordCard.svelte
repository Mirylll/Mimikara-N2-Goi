<script lang="ts">
  import type { Word } from '$lib/types';
  import { containsKanji, getFuriganaTokens, hasFurigana } from '$lib/furigana';
  import { splitTopLevelCommas } from '$lib/utils';
  import FuriganaInline from './FuriganaInline.svelte';

  let {
    word,
    index,
    flashing = false,
  }: {
    word: Word;
    index: number;
    flashing?: boolean;
  } = $props();

  const hasKanji = $derived(
    Boolean(word.kanji) && word.kanji !== '—' && word.kanji !== '-' && containsKanji(word.kanji)
  );
  const displayJa = $derived(hasKanji ? word.kanji : word.kana);
  const wordTokens = $derived(getFuriganaTokens(displayJa, word.kana));
  const displayNo = $derived(String(word.no).padStart(2, '0'));
  const meaning = $derived(word.meaning || word.headingMeaning);

  // Ước lượng chiều cao thẻ để content-visibility có intrinsic size sát thực tế hơn,
  // giảm lệch vị trí và công việc layout khi thẻ lần đầu vào viewport.
  // Giá trị mặc định dùng cho màn rộng; CSS container query chọn công thức hẹp hơn
  // (chữ xuống dòng nhiều hơn) theo bề rộng thực của danh sách.
  const counts = $derived.by(() => {
    const exampleCount = word.senses.reduce((sum, sense) => sum + sense.examples.length, 0);
    const senseHeaders = word.senses.filter((sense) => sense.label || sense.note).length;
    return { exampleCount, senseHeaders, expandCount: word.expand.length };
  });
  const cardEstimate = $derived(
    185 + counts.exampleCount * 105 + counts.senseHeaders * 25 + counts.expandCount * 35
  );
</script>

<div class={index < 8 ? 'reveal' : undefined} style={index < 8 ? `--i: ${index}` : undefined}>
  <article
    id={`word-${word.no}`}
    class="word-card"
    style={`--card-estimate: ${cardEstimate}px; --est-ex: ${counts.exampleCount}; --est-sh: ${counts.senseHeaders}; --est-exp: ${counts.expandCount}`}
    data-flash={flashing ? 'true' : 'false'}
    aria-labelledby={`word-title-${word.no}`}
  >
  <div class="flex gap-3.5 sm:gap-4">
    <div class="flex w-6 shrink-0 flex-col items-center sm:w-7">
      <span class="word-index">{displayNo}</span>
      <span class="index-rule"></span>
    </div>

    <div class="min-w-0 flex-1">
      <h3 id={`word-title-${word.no}`} class="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <span
          class="word-kanji text-[1.75rem] sm:text-[1.95rem]"
          class:has-ruby={Boolean(wordTokens)}
          lang="ja"
        >
          {#if wordTokens}
            <FuriganaInline ja={displayJa} kana={word.kana} />
          {:else}
            {displayJa}
          {/if}
        </span>
        {#if hasKanji && !wordTokens}
          <span class="word-kana text-[0.86rem]" lang="ja">{word.kana}</span>
        {/if}
      </h3>

      {#if meaning}
        <p class="mt-1.5 text-[0.88rem] font-medium leading-relaxed text-ink-2">{meaning}</p>
      {/if}

      {#if word.senses.length}
        <div class="mt-4 space-y-4">
          {#each word.senses as sense}
            <section>
              {#if sense.label || sense.note}
                <h4 class="sense-title">
                  <span class="min-w-0">
                    {sense.label}
                    {#if sense.note}
                      <span class="ml-1.5 font-normal text-ink-3">{sense.note}</span>
                    {/if}
                  </span>
                </h4>
              {/if}

              {#if sense.examples.length}
                <ol class="examples-list">
                  {#each sense.examples as ex, ei}
                    {@const exHasRuby = hasFurigana(ex.ja, ex.kana)}
                    <li class="example-item flex gap-2.5">
                      <span class="ex-no" aria-hidden="true">{ei + 1}</span>
                      <div class="min-w-0 flex-1">
                        <p class="ex-ja" lang="ja"><FuriganaInline ja={ex.ja} kana={ex.kana} /></p>
                        {#if ex.kana && !exHasRuby}
                          <p class="ex-kana" lang="ja">{ex.kana}</p>
                        {/if}
                        {#if ex.vi}
                          <p class="ex-vi"><span class="ex-arrow" aria-hidden="true">→</span>{ex.vi}</p>
                        {/if}
                      </div>
                    </li>
                  {/each}
                </ol>
              {/if}
            </section>
          {/each}
        </div>
      {/if}

      {#if word.expand.length}
        <div class="expand-box">
          <div class="expand-heading">
            <span class="inline-block h-1.5 w-1.5 rounded-full bg-vermilion"></span>
            Mở rộng
          </div>
          <div class="flex flex-wrap gap-1.5">
            {#each word.expand as item}
              <div class="pill" data-type={item.type}>
                <span class="pill-key" lang="ja">{item.type}</span>
                <span class="pill-label whitespace-nowrap">{item.label}</span>
                <span class="min-w-0">
                  {#each splitTopLevelCommas(item.content) as part, pi}{#if pi > 0}<span class="expand-sep" aria-hidden="true"> · </span>{/if}{part}{/each}
                </span>
              </div>
            {/each}
          </div>
        </div>
      {/if}
    </div>
  </div>
  </article>
</div>
