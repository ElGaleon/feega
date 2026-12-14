<script lang="ts">
  import { isOverdue } from '$lib/crm/board';
  import { shortDay } from '$lib/crm/format';
  import { stageLabel } from '$lib/crm/stages';
  import { PartyKind, channelLabel, type Contact } from '$lib/crm/types';
  import ScoreDots from './ScoreDots.svelte';

  let { contacts, today, href }: { contacts: Contact[]; today: string; href: (id: string) => string } = $props();
</script>

<div class="scroll">
  <table data-testid="crm-table">
    <thead><tr><th>Contact</th><th>Stage</th><th>Channel</th><th>Hook</th><th>Next action</th><th>Score</th><th>Last contact</th></tr></thead>
    <tbody>
      {#each contacts as contact (contact.id)}
        <tr>
          <td>
            <a class="contact" href={href(contact.id)}>
              <span class="who">{contact.name}</span>
              {#if contact.kind === PartyKind.Company}<span class="sub">Company</span>{/if}
              {#if contact.company && contact.company !== contact.name}<span class="sub">{contact.company}</span>{/if}
            </a>
          </td>
          <td><span class="stage" data-stage={contact.stage}>{stageLabel(contact.stage)}</span></td>
          <td>{contact.channel ? channelLabel(contact.channel) : '—'}</td>
          <td class="hook">{contact.hook ?? '—'}</td>
          <td>
            {#if contact.nextActionAt || contact.nextAction}
              <span class="next">{contact.nextAction ?? 'Follow up'}</span>
              <span class="when" class:overdue={isOverdue(contact, today)}>{shortDay(contact.nextActionAt)}</span>
            {:else}
              <span class="sub">—</span>
            {/if}
          </td>
          <td><ScoreDots score={contact.score} /></td>
          <td>{shortDay(contact.lastContactedAt)}</td>
        </tr>
      {:else}
        <tr><td colspan="7" class="empty-row">No contacts match.</td></tr>
      {/each}
    </tbody>
  </table>
</div>
