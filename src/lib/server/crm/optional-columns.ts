export const MISSING_COLUMN_CODES = ['42703', 'PGRST204'] as const;
export const CHECK_VIOLATION = '23514';

export const CONTACT_OUTREACH_COLUMNS = ['kind', 'stack', 'hook', 'hook_source', 'hook_at', 'fit_reason', 'contact_form_url', 'channel', 'deal_value_eur', 'lost_reason'] as const;

export const EVENT_OUTREACH_COLUMNS = ['channel', 'template_id'] as const;

export const INFLUENCER_HANDLE_COLUMN = ['handle'] as const;

const FOLLOW_UP = 'follow_up';
const EMAIL_SENT = 'email_sent';
const FOLLOW_UP_MARK = 'Follow-up';

const codeOf = (error: unknown) => (error as { code?: string } | null)?.code ?? '';

export const isMissingColumn = (error: unknown) => (MISSING_COLUMN_CODES as readonly string[]).includes(codeOf(error));

export const isCheckViolation = (error: unknown) => codeOf(error) === CHECK_VIOLATION;

export function dropColumns(row: Record<string, unknown>, columns: readonly string[]) {
  return Object.fromEntries(Object.entries(row).filter(([key]) => !columns.includes(key)));
}

export function eventBeforeOutreachColumns(row: Record<string, unknown>) {
  const slim = dropColumns(row, EVENT_OUTREACH_COLUMNS);

  if (slim.kind !== FOLLOW_UP) {
    return slim;
  }

  const body = typeof slim.body === 'string' ? slim.body.trim() : '';

  return { ...slim, kind: EMAIL_SENT, body: body ? `${FOLLOW_UP_MARK}. ${body}` : FOLLOW_UP_MARK };
}
