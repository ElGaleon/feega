begin;

set local lock_timeout = '5s';
set local statement_timeout = '60s';

alter table public.crm_contacts
  add column if not exists kind text not null default 'person' check (kind in ('person', 'company')),
  add column if not exists stack text check (stack is null or char_length(stack) <= 300),
  add column if not exists hook text check (hook is null or char_length(hook) <= 500),
  add column if not exists hook_source text check (hook_source is null or char_length(hook_source) <= 1000),
  add column if not exists hook_at date,
  add column if not exists fit_reason text check (fit_reason is null or char_length(fit_reason) <= 1000),
  add column if not exists contact_form_url text check (contact_form_url is null or char_length(contact_form_url) <= 1000),
  add column if not exists channel text check (channel is null or channel in ('email', 'linkedin', 'x', 'contact_form')),
  add column if not exists deal_value_eur numeric(10, 2) check (deal_value_eur is null or deal_value_eur >= 0),
  add column if not exists lost_reason text check (lost_reason is null or char_length(lost_reason) <= 500);

alter table public.crm_events drop constraint if exists crm_events_kind_check;

alter table public.crm_events
  add constraint crm_events_kind_check check (kind in ('email_sent', 'reply', 'call', 'note', 'stage_change', 'follow_up'));

alter table public.crm_events
  add column if not exists channel text check (channel is null or channel in ('email', 'linkedin', 'x', 'contact_form'));

alter table public.crm_events
  add column if not exists template_id uuid references public.crm_email_templates (id) on delete set null;

create index if not exists crm_events_template_id_idx on public.crm_events (template_id) where template_id is not null;

alter table public.crm_influencers
  add column if not exists handle text check (handle is null or char_length(handle) between 1 and 200);

commit;
