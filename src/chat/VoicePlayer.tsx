import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { errorMessage } from '../api/client';
import { Icon } from '../ui/Icon';
import { formatSeconds } from './recorder';

/** Heights of the drawn wave. It is a decoration, not the real sound. */
const WAVE = [4, 7, 5, 9, 6, 10, 7, 4, 8, 10, 6, 9, 5, 7, 10, 6, 8, 4, 7, 5];

/** Plays a recording. It is loaded when someone presses play. */
export function VoicePlayer({ load }: { load: () => Promise<Blob> }) {
  const [state, setState] = useState<'stopped' | 'loading' | 'playing'>('stopped');
  const [seconds, setSeconds] = useState(0);
  const [problem, setProblem] = useState<string | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const left = useRef(false);

  useEffect(() => {
    left.current = false;
    return () => {
      left.current = true;
      const player = audio.current;
      audio.current = null;
      if (!player) return;
      player.pause();
      URL.revokeObjectURL(player.src);
    };
  }, []);

  async function toggle() {
    if (state === 'loading') return;
    if (state === 'playing') return audio.current?.pause();
    setProblem(null);
    setState('loading');
    try {
      if (!audio.current) {
        const sound = await load();
        if (left.current) return;
        const player = new Audio(URL.createObjectURL(sound));
        player.addEventListener('timeupdate', () => setSeconds(player.currentTime));
        player.addEventListener('pause', () => setState('stopped'));
        audio.current = player;
      }
      await audio.current.play();
      setState('playing');
    } catch (error) {
      if (left.current) return;
      setState('stopped');
      // The browser itself refuses a format that it cannot play.
      const refused = error instanceof DOMException;
      setProblem(refused ? 'This browser cannot play the recording.' : errorMessage(error));
    }
  }

  const playing = state === 'playing';
  return (
    <div className="voice" data-state={state}>
      <button
        type="button"
        aria-label={playing ? 'Pause the recording' : 'Play the recording'}
        aria-disabled={state === 'loading'}
        onClick={() => void toggle()}
      >
        <Icon path={playing ? 'M7 5v10M13 5v10' : 'M7 4.5l8.5 5.5L7 15.5z'} />
      </button>
      <span className="wave" aria-hidden="true">
        {WAVE.map((height, index) => (
          <i key={index} style={{ '--level': height / 10, '--at': index } as CSSProperties} />
        ))}
      </span>
      <span className="recorder-time">{formatSeconds(seconds)}</span>
      {problem && (
        <p className="problem" role="alert">
          {problem}
        </p>
      )}
    </div>
  );
}
