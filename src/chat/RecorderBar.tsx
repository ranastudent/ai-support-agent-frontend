import { useEffect, useRef, useState } from 'react';
import type { VoiceLanguage } from '../api/client';
import { Icon } from '../ui/Icon';
import { formatSeconds, MAX_SECONDS, type Recording } from './recorder';

const BARS = 28;
const STEP_MS = 80;
const LANGUAGES: [VoiceLanguage, string][] = [
  ['bn', 'বাংলা'],
  ['en', 'English'],
];

type Props = {
  recording: Recording;
  language: VoiceLanguage;
  onLanguage: (language: VoiceLanguage) => void;
  /** The last words are still on their way. */
  writing: boolean;
  /** The words stay in the text box, where the customer can still change them. */
  onDone: () => void;
  onSend: () => void;
  onCancel: () => void;
  /** An answer is still on its way, so nothing can be sent yet. */
  busy: boolean;
};

/** Stands below the text box while the customer speaks. */
export function RecorderBar(props: Props) {
  const { recording, language, onLanguage, writing, onDone, onSend, onCancel, busy } = props;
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

  const status = writing
    ? 'Writing the last words…'
    : full
      ? 'One minute is the limit. The microphone is off.'
      : 'Listening…';
  return (
    <div className="recorder" role="group" aria-label="Voice recording" data-full={full || writing}>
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
      <div className="recorder-middle">
        <p role="status">{status}</p>
        <div className="languages" role="group" aria-label="Language you speak">
          {LANGUAGES.map(([code, name]) => (
            <button
              key={code}
              type="button"
              lang={code}
              aria-pressed={code === language}
              aria-disabled={writing}
              onClick={() => !writing && onLanguage(code)}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="recorder-actions">
        <button type="button" aria-disabled={writing} onClick={onDone}>
          Done
        </button>
        <button
          type="button"
          aria-disabled={busy || writing}
          onClick={() => !busy && !writing && onSend()}
        >
          Send voice
        </button>
      </div>
    </div>
  );
}
