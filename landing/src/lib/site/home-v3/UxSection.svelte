<script lang="ts">
  import Feature from './Feature.svelte';
  import Visual from './Visual.svelte';

  const POINTS = ['a flow map of every screen', 'simulated users try your app', 'overview with the problems found'];
</script>

<Feature id="ux" title="see where people get stuck." points={POINTS}>
  {#snippet visual()}
    <Visual src="/site/hero/flows.webp" alt="The Feega flow map with every page of a site and the paths between them" width={2560} height={1680} />
    <Visual src="/site/hero/personas.webp" alt="Simulated users with their goals, patience and device" width={2560} height={1680} />
    <Visual placeholder="overview with the problems found" />
  {/snippet}
</Feature>
