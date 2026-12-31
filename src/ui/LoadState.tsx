import { useIsSlow } from './useIsSlow';
import { Waking } from './Waking';

type Props = { loading: boolean; problem: string | null; onRetry: () => unknown };

/** What stands in the place of data that is not there yet. */
export function LoadState({ loading, problem, onRetry }: Props) {
  const slow = useIsSlow(loading);
  if (loading) {
    return <p role="status">{slow ? <Waking /> : 'Loading…'}</p>;
  }
  if (!problem) return null;
  return (
    <>
      <p role="alert" className="problem">
        {problem}
      </p>
      <button type="button" onClick={() => void onRetry()}>
        Try again
      </button>
    </>
  );
}
