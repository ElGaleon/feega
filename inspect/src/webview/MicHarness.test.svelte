<script lang="ts">
  import type { HostMessage } from '../messages';
  import MicButton from './MicButton.svelte';

  let { tohost, start = '' }: { tohost: (message: HostMessage) => void; start?: string } = $props();
  let text = $state(start);
</script>

<textarea data-testid="ai-input" bind:value={text}></textarea>
<MicButton bind:text {tohost} />
