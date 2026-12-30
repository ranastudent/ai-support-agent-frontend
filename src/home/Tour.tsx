import { useRef, useState } from 'react';
import { CHAPTERS, RECORDED_ON } from './chapters';

/** A recording of the live site without sound. The chapters say in words what it shows. */
export function Tour() {
  const video = useRef<HTMLVideoElement>(null);
  const [now, setNow] = useState<number | null>(null);
  const current = now === null ? null : CHAPTERS.findLastIndex(({ start }) => start <= now + 0.2);

  function playFrom(start: number) {
    const player = video.current;
    if (!player) return;
    player.currentTime = start;
    setNow(start);
    // A browser may refuse to play. The controls of the video still work.
    player.play().catch(() => undefined);
  }

  return (
    <section className="tour" id="tour" aria-labelledby="tour-heading">
      <h2 id="tour-heading">See it work in one minute</h2>
      <div className="tour-body">
        <video
          ref={video}
          controls
          muted
          playsInline
          preload="none"
          poster="/tour.jpg"
          width="1280"
          height="720"
          aria-label="Tour of the demo shop and the dashboard, without sound"
          onTimeUpdate={(event) => setNow(event.currentTarget.currentTime)}
        >
          <source src="/tour.mp4" type="video/mp4" />
        </video>
        <ol className="chapters">
          {CHAPTERS.map(({ start, title }, index) => (
            <li key={start}>
              <button
                type="button"
                aria-current={index === current ? 'step' : undefined}
                onClick={() => playFrom(start)}
              >
                {title}
              </button>
            </li>
          ))}
        </ol>
      </div>
      <p className="hint">Recorded on the live site on {RECORDED_ON}.</p>
    </section>
  );
}
