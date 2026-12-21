// The two carton axes project to (68, 34) and (-68, 34) respectively.
function Carton({ x, y, accent = false }: { x: number; y: number; accent?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`} strokeLinejoin="round">
      <g strokeWidth="1.25" stroke={accent ? '#c1f7e6' : '#f1f3f5'}>
        <path d="M0 0 65 32.5 0 65 -65 32.5Z" fill={accent ? '#c2efdf' : '#fcfcfc'} />
        <path d="M-65 32.5 0 65V128L-65 95.5Z" fill={accent ? 'url(#mint)' : 'url(#silver)'} />
        <path d="M0 65 65 32.5V95.5L0 128Z" fill={accent ? '#589e8a' : 'url(#shade)'} />
      </g>
      <path d="M-39 19.5 26 52v14l6-6 7 .5V45.5L-26 13Z" fill="#222830" opacity=".14" />
      <path d="M-32.5 16.25 32.5 48.75" stroke="#1b222a" opacity=".28" />
      <g transform="matrix(1 .5 0 1 -56 57)">
        <rect width="25" height="22" rx="1" fill="#fff" opacity=".93" />
        <path d="M4 5H15M4 8H20M4 12V18M7 12V18M9 12V18M13 12V18M16 12V18M18 12V18M21 12V18" stroke="#37393f" strokeWidth="1.2" />
      </g>
      <path d="M45 96v-9m-3 5 3-5 3 2m4 3v-9m-3 5 3-5 3 2m-14 16 15-7.5" stroke="#283339" opacity=".62" strokeWidth="1.4" fill="none" />
    </g>
  );
}

export function PackagingIllustration() {
  return (
    <svg viewBox="0 0 530 416" aria-hidden className="w-full max-w-[660px] lg:h-[clamp(320px,55vh,620px)]">
      <defs>
        <linearGradient id="silver" x2="0.9" y2="0.6">
          <stop stopColor="#f1f2f4" /><stop offset="1" stopColor="#cacdd2" />
        </linearGradient>
        <linearGradient id="shade" x2="1" y2="0.1">
          <stop stopColor="#91969e" /><stop offset="1" stopColor="#b6bbc3" />
        </linearGradient>
        <linearGradient id="mint" x2="1" y2="1">
          <stop stopColor="#b3e8d8" /><stop offset="1" stopColor="#7cc9b0" />
        </linearGradient>
        <radialGradient id="ambient">
          <stop stopColor="#1c1c23" stopOpacity=".4" /><stop offset="1" stopColor="#1c1c23" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="268" cy="309" rx="223" ry="98" fill="url(#ambient)" />
      <g fill="none" stroke="currentColor" opacity=".24" strokeWidth=".8">
        <path d="m41 263 224 112 224-112-224-112zM70 310l194 97 195-97" strokeDasharray="3 5" />
        <path d="M121 293V90m288 203V90M65 252h-9m4-4v9m406-5h9m-5-4v9" />
        <path className="drawing-guide" d="M64 110l201-100 201 100" pathLength="1" strokeDasharray="1" />
      </g>
      <g transform="translate(265 199)" strokeLinejoin="round">
        <path d="M-144 86 0 158 144 86v8L0 166l-144-72Z" fill="#36383e" />
        {[-1, 1].map(side => (
          <g key={side} transform={`scale(${side} 1)`} fill={side < 0 ? '#5d6066' : '#34373e'}>
            <path d="M0 145 144 73v9L0 154Z" fill="#1c1e22" />
            {[0, 62, 124].map(x => (
              <path key={x} d="M0 0 20-10V5L0 15Z" transform={`translate(${x} ${145 - x / 2})`} />
            ))}
            <path d="M0 136 144 64v11L0 147Z" />
          </g>
        ))}
        <path d="M-144 64 0-8 144 64 0 136Z" fill="#747880" stroke="#afb2b7" />
      </g>
      <g className="carton-layer">
        <Carton x={265} y={128} />
        <Carton x={197} y={162} />
        <Carton x={333} y={162} />
        <Carton x={265} y={196} />
      </g>
      <g className="carton-layer carton-upper">
        <Carton x={265} y={61} />
        <Carton x={197} y={95} />
        <Carton x={333} y={95} />
        <Carton x={265} y={129} accent />
      </g>
    </svg>
  );
}
