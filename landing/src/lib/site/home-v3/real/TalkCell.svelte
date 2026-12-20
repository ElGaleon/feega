<script lang="ts">
  import { onMount, type Component } from 'svelte';
  import Ui from './Ui.svelte';
  import Backdrop from '../Backdrop.svelte';
  import { Scene } from '../../home/dither';

  const SENTENCE = 'make the button bigger and blue'.split(' ');
  const WORD_MS = 520;
  const HOLD_MS = 1800;

  let Talk = $state.raw<Component<any> | null>(null);

  onMount(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;

    (async () => {
      const [{ dictation }, { talk }, { live, clearLive }, { DictationState, TalkState }, button] = await Promise.all([
        import('../../../../../../inspect/src/webview/dictation.svelte'),
        import('../../../../../../inspect/src/webview/talk.svelte'),
        import('../../../../../../inspect/src/webview/live-text.svelte'),
        import('../../../../../../inspect/src/messages'),
        import('../../../../../../inspect/src/webview/TalkButton.svelte')
      ]);

      dictation.state = DictationState.Ready;
      talk.state = TalkState.Recording;
      Talk = button.default;

      let heard = 0;
      const step = () => {
        if (stopped) {
          return;
        }

        heard = heard === SENTENCE.length ? 0 : heard + 1;
        live.text = SENTENCE.slice(0, heard).join(' ');
        live.final = false;
        heard === 0 && clearLive();
        timer = setTimeout(step, heard === SENTENCE.length ? HOLD_MS : WORD_MS);
      };

      step();
    })();

    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  });
</script>

<div class="slot">
  <Ui>
    <div class="bar">
      <div class="pixel" aria-hidden="true"><Backdrop scene={Scene.Rings} /></div>
      <div class="inner">
        {#if Talk}
          <Talk tohost={() => undefined} ask={async () => undefined} />
        {/if}
      </div>
    </div>
  </Ui>
</div>

<style>
  .slot {
    display: grid;
    min-height: 184px;
  }

  .slot :global(.rui) {
    border-radius: 12px;
    background: #0b0b0b;
    box-shadow: 0 0 0 1px #262626;
  }

  .bar {
    position: relative;
    display: grid;
    place-items: center;
    height: 100%;
    min-height: 184px;
    padding: 20px 14px;
    overflow: hidden;
    box-sizing: border-box;
    background: #0b0b0b;
  }

  .pixel {
    position: absolute;
    inset: 0;
    opacity: 0.62;
    pointer-events: none;
  }

  .pixel::after {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(circle at 50% 50%, rgba(11, 11, 11, 0.15), rgba(11, 11, 11, 0.65) 85%);
  }

  .inner {
    position: relative;
    z-index: 1;
    display: grid;
    place-items: center;
  }
</style>
