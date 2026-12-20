<script lang="ts">
  import Feature from './Feature.svelte';
  import Visual from './Visual.svelte';
  import { VISUAL_EDITOR_PATH } from '../visual-editor';

  const POINTS = ['click and change text, colours and layout', 'every device side by side', 'talk: say it out loud'];
</script>

<Feature id="design" title="design your real app, not a copy." points={POINTS} link={{ href: VISUAL_EDITOR_PATH, label: 'see the visual editor' }}>
  {#snippet visual()}
    <Visual src="/img/editor/tablet.webp" alt="The Feega editor with the app shown on a tablet and the selected heading ready to change" width={2880} height={1800} />
    <Visual placeholder="talk: saying a change out loud" />
  {/snippet}
</Feature>
