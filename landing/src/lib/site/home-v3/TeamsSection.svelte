<script lang="ts">
  import Feature from './Feature.svelte';
  import Visual from './Visual.svelte';

  const POINTS = ['designers, PMs and clients on the same app', 'live presence, see who is where', 'team machines', 'Studios for clients'];
</script>

<Feature id="teams" title="everyone on the same app." points={POINTS}>
  {#snippet visual()}
    <Visual src="/img/features/collab-people.webp" alt="A live link showing who is here, with editors and viewers" width={730} height={630} />
    <Visual placeholder="Studios: a client editing their site" />
  {/snippet}
</Feature>
