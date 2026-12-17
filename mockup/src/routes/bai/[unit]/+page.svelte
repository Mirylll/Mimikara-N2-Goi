<script lang="ts">
  import UnitView from '$lib/components/UnitView.svelte';

  let { data } = $props();
</script>

<UnitView unit={data.unit} />
