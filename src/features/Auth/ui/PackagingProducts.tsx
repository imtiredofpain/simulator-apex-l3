// Coordinates are relative to the centre of the base on the belt.
export const capHeight = 172;

export function ProductDefs({ id }: { id: string }) {
  return (
    <>
      <linearGradient id={`${id}-glass`}>
        <stop stopColor="#328e84" /><stop offset=".09" stopColor="#80cbb8" />
        <stop offset=".26" stopColor="#d6f7e9" /><stop offset=".48" stopColor="#a1e2cf" />
        <stop offset=".8" stopColor="#51b09f" /><stop offset=".94" stopColor="#268675" />
        <stop offset="1" stopColor="#64b5a2" />
      </linearGradient>
      <linearGradient id={`${id}-paper`}>
        <stop stopColor="#d5e0e1" /><stop offset=".21" stopColor="#fff" />
        <stop offset=".56" stopColor="#fafdfd" /><stop offset="1" stopColor="#b8cbcb" />
      </linearGradient>
      <linearGradient id={`${id}-steel`}>
        <stop stopColor="#87919b" /><stop offset=".17" stopColor="#d2dbe1" />
        <stop offset=".33" stopColor="#fbfcfd" /><stop offset=".64" stopColor="#b9c3cf" />
        <stop offset=".9" stopColor="#88929d" /><stop offset="1" stopColor="#a8b2bc" />
      </linearGradient>
      <g id={`${id}-cap`}>
        <path d="M-22 0H22V13C22 30-22 30-22 13Z" fill="#17675e" />
        <path d="M-19 7v9m4-7v10m5-8v10m5-9v10m5-10v10m5-10v10m5-11v10m5-12v10m4-12v9"
          stroke="#54a494" strokeWidth="2" />
        <ellipse rx="22" ry="13" fill="#56b09c" stroke="#dcfff2" />
        <ellipse rx="19" ry="11" fill="#f2fffc" />
        {/* Illustrative Data Matrix with a solid L and alternating opposite edges. */}
        <path transform="translate(-12 -7.2) scale(2 1.2)" fill="#142d32" fillRule="evenodd"
          d="M0 0h1v11h11v1H0ZM2 0h1v1H2ZM4 0h1v1H4ZM6 0h1v1H6ZM8 0h1v1H8ZM10 0h1v1h-1Z
          M11 1h1v1h-1ZM11 3h1v1h-1ZM11 5h1v1h-1ZM11 7h1v1h-1ZM11 9h1v1h-1Z
          M1 2h2v1H1ZM3 1h1v1H3ZM5 2h2v2H5ZM7 1h1v2H7ZM9 2h1v2H9ZM2 4h2v2H2Z
          M4 5h2v1H4ZM7 4h1v3H7ZM9 5h2v1H9ZM1 7h2v1H1ZM4 7h1v3H4ZM5 8h2v1H5Z
          M8 7h2v2H8ZM2 9h1v2H2ZM6 10h2v1H6ZM9 10h1v1H9Z" />
      </g>
    </>
  );
}

export function Bottle({ id }: { id: string }) {
  return (
    <g>
      <ellipse cy="2" rx="46" ry="18" fill="#142e32" opacity=".19" />
      <path d="M-16-161V-140C-16-119-43-122-43-93V-82Q-40-77-42-72V-33Q-39-29-43-22V-9
        C-43 13-27 17-17 13Q0 23 17 13C27 17 43 13 43-9V-22Q39-29 42-33V-72Q40-77 43-82V-93
        C43-122 16-119 16-140V-161Z" fill={`url(#${id}-glass)`} stroke="#408f85" strokeWidth=".8" />
      <path d="M-41-10C-36 11 36 11 41-10Q41 9 23 12L15 7Q0 23-15 7L-23 12Q-41 9-41-10"
        fill="#236d61" opacity=".45" />
      <path d="M-40-98C-39-78 39-78 40-98M-41-21C-37-4 37-4 41-21M-17-138Q0-129 17-138"
        fill="none" stroke="#e1fff6" strokeWidth="2.2" opacity=".75" />
      <path d="M-19-148Q0-133 19-148" stroke="#287766" fill="none" strokeWidth="4" />
      <path d="M-31-97C-31-112-15-113-12-125M-30-22V-9" fill="none" stroke="#fff" strokeWidth="5"
        strokeLinecap="round" opacity=".78" />
      <path d="M-43-87C-35-66 35-66 43-87V-33C35-9-35-9-43-33Z" fill={`url(#${id}-paper)`} />
      <path d="M-43-41C-35-17 35-17 43-41V-33C35-9-35-9-43-33Z" fill="#277c71" />
      <path d="M-16-42-4-65H4L16-42H8L0-58-8-42ZM-6-42 0-53 6-42Z" fill="#218574" />
      <path d="M-13-37H13" stroke="#90b4b1" strokeWidth="2" />
      <use href={`#${id}-cap`} y={-capHeight} />
    </g>
  );
}

// The same generic shipping label is applied to film and corrugated cardboard.
export function ShippingLabel() {
  return (
    <g>
      <rect width="48" height="36" rx="2" fill="#fff" stroke="#cdd8d8" strokeWidth=".7" />
      <path d="M6 6h21M6 11h34M6 17v14m4-14v14m4-14v14m7-14v14m5-14v14m3-14v14m6-14v14m6-14v14"
        stroke="#343e48" strokeWidth="2" />
      <path d="M16 17v14m17-14v14m6-14v14" stroke="#343e48" />
    </g>
  );
}
