import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';
import { formatSeconds, MAX_SECONDS, type Recording } from './recorder';

const BARS = 28;
const STEP_MS = 80;

type Props = {
  recording: Recording;
  /** The words go to the text box, where the customer can still change them. */
  onWrite: (sound: Blob) => void;
  onSend: (sound: Blob) => void;
  onCancel: () => void;
  /** An answer is still on its way, so nothing can be sent yet. */
  busy: boolean;
};

/** Stands in the place of the text box while the customer speaks. */
export function RecorderBar({ recording, onWrite, onSend, onCancel, busy }: Props) {
  const [seconds, setSeconds] = useState(0);
  const bars = useRef<HTMLDivElement>(null);
  const full = seconds >= MAX_SECONDS;

  useEffect(() => {
    const startedAt = Date.now();
    const levels = Array<number>(BARS).fill(0);
    const timer = setInterval(() => {
      const passed = Math.min((Date.now() - startedAt) / 1000, MAX_SECONDS);
      setSeconds(Math.floor(passed));
      if (passed >= MAX_SECONDS) {
        clearInterval(timer);
        void recording.finish();
        return;
      }
      levels.push(recording.readLevel());
      levels.shift();
      levels.forEach((level, index) => {
        const bar = bars.current?.children[index] as HTMLElement | undefined;
        bar?.style.setProperty('--level', String(Math.max(0.08, level)));
      });
    }, STEP_MS);
    return () => clearInterval(timer);
  }, [recording]);

  return (
    <div className="recorder" role="group" aria-label="Voice recording" data-full={full}>
      <div className="recorder-top">
        <button type="button" aria-label="Delete the recording" onClick={onCancel}>
          <Icon path="M5 5l10 10M15 5L5 15" />
        </button>
        <div className="wave" ref={bars} aria-hidden="true">
          {Array.from({ length: BARS }, (_, index) => (
            <i key={index} />
          ))}
        </div>
        <span className="recorder-time" role="timer">
          {formatSeconds(seconds)}
        </span>
      </div>
      <p role="status">{full ? 'One minute is the limit. The microphone is off.' : 'Listening…'}</p>
      <div className="recorder-actions">
        <button type="button" onClick={() => void recording.finish().then(onWrite)}>
          Turn into text
        </button>
        <button
          type="button"
          aria-disabled={busy}
          onClick={() => {
            if (!busy) void recording.finish().then(onSend);
          }}
        >
          Send voice
        </button>
      </div>
    </div>
  );
}
