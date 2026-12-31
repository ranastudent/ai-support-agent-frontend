/** The lights that hang on houses in Bangladesh during a wedding: x, y and color of each bulb. */
const COLORS = ['#ffce4f', '#ff8cc2', '#58dcd3'];
const STRANDS = [58, 104, 150, 196, 242, 288, 334].flatMap((x, strand) =>
  Array.from({ length: strand % 2 ? 4 : 6 }, (_, index) => ({
    x,
    y: 128 + index * 19,
    color: COLORS[(strand + index) % 3],
    delay: ((strand * 3 + index * 5) % 11) * -0.32,
  })),
);
const STRIPES = Array.from({ length: 8 }, (_, index) => 44 + index * 38);

/**
 * The same shop twice. By day it is open. By night the shutter is down, and the chat still answers.
 * `scene.css` shows one of them, so the picture follows the theme.
 */
export function ShopScene() {
  return (
    <svg className="scene" viewBox="0 0 480 440" aria-hidden="true">
      <defs>
        <clipPath id="scene-window">
          <path d="M0 440V190C0 80 92 0 240 0s240 80 240 190v250Z" />
        </clipPath>
      </defs>
      <g clipPath="url(#scene-window)">
        <rect className="scene-sky" width="480" height="440" />
        <g className="day">
          <path
            className="scene-cloud"
            d="M20 96h92a18 18 0 0 0-22-26 28 28 0 0 0-52 4 16 16 0 0 0-18 22Z"
          />
        </g>
        <g className="night" fill="#fff">
          {[
            [70, 90],
            [128, 48],
            [196, 74],
            [262, 30],
            [318, 82],
            [440, 150],
            [418, 210],
          ].map(([cx, cy]) => (
            <circle key={cx} cx={cx} cy={cy} r="1.8" />
          ))}
        </g>
        <circle className="scene-sun" cx="384" cy="92" r="38" />
        <path className="scene-moon" d="M392 54a40 40 0 1 0 30 62 34 34 0 0 1-30-62Z" />
        <rect className="scene-road" y="392" width="480" height="48" />

        <rect className="scene-wall" x="52" y="150" width="288" height="242" />
        <rect className="scene-sign" x="92" y="92" width="208" height="46" rx="6" />
        <text className="scene-name" x="196" y="124" textAnchor="middle">
          মেঘলা টি হাউস
        </text>

        <rect className="scene-inside" x="76" y="196" width="240" height="120" />
        <g className="day">
          <path className="scene-shelf" d="M76 246h240" />
          {[92, 118, 144, 236, 262, 288].map((x, index) => (
            <rect
              key={x}
              x={x}
              y="216"
              width="18"
              height="28"
              rx="3"
              fill={['#c2136b', '#006a6c', '#ffc42e'][index % 3]}
            />
          ))}
          {/* The owner */}
          <path d="M160 316v-24a36 36 0 0 1 72 0v24Z" fill="#c2136b" />
          <circle cx="196" cy="236" r="22" fill="#9a5a34" />
          <path d="M173 234a23 23 0 0 1 46 0c-8-9-14-11-23-11s-15 2-23 11Z" fill="#221047" />
          <path
            d="M187 243q9 8 18 0"
            fill="none"
            stroke="#fff"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
        <g className="night">
          <rect x="76" y="196" width="240" height="120" fill="#6c58b8" />
          <path
            d="M76 212h240M76 228h240M76 244h240M76 260h240M76 276h240M76 292h240M76 308h240"
            stroke="#53429a"
            strokeWidth="3"
          />
          <rect x="164" y="244" width="64" height="28" rx="5" fill="#0f0926" />
          <text x="196" y="263" textAnchor="middle" className="scene-closed">
            closed
          </text>
        </g>
        <rect className="scene-counter" x="60" y="316" width="272" height="76" />
        <path className="scene-line" d="M60 340h272M128 340v52M196 340v52M264 340v52" />

        {STRIPES.map((x, index) => (
          <path
            key={x}
            className={index % 2 ? 'scene-awning-b' : 'scene-awning-a'}
            d={`M${x} 150h38v36a19 19 0 0 1-38 0Z`}
          />
        ))}

        <g className="night">
          {STRANDS.map(({ x, y, color, delay }) => (
            <circle
              key={`${x}-${y}`}
              className="bulb"
              cx={x}
              cy={y}
              r="5"
              fill={color}
              style={{ animationDelay: `${delay}s`, color }}
            />
          ))}
        </g>
      </g>

      {/* The phone of a customer */}
      <g className="scene-chat">
        <path
          className="scene-ask"
          d="M300 214h146a14 14 0 0 1 14 14v28a14 14 0 0 1-14 14H314a14 14 0 0 1-14-14Z"
          transform="translate(760 0) scale(-1 1)"
        />
        <text className="scene-ask-text" x="380" y="248" textAnchor="middle">
          Clay cups?
        </text>
        <path
          className="scene-answer"
          d="M274 290a14 14 0 0 1 14-14h158a14 14 0 0 1 14 14v62a14 14 0 0 1-14 14H274Z"
          transform="translate(0 6)"
        />
        <rect className="scene-proof" x="288" y="300" width="124" height="22" rx="4" />
        <text className="scene-answer-text" x="294" y="316">
          650 taka for six
        </text>
        <text className="scene-time day" x="290" y="352">
          Answered 2:14 pm
        </text>
        <text className="scene-time night" x="290" y="352">
          Answered 2:14 am
        </text>
      </g>
    </svg>
  );
}
