<script lang="ts">
  type Props = { size?: number };

  let { size = 14 }: Props = $props();

  const WIDTH_RATIO = 38 / 57;
</script>

<svg width={size * WIDTH_RATIO} height={size} viewBox="0 0 38 57" aria-hidden="true" data-testid="figma-mark">
  <path d="M19 28.5a9.5 9.5 0 1 1 19 0 9.5 9.5 0 0 1-19 0z" fill="currentColor" />
  <path d="M0 47.5A9.5 9.5 0 0 1 9.5 38H19v9.5a9.5 9.5 0 1 1-19 0z" fill="currentColor" />
  <path d="M19 0v19h9.5a9.5 9.5 0 1 0 0-19H19z" fill="currentColor" />
  <path d="M0 9.5A9.5 9.5 0 0 0 9.5 19H19V0H9.5A9.5 9.5 0 0 0 0 9.5z" fill="currentColor" />
  <path d="M0 28.5A9.5 9.5 0 0 0 9.5 38H19V19H9.5A9.5 9.5 0 0 0 0 28.5z" fill="currentColor" />
</svg>
