import type { ConversationDetail } from '../api/client';

export const STATUS_LABELS = {
  open: 'Open',
  needs_human: 'Needs a person',
  closed: 'Closed',
} as const satisfies Record<ConversationDetail['status'], string>;

type Reason = NonNullable<ConversationDetail['messages'][number]['handoverReason']>;

export const REASON_LABELS = {
  not_in_documents: 'Not in your documents. Add it there, and the agent can answer next time.',
  asked_for_human: 'The customer asked for a person.',
  not_supported: 'The agent found no quote that proves its answer, so it was not sent.',
  ai_unavailable: 'The AI service did not answer, or its free limit was used up.',
} as const satisfies Record<Reason, string>;

const time = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
export const formatTime = (value: string) => time.format(new Date(value));
