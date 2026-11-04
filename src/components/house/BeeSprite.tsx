/** Hand-drawn style bee (gouache picture-book look), animatable wings. */
export function BeeSprite({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 96" className={className} aria-hidden focusable="false">
      {/* back wing */}
      <g className="bee-wing bee-wing--back" style={{ transformOrigin: "58px 40px" }}>
        <path
          d="M58 40 C 44 10, 70 2, 76 18 C 80 30, 70 38, 58 40 Z"
          fill="var(--paper)"
          fillOpacity="0.85"
          stroke="var(--ink)"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </g>
      {/* stinger */}
      <path d="M17 54 L 6 57 L 17 61 Z" fill="var(--ink)" />
      {/* body */}
      <path
        d="M16 56 C 16 40, 34 33, 54 34 C 74 35, 84 44, 84 56 C 84 69, 70 76, 50 76 C 30 76, 16 70, 16 56 Z"
        fill="var(--honey)"
        stroke="var(--ink)"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {/* stripes (slightly wobbly) */}
      <path d="M34 37 C 30 48, 30 64, 35 74" fill="none" stroke="var(--ink)" strokeWidth="6.5" strokeLinecap="round" />
      <path d="M52 34.5 C 48 47, 48 64, 53 76" fill="none" stroke="var(--ink)" strokeWidth="6.5" strokeLinecap="round" />
      <path d="M69 37 C 66 47, 66 64, 70 73" fill="none" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" />
      {/* head */}
      <circle cx="92" cy="52" r="15" fill="var(--honey)" stroke="var(--ink)" strokeWidth="2.6" />
      <circle cx="97" cy="49" r="2.6" fill="var(--ink)" />
      <circle cx="98" cy="48" r="0.9" fill="var(--paper)" />
      <path d="M95 58 C 98 61, 102 60, 104 57" fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" />
      <circle cx="88" cy="57" r="3" fill="var(--rust)" fillOpacity="0.45" />
      {/* antennae */}
      <path d="M90 38 C 88 28, 84 24, 80 22" fill="none" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M97 38 C 99 28, 104 23, 108 22" fill="none" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="80" cy="22" r="2.6" fill="var(--ink)" />
      <circle cx="108" cy="22" r="2.6" fill="var(--ink)" />
      {/* front wing */}
      <g className="bee-wing" style={{ transformOrigin: "52px 38px" }}>
        <path
          d="M52 38 C 30 14, 46 -2, 60 10 C 68 18, 64 32, 52 38 Z"
          fill="var(--paper)"
          fillOpacity="0.92"
          stroke="var(--ink)"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M52 34 C 50 24, 52 16, 56 12" fill="none" stroke="var(--ink)" strokeWidth="1.2" strokeOpacity="0.5" />
      </g>
    </svg>
  );
}
