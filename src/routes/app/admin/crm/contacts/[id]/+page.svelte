<script lang="ts">
  import { enhance } from '$app/forms';
  import { CRM_HOME } from '$lib/admin/pages';
  import { euro, shortDay } from '$lib/crm/format';
  import { emailCount, followUpCount } from '$lib/crm/outreach';
  import { STAGES, stageLabel } from '$lib/crm/stages';
  import { CHANNELS, EventKind, PARTIES, channelLabel } from '$lib/crm/types';
  import Unavailable from '../../Unavailable.svelte';

  let { data, form } = $props();

  const KIND_LABELS: Record<EventKind, string> = {
    [EventKind.EmailSent]: 'Email sent',
    [EventKind.FollowUp]: 'Follow-up',
    [EventKind.Reply]: 'Reply',
    [EventKind.Call]: 'Demo',
    [EventKind.Note]: 'Note',
    [EventKind.StageChange]: 'Stage'
  };

  const TEXT_FIELDS = [
    ['name', 'Name'],
    ['company', 'Company'],
    ['role', 'Role'],
    ['email', 'Email'],
    ['website', 'Website'],
    ['contact_form_url', 'Contact form URL'],
    ['source_url', 'Source URL'],
    ['profile_url', 'Profile URL'],
    ['country', 'Country'],
    ['stack', 'Stack'],
    ['hook', 'Hook'],
    ['hook_source', 'Hook source'],
    ['fit_reason', 'Fit reason'],
    ['lost_reason', 'Lost reason']
  ] as const;

  const contact = $derived(data.selected?.contact);
  const events = $derived(data.selected?.events ?? []);
  const templates = $derived(data.templates ?? []);
  const emails = $derived(emailCount(events));
  const followUps = $derived(followUpCount(events));
  const valueOf = (name: (typeof TEXT_FIELDS)[number][0]) =>
    contact
      ? ({
          name: contact.name,
          company: contact.company,
          role: contact.role,
          email: contact.email,
          website: contact.website,
          contact_form_url: contact.contactFormUrl,
          source_url: contact.sourceUrl,
          profile_url: contact.profileUrl,
          country: contact.country,
          stack: contact.stack,
          hook: contact.hook,
          hook_source: contact.hookSource,
          fit_reason: contact.fitReason,
          lost_reason: contact.lostReason
        }[name] ?? '')
      : '';
  const templateName = (id: string | null) => templates.find((template) => template.id === id)?.name ?? '';

  const submitOnChange = (event: Event) => (event.currentTarget as HTMLFormElement).requestSubmit();
  const stamp = (at: string) => `${shortDay(at)} ${at.slice(11, 16)}`;
</script>

