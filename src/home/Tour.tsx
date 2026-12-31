import { useRef, useState } from 'react';
import { PARTS, RECORDED_ON } from './chapters';

const STARTS = PARTS.flatMap(({ chapters }) => chapters.map(({ start }) => start));

function clock(seconds: number) {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** A spoken guide, recorded on the live site: from the account to the daily work. */
export function Tour() {
  const video = useRef<HTMLVideoElement>(null);
  const [now, setNow] = useState<number | null>(null);
  const current = now === null ? null : STARTS.findLast((start) => start <= now + 0.2);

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
      <h2 id="tour-heading">Put it on your website, step by step</h2>
      <p>A guide of two minutes, with sound and subtitles.</p>
      <div className="tour-body">
        <video
          ref={video}
          controls
          playsInline
          preload="none"
          poster="/guide.jpg"
          width="1280"
          height="720"
          aria-label="Guide: how to set up the agent and use it every day"
          onTimeUpdate={(event) => setNow(event.currentTarget.currentTime)}
        >
          <source src="/guide.mp4" type="video/mp4" />
          <track default kind="captions" src="/guide.vtt" srcLang="en" label="English" />
        </video>
        <div className="chapters">
          {PARTS.map(({ title: part, chapters }) => (
            <div key={part}>
              <h3>{part}</h3>
              <ol>
                {chapters.map(({ start, title }) => (
                  <li key={start}>
                    <button
                      type="button"
                      aria-current={start === current ? 'step' : undefined}
                      onClick={() => playFrom(start)}
                    >
                      <time>{clock(start)}</time>
                      {title}
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </div>
      <p className="hint">
        Recorded on the live site on {RECORDED_ON}. Padma Pottery is an invented shop, and the voice
        is made by a computer.
      </p>
    </section>
  );
}
