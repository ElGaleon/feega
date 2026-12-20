<script lang="ts">
  type Rect = { x: number; y: number; w: number; h: number };

  let { src, sheet, rect, alt }: { src: string; sheet: { w: number; h: number }; rect: Rect; alt: string } = $props();

  const share = (offset: number, room: number): number => (room === 0 ? 0 : (offset / room) * 100);

  const style = $derived(
    `aspect-ratio: ${rect.w} / ${rect.h}; background-image: url(${src}); background-size: ${(sheet.w / rect.w) * 100}% ${(sheet.h / rect.h) * 100}%; background-position: ${share(rect.x, sheet.w - rect.w)}% ${share(rect.y, sheet.h - rect.h)}%`
  );
</script>

<div class="crop" role="img" aria-label={alt} {style}></div>

<style>
  .crop {
    width: 100%;
    border-radius: 10px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    background-repeat: no-repeat;
  }
</style>
