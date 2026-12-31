import type { ConversationDetail } from '../api/client';

export const STATUS_LABELS = {
  open: 'Open',
  needs_human: 'Needs a person',
  closed: 'Closed',
} as const satisfies Record<ConversationDetail['status'], string>;

export const CHANNEL_LABELS = {
  web: 'Website',
  telegram: 'Telegram',
  messenger: 'Messenger',
} as const satisfies Record<ConversationDetail['channel'], string>;

type Reason = NonNullable<ConversationDetail['messages'][number]['handoverReason']>;

export const REASON_LABELS = {
  not_in_documents:
    'Not in your documents. Answer it on the page Teach, and the agent knows it next time.',
  asked_for_human: 'The customer asked for a person.',
  not_supported: 'The agent found no quote that proves its answer, so it was not sent.',
  ai_unavailable: 'The AI service did not answer, or its free limit was used up.',
  daily_limit: 'The limit of answers for this day was reached.',
} as const satisfies Record<Reason, string>;

type ToolUse = ConversationDetail['messages'][number]['tools'][number];

const TOOL_LABELS: Record<string, string> = {
  check_order_status: 'Order check',
  open_ticket: 'Ticket form',
  hand_over: 'Handover',
};

/** Says in a few words how the agent worked on a reply. */
export function describeWork(tools: ToolUse[], model: string | null, ms: number | null): string {
  const refused = tools.filter(({ problem }) => problem !== null).length;
  const used = tools.flatMap(({ name, problem }) => (problem ? [] : (TOOL_LABELS[name] ?? [])));
  return [
    ...new Set(used),
    ...(refused > 0
      ? [`${refused} ${refused === 1 ? 'answer' : 'answers'} refused by checks`]
      : []),
    ...(model ? [model] : []),
    ...(model && ms !== null ? [`${(ms / 1000).toFixed(1)} s`] : []),
  ].join(', ');
}

const time = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
export const formatTime = (value: string) => time.format(new Date(value));
