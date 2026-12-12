<script lang="ts">
  import type { DesignItem } from '../messages';
  import { sampleStyleOf, sampleTextOf } from './design-look';

  type Props = { item: DesignItem; value: string };

  let { item, value }: Props = $props();
</script>

<span class="sample" data-kind={item.kind} data-testid="design-sample" style={sampleStyleOf(item, value)}>{sampleTextOf(item.kind)}</span>

<style>
  .sample {
    display: block;
    max-width: 100%;
    overflow: hidden;
    color: var(--ui-text);
    white-space: nowrap;
  }

  .sample[data-kind='colour'],
  .sample[data-kind='radius'],
  .sample[data-kind='shadow'],
  .sample[data-kind='spacing'] {
    height: 100%;
  }

  .sample[data-kind='radius'] {
    width: 56px;
    height: 56px;
    border: 2px solid var(--ui-text-3);
    border-bottom: 0;
    border-right: 0;
    background: var(--ui-input);
  }

  .sample[data-kind='shadow'] {
    width: 56px;
    height: 56px;
    border-radius: var(--ui-radius-md);
    background: var(--ui-panel);
  }

  .sample[data-kind='spacing'] {
    height: 16px;
    min-width: 2px;
    background: var(--ui-accent);
    border-radius: var(--ui-radius-xs);
  }

  .sample[data-kind='colour'] {
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-text) 12%, transparent);
  }
</style>