{#if data.unavailable}
  <Unavailable />
{:else if contact}
  <section class="detail" data-testid="crm-contact">
    <a class="back-link" href="{CRM_HOME}/contacts">All contacts</a>
    <header>
      <h2>{contact.name}</h2>
      <span class="stage" data-stage={contact.stage}>{stageLabel(contact.stage)}</span>
    </header>

    {#if form?.error}<p class="note error" role="alert">{form.error}</p>{/if}

    <p class="note" data-testid="crm-outreach">
      {emails} {emails === 1 ? 'email' : 'emails'} · {followUps} {followUps === 1 ? 'follow-up' : 'follow-ups'} · {contact.channel ? channelLabel(contact.channel) : 'No channel'}
      {#if contact.dealValueEur !== null} · {euro(contact.dealValueEur)}{/if}
    </p>

    <div class="quick" data-testid="crm-quick">
      <form method="post" action="?/log" use:enhance>
        <input type="hidden" name="kind" value={EventKind.EmailSent} />
        <input type="hidden" name="channel" value="email" />
        <button type="submit">Log email sent</button>
      </form>
      <form method="post" action="?/log" use:enhance>
        <input type="hidden" name="kind" value={EventKind.FollowUp} />
        <input type="hidden" name="channel" value="email" />
        <button type="submit">Log follow-up</button>
      </form>
      <form method="post" action="?/log" use:enhance>
        <input type="hidden" name="kind" value={EventKind.Reply} />
        <button type="submit">Log reply</button>
      </form>
      <form method="post" action="?/book" use:enhance class="inline">
        <input type="date" name="next_action_at" min={data.today} required aria-label="Demo date" />
        <button type="submit">Book demo</button>
      </form>
      <form method="post" action="?/move" use:enhance class="inline" onchange={submitOnChange}>
        <select name="stage" aria-label="Move to stage">
          <option value="" disabled selected>Move to stage…</option>
          {#each STAGES.filter((entry) => entry.id !== contact.stage) as entry (entry.id)}
            <option value={entry.id}>{entry.label}</option>
          {/each}
        </select>
        <noscript><button type="submit">Move</button></noscript>
      </form>
    </div>

    {#key `${contact.id}:${contact.updatedAt}`}
      <form method="post" action="?/update" use:enhance={() => async ({ update }) => update({ reset: false })} class="fields" onchange={submitOnChange} data-testid="crm-fields">
        {#each TEXT_FIELDS as [name, label] (name)}
          <label><span>{label}</span><input {name} value={valueOf(name)} /></label>
        {/each}
        <label><span>Kind</span>
          <select name="kind">
            {#each PARTIES as entry (entry.id)}<option value={entry.id} selected={contact.kind === entry.id}>{entry.label}</option>{/each}
          </select>
        </label>
        <label><span>Channel</span>
          <select name="channel">
            <option value="" selected={contact.channel === null}>—</option>
            {#each CHANNELS as entry (entry.id)}<option value={entry.id} selected={contact.channel === entry.id}>{entry.label}</option>{/each}
          </select>
        </label>
        <label><span>Tags</span><input name="tags" value={contact.tags.join(', ')} placeholder="agency, it" /></label>
        <label><span>Score</span>
          <select name="score">
            <option value="" selected={contact.score === null}>—</option>
            {#each [1, 2, 3, 4, 5] as score (score)}<option value={score} selected={contact.score === score}>{score}</option>{/each}
          </select>
        </label>
        <label><span>Hook date</span><input type="date" name="hook_at" value={contact.hookAt ?? ''} /></label>
        <label><span>Deal value (€)</span><input type="number" name="deal_value_eur" min="0" step="any" value={contact.dealValueEur ?? ''} /></label>
        <label><span>Next action</span><input name="next_action" value={contact.nextAction ?? ''} /></label>
        <label><span>Due</span><input type="date" name="next_action_at" value={contact.nextActionAt ?? ''} /></label>
        <label class="wide"><span>Notes</span><textarea name="notes" rows="6">{contact.notes}</textarea></label>
        <button type="submit" class="save">Save</button>
      </form>
    {/key}

    <h3>Timeline</h3>
    <form method="post" action="?/log" use:enhance class="note-form">
      <select name="kind" aria-label="Kind">
        <option value={EventKind.Note}>Note</option>
        <option value={EventKind.Call}>Demo</option>
        <option value={EventKind.EmailSent}>Email sent</option>
        <option value={EventKind.FollowUp}>Follow-up</option>
        <option value={EventKind.Reply}>Reply</option>
      </select>
      <select name="channel" aria-label="Channel">
        <option value="">Channel</option>
        {#each CHANNELS as entry (entry.id)}<option value={entry.id}>{entry.label}</option>{/each}
      </select>
      <select name="template_id" aria-label="Template">
        <option value="">Template</option>
        {#each templates as template (template.id)}<option value={template.id}>{template.name}</option>{/each}
      </select>
      <input name="body" placeholder="What happened" aria-label="What happened" />
      <button type="submit">Add</button>
    </form>
    <ol class="timeline" data-testid="crm-timeline">
      {#each events as item (item.id)}
        {@const sentAs = templateName(item.templateId)}
        <li data-kind={item.kind}>
          <span class="kind">{KIND_LABELS[item.kind]}</span>
          <span class="body">
            {item.body}
            {#if item.channel}<span class="sub">{channelLabel(item.channel)}</span>{/if}
            {#if sentAs && sentAs !== item.body}<span class="sub">{sentAs}</span>{/if}
          </span>
          <time datetime={item.at}>{stamp(item.at)}</time>
        </li>
      {:else}
        <li class="sub">No history yet.</li>
      {/each}
    </ol>
  </section>
{/if}
