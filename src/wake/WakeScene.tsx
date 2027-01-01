import { useEffect, useRef, useState } from 'react';
import { wakeServer, waitedMs } from '../api/wake';
import { useOnline } from '../pwa/useOnline';
import { Cub } from './Cub';
import './wake.css';

/** A server that is awake answers faster than this, and then nobody sees the cub. */
export const SCENE_AFTER_MS = 1_500;
/** The server usually needs 30 to 50 seconds. */
export const COUNTDOWN_SECONDS = 60;
/** Long enough to see the cub open its eyes. The data is loading behind it in this time. */
export const GOOD_MORNING_MS = 2_600;

type Phase = 'asking' | 'asleep' | 'awake' | 'failed' | 'gone';

type Stage = 'asleep' | 'soon' | 'awake' | 'failed';

const TITLES: Record<Stage, string> = {
  asleep: 'Shh… the server is asleep',
  soon: 'Server will wake up soon',
  awake: 'Good morning!',
  failed: 'That was not loud enough',
};

/**
 * The free server falls asleep after 15 idle minutes. Every visit rings its alarm clock at once,
 * and a cub shows how it wakes up. The page behind it goes on by itself, without a reload.
 */
export function WakeScene() {
  const [phase, setPhase] = useState<Phase>('asking');
  const [attempt, setAttempt] = useState(0);
  const [isSmall, setIsSmall] = useState(false);
  const [left, setLeft] = useState(COUNTDOWN_SECONDS);
  const online = useOnline();

  useEffect(() => {
    let isCurrent = true;
    let wasShown = false;
    let morning: ReturnType<typeof setTimeout> | undefined;
    const late = setTimeout(() => {
      wasShown = true;
      setPhase('asleep');
    }, SCENE_AFTER_MS);

    wakeServer().then(
      () => {
        clearTimeout(late);
        if (!isCurrent) return;
        setPhase(wasShown ? 'awake' : 'gone');
        if (wasShown) morning = setTimeout(() => setPhase('gone'), GOOD_MORNING_MS);
      },
      () => {
        clearTimeout(late);
        if (isCurrent) setPhase('failed');
      },
    );
    return () => {
      isCurrent = false;
      clearTimeout(late);
      clearTimeout(morning);
    };
  }, [attempt]);

  useEffect(() => {
    if (phase !== 'asleep') return;
    const count = () =>
      setLeft(
        Math.max(0, Math.ceil(COUNTDOWN_SECONDS - Math.max(SCENE_AFTER_MS, waitedMs()) / 1000)),
      );
    count();
    const timer = setInterval(count, 250);
    return () => clearInterval(timer);
  }, [phase, attempt]);

  // Without a connection the pages say so themselves. That has nothing to do with sleep.
  if (phase === 'asking' || phase === 'gone' || !online) return null;

  const stage: Stage = phase === 'asleep' && left === 0 ? 'soon' : phase;
  const scene = {
    stage,
    left,
    onRing: () => {
      setPhase('asleep');
      setAttempt((value) => value + 1);
    },
  };
  return isSmall ? (
    <SmallScene {...scene} onGrow={() => setIsSmall(false)} />
  ) : (
    <BigScene {...scene} onShrink={() => setIsSmall(true)} />
  );
}

type SceneProps = { stage: Stage; left: number; onRing: () => void };

function BigScene({ stage, left, onRing, onShrink }: SceneProps & { onShrink: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    // The page behind it cannot be used by accident. A test browser has no real dialogs.
    if (element?.showModal) element.showModal();
    else element?.setAttribute('open', '');
    return () => element?.close?.();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="wake-scene"
      data-phase={stage}
      aria-labelledby="wake-title"
      onCancel={(event) => {
        event.preventDefault();
        onShrink();
      }}
    >
      <div className="wake-body">
        <Cub seconds={stage === 'asleep' ? left : null} />
        <h2 id="wake-title" role="status">
          {TITLES[stage]}
        </h2>
        {stage === 'asleep' && (
          <p className="wake-left" aria-hidden="true">
            About <strong>{left}</strong> {left === 1 ? 'second' : 'seconds'} left
          </p>
        )}
        {stage === 'soon' && (
          <p className="wake-left">It takes a little longer today. The cub is already blinking.</p>
        )}
        {stage === 'awake' && <p className="wake-left">The server is awake. Here is your page.</p>}
        {stage !== 'failed' && (
          <p className="wake-why">
            This project runs on the free version of Render. Nobody used the server for 15 minutes,
            so it fell asleep. Your visit rang the alarm, and now it is slowly getting up. Please
            wait a minute or so. The page opens by itself, so there is no need to reload.
          </p>
        )}
        {stage === 'failed' && (
          <>
            <p className="wake-why">The server did not answer for two minutes.</p>
            <button type="button" className="primary" onClick={onRing}>
              Ring the alarm again
            </button>
          </>
        )}
        <button type="button" className="wake-skip" onClick={onShrink}>
          Look around while it wakes up
        </button>
      </div>
    </dialog>
  );
}

function SmallScene({ stage, left, onRing, onGrow }: SceneProps & { onGrow: () => void }) {
  return (
    <button
      type="button"
      className="wake-small"
      data-phase={stage}
      onClick={stage === 'failed' ? onRing : onGrow}
    >
      <Cub seconds={stage === 'asleep' ? left : null} />
      <span>
        {stage === 'asleep'
          ? `${left} seconds left`
          : stage === 'failed'
            ? 'Ring again'
            : TITLES[stage]}
      </span>
    </button>
  );
}
