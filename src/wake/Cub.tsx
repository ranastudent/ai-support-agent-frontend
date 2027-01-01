import { useId } from 'react';

/** The bulbs, stars and letters only need a place. The styles in `wake.css` move them. */
const STARS = [
  [66, 62],
  [92, 104],
  [128, 52],
  [150, 96],
  [108, 138],
];
const RINGS = ['M398 138q-14 12-16 30', 'M384 126q-21 18-23 44', 'M486 138q14 12 16 30'];

/**
 * A tiger cub that sleeps while the server sleeps, next to an alarm clock with the seconds.
 * The wrapper sets `data-phase`, and the styles let the cub wake up.
 */
export function Cub({ seconds }: { seconds: number | null }) {
  const id = useId();
  return (
    <svg className="cub" viewBox="0 0 520 380" aria-hidden="true">
      <defs>
        <clipPath id={id}>
          <rect width="520" height="380" rx="28" />
        </clipPath>
        <clipPath id={`${id}-glass`}>
          <rect x="44" y="34" width="132" height="126" rx="66" />
        </clipPath>
        <clipPath id={`${id}-quilt`}>
          <path d="M150 318c0-58 62-92 128-92 70 0 124 40 124 92z" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <rect className="wall" width="520" height="380" />
        <rect className="floor" y="300" width="520" height="80" />

        <g clipPath={`url(#${id}-glass)`}>
          <rect className="cub-sky" x="44" y="34" width="132" height="126" />
          <g className="stars">
            {STARS.map(([x, y], index) => (
              <circle key={x} cx={x} cy={y} r={index % 2 ? 1.6 : 2.4} />
            ))}
          </g>
          <path className="cub-moon" d="M138 62a22 22 0 1 0 14 38 26 26 0 0 1-14-38z" />
          <circle className="cub-sun" cx="110" cy="112" r="24" />
        </g>
        <path className="window" d="M110 34v126M44 97h132" />
        <rect className="window" x="44" y="34" width="132" height="126" rx="66" />

        <g className="tail">
          <path d="M386 306c44 6 62-18 50-44" />
          <path className="tail-tip" d="M440 274c1-4 0-8-4-12" />
        </g>
        <ellipse className="shade" cx="262" cy="326" rx="186" ry="16" />
        <rect className="mat" x="92" y="300" width="344" height="26" rx="13" />

        <g className="torso">
          <path className="fur" d="M176 312c-6-70 16-118 64-118s70 48 64 118z" />
          <path className="belly" d="M206 312c-4-48 8-84 34-84s38 36 34 84z" />
          <path className="stripe" d="M180 262l24 6M178 286l24 3M300 262l-24 6M302 286l-24 3" />
        </g>

        <g className="quilt">
          <path className="quilt-cloth" d="M150 318c0-58 62-92 128-92 70 0 124 40 124 92z" />
          <g clipPath={`url(#${id}-quilt)`}>
            <path className="stitch" d="M164 318c4-46 58-78 114-78 60 0 106 32 110 78" />
            <path className="stitch" d="M196 318c6-30 40-54 82-54 44 0 76 24 80 54" />
            <g className="flower">
              <circle cx="330" cy="278" r="5" />
              <circle cx="342" cy="278" r="5" />
              <circle cx="336" cy="272" r="5" />
              <circle cx="336" cy="284" r="5" />
            </g>
          </g>
        </g>

        <g className="head">
          <g className="ear ear-left">
            <circle className="fur" cx="176" cy="172" r="23" />
            <circle className="ear-in" cx="177" cy="174" r="12" />
          </g>
          <g className="ear">
            <circle className="fur" cx="304" cy="172" r="23" />
            <circle className="ear-in" cx="303" cy="174" r="12" />
          </g>
          <ellipse className="fur" cx="240" cy="220" rx="84" ry="72" />
          <path
            className="stripe"
            d="M240 152v26M222 155l4 20M258 155l-4 20M160 206l22 5M158 226l22 1M320 206l-22 5M322 226l-22 1"
          />
          <ellipse className="muzzle" cx="240" cy="250" rx="42" ry="30" />
          <ellipse className="cheek" cx="188" cy="244" rx="13" ry="8" />
          <ellipse className="cheek" cx="292" cy="244" rx="13" ry="8" />
          <path className="nose" d="M230 232h20q-2 11-10 12-8-1-10-12z" />
          <g className="eyes-shut">
            <path d="M190 216q14 12 28 0" />
            <path className="lid-right" d="M262 216q14 12 28 0" />
          </g>
          <g className="eye-peek">
            <path className="eye" d="M262 217q14-13 28 0-14 8-28 0z" />
            <circle className="eye-light" cx="278" cy="214" r="2" />
          </g>
          <g className="eyes-open">
            <ellipse className="eye" cx="204" cy="212" rx="13" ry="15" />
            <ellipse className="eye" cx="276" cy="212" rx="13" ry="15" />
            <circle className="eye-light" cx="209" cy="206" r="4.5" />
            <circle className="eye-light" cx="281" cy="206" r="4.5" />
          </g>
          <path className="mouth-asleep" d="M232 258q8 5 16 0" />
          <path className="mouth-awake" d="M222 251q18 26 36 0-18 7-36 0z" />
        </g>
        <g className="paws">
          <ellipse className="fur" cx="196" cy="302" rx="30" ry="17" />
          <ellipse className="fur paw-right" cx="284" cy="302" rx="30" ry="17" />
          <path className="toes" d="M186 300v10M198 300v11M274 300v11M286 300v10" />
        </g>
        <g className="wave">
          <path className="fur" d="M300 262c20 4 46-22 50-54 2-16 26-14 26 4-2 44-36 86-70 86z" />
          <circle className="ear-in" cx="363" cy="206" r="8" />
        </g>

        <g className="letters">
          <text x="306" y="150">
            z
          </text>
          <text x="326" y="122">
            z
          </text>
          <text x="350" y="88">
            Z
          </text>
        </g>

        <rect className="stool" x="384" y="252" width="116" height="12" rx="6" />
        <path className="stool-legs" d="M402 264l-8 60M482 264l8 60" />
        <g className="noise">
          {[...RINGS, 'M499 130q14 15 15 36'].map((ring) => (
            <path key={ring} d={ring} />
          ))}
        </g>
        <g className="clock">
          <path className="clock-legs" d="M414 236l-10 16M470 236l10 16" />
          <path className="bell" d="M396 168a22 22 0 0 1 36-22zM488 168a22 22 0 0 0-36-22z" />
          <path className="hammer" d="M442 150v-14M434 134h16" />
          <circle className="clock-case" cx="442" cy="204" r="47" />
          <circle className="clock-face" cx="442" cy="204" r="37" />
          {seconds === null ? (
            <path className="clock-hands" d="M442 204v-22M442 204l15 9" />
          ) : (
            <text className="clock-text" x="442" y="217">
              {seconds}
            </text>
          )}
        </g>
      </g>
    </svg>
  );
}
