<script lang="ts">
  import ConversionFunnel from '$lib/components/admin/ConversionFunnel.svelte';
  import ConversionTable from '$lib/components/admin/ConversionTable.svelte';
  import Tile from '$lib/components/admin/Tile.svelte';
  import { CtaReach } from '$lib/admin/conversion-cta';

  let { data } = $props();

  const NONE = '—';
  const READ_FAILED = "Couldn't read Vercel Analytics.";
  const NO_TOKEN = 'Landing numbers need a Vercel access token. Set VERCEL_ANALYTICS_TOKEN on the server and reload.';

  const steps = $derived(data.steps);
  const count = (value: number | null) => (value === null ? NONE : value.toLocaleString('en'));
  const percent = (value: number | null) => (value === null ? NONE : `${value}%`);
  const find = (id: string) => steps?.find((step) => step.id === id);
  const status = (reach: CtaReach, tracked: boolean) => (tracked ? (reach === CtaReach.Intermediate ? 'Link to the download page, not an install' : 'Measured') : 'Not tracked on the landing yet');
</script>

<nav class="chips" aria-label="Device" data-sveltekit-noscroll data-sveltekit-keepfocus>
  {#each data.devices as entry (entry.id)}
    <a href={entry.href} aria-current={entry.active ? 'true' : undefined}>{entry.label}</a>
  {/each}
</nav>

<p class="measured">Counts in range, not a per-person path. A landing visitor and an install share no id, so each step is counted over the same dates and compared as a ratio.</p>

{#if data.landing === 'no-token'}
  <p class="empty">{NO_TOKEN}</p>
{:else if data.landing === 'failed'}
  <p class="empty">{READ_FAILED}</p>
{/if}

<div class="tiles">
  <Tile value={count(find('visitors')?.count ?? null)} label="Landing visitors" />
  <Tile value={percent(find('clickedDirect')?.ofVisitors ?? null)} label="Clicked a file or command" />
  <Tile value={count(data.usage.installs)} label="New installs" />
  <Tile value={percent(data.overall)} label="Installs per landing visitor" />
  <Tile value={percent(data.mobileShare)} label="Mobile share of visitors" />
</div>

{#if steps}
  <ConversionFunnel {steps} />
  <p class="note">Visitors are unique per day: Vercel tells people apart with a hash that resets every 24 hours, so someone back on another day counts again. The device filter applies to the landing steps only: installs are always desktop, because Feega runs on a computer. Installs exclude CI and bots and, by default, internal devices. A step marked * is larger than the one before: installs also come from npm, the Marketplace and Open VSX, which never touch the landing.</p>

  <h2>Clicks by CTA</h2>
  {#if data.ctas}
    <div class="scroll"><table>
      <thead><tr><th>CTA</th><th>Visitors</th><th>Of landing visitors</th><th>Status</th></tr></thead>
      <tbody>
        {#each data.ctas as cta (cta.id)}
          <tr class={cta.tracked ? undefined : 'muted'}><td>{cta.label}</td><td>{cta.tracked ? count(cta.visitors) : NONE}</td><td>{cta.tracked ? percent(cta.ofVisitors) : NONE}</td><td>{status(cta.reach, cta.tracked)}</td></tr>
        {/each}
      </tbody>
    </table></div>
    <p class="note">Visitors who clicked each CTA. Someone who clicked two CTAs is in both rows, so the rows do not add up to the funnel step.</p>
  {/if}

  <ConversionTable title="Conversion by referrer" head="Referrer" rows={data.referrers} />
  <ConversionTable title="Conversion by country" head="Country" rows={data.countries} />
  <p class="note">Top ten by visitors. Rate is the share of those visitors who clicked a file or a command. Vercel's Others bucket is left out because it differs between the two counts.</p>
{/if}

<h2>Raw download counts</h2>
<div class="tiles">
  <Tile value={count(data.downloads.desktop)} label="Desktop installers, GitHub, all time" />
  <Tile value={count(data.downloads.npm)} label="npm downloads in range" />
  <Tile value={count(data.downloads.openVsx)} label="Open VSX downloads, all time" />
  <Tile value={count(data.downloads.marketplace)} label="Marketplace installs, all time" />
</div>
<p class="note">Raw: they include bots, CI, mirrors and updates, so they are not comparable one to one with the installs above. Only the npm figure follows the date range; the others are totals since release.</p>
