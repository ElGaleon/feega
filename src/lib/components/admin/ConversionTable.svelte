<script lang="ts">
  type Row = { name: string; visitors: number; clickers: number; rate: number | null };

  let { title, head, rows }: { title: string; head: string; rows: Row[] | null } = $props();

  const NONE = '—';
</script>

<h3>{title}</h3>
{#if rows?.length}
  <div class="scroll"><table>
    <thead><tr><th>{head}</th><th>Visitors</th><th>Clicked a file or command</th><th>Rate</th></tr></thead>
    <tbody>
      {#each rows as row (row.name)}
        <tr><td>{row.name}</td><td>{row.visitors.toLocaleString('en')}</td><td>{row.clickers.toLocaleString('en')}</td><td>{row.rate === null ? NONE : `${row.rate}%`}</td></tr>
      {/each}
    </tbody>
  </table></div>
{:else}
  <p class="empty">{rows ? 'No traffic in this range.' : "Couldn't read Vercel Analytics."}</p>
{/if}
