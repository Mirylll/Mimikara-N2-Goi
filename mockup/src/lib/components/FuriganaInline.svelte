<script lang="ts">
  import { getFuriganaTokens } from '$lib/furigana';
  import { parseInline } from '$lib/utils';

  let { ja, kana = '' }: { ja: string; kana?: string } = $props();

  const tokens = $derived(getFuriganaTokens(ja, kana));
</script>

{#if tokens}{#each tokens as token, i (i)}{#if token.type === 'ruby'}{#if token.strong}<strong><ruby>{token.base}<rt>{token.rt}</rt></ruby></strong>{:else}<ruby>{token.base}<rt>{token.rt}</rt></ruby>{/if}{:else if token.strong}<strong>{token.text}</strong>{:else}{token.text}{/if}{/each}{:else}{#each parseInline(ja) as seg, i (i)}{#if seg.strong}<strong>{seg.text}</strong>{:else}{seg.text}{/if}{/each}{/if}
