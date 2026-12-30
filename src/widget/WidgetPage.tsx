import type { WidgetSettings } from '../api/client';
import { useLoad } from '../auth/useLoad';
import { LoadState } from '../ui/LoadState';
import { WidgetForm } from './WidgetForm';

export function WidgetPage() {
  const { data, problem, loading, reload } = useLoad<WidgetSettings>('/widget-settings');

  return (
    <>
      <title>Chat widget · AI Support Agent</title>
      <h1>Chat widget</h1>
      <p className="lead">The chat that customers see on your website.</p>
      <LoadState loading={loading} problem={problem} onRetry={reload} />
      {data && <WidgetForm initial={data} />}
    </>
  );
}
