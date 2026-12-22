import { Bottle, capHeight, ShippingLabel } from "./PackagingProducts";
import { Lids } from "./PackagingAssembly";

const beltY = 290;
const travel = { begin: "120ms", dur: "2000ms", calcMode: "spline", keySplines: ".4 0 .4 1", fill: "freeze" } as const;

function Belt({ id }: { id: string }) {
  return (
    <>
      <path d="M37 388H493M24 290H506M265 15V390" stroke="currentColor" strokeDasharray="4 5" opacity=".17" />
      <ellipse cx="265" cy="377" rx="236" ry="33" fill={`url(#${id}-ambient)`} />
      <path d="M90 350V383H111V350M419 350V383H440V350" fill="#555e69" />
      <path d="M81 384H120M410 384H449" stroke="#383f47" strokeWidth="8" strokeLinecap="round" />
      <path d="M166 248V65Q166 48 183 48H255" stroke="#525962" strokeWidth="18" fill="none" />
      <path d="M161 248V64Q161 43 183 43H248" stroke="#a5adb6" strokeWidth="4" fill="none" />
      <rect x="36" y="235" width="458" height="126" rx="13" fill="#373e47" />
      <rect x="36" y="240" width="458" height="98" rx="9" fill="#909da9" />
      <svg x="41" y="243" width="448" height="92" overflow="hidden">
        <path d="M-144 46H448" stroke="#ccd4da" strokeWidth="92" strokeDasharray="22 2">
          <animateTransform attributeName="transform" type="translate" values="0 0;144 0" {...travel} />
        </path>
        <path d="M-144 46H448" stroke="#fff" opacity=".52" strokeWidth="92" strokeDasharray="3 21">
          <animateTransform attributeName="transform" type="translate" values="0 0;144 0" {...travel} />
        </path>
      </svg>
      {Array.from({ length: 18 }, (_, i) => (
        <g key={i} transform={`translate(${61 + i * 24} 349)`}>
          <circle r="6" fill="#87919d" /><circle r="2.7" fill="#494f56" />
        </g>
      ))}
    </>
  );
}

// Both the light cone and the scan line use the same endpoints on the target plane.
type Point = [number, number];
function Scan({ origin, from, to, line, begin, duration }: {
  origin: Point; from: Point; to: Point; line: Point; begin: number; duration: number;
}) {
  const sweep = { begin: begin + "ms", dur: duration + "ms", fill: "freeze", calcMode: "spline", keySplines: ".4 0 .5 1" } as const;
  const cone = ([x, y]: Point) => `M${origin}L${x} ${y}l${line}Z`;
  return (
    <g opacity="0">
      <animate attributeName="opacity" begin={begin - 100 + "ms"} dur={duration + 200 + "ms"}
        values="0;1;1;0" keyTimes="0;.19;.8;1" fill="freeze" />
      <path d={cone(from)} fill="#25ebb1" opacity=".28">
        <animate attributeName="d" {...sweep} values={`${cone(from)};${cone(to)}`} />
      </path>
      <g transform={`translate(${from})`} strokeLinecap="round">
        <animateTransform attributeName="transform" type="translate" {...sweep} values={`${from};${to}`} />
        <path d={`M0 0l${line}`} stroke="#71ffd9" strokeWidth="6" opacity=".72" />
        <path d={`M0 0l${line}`} stroke="#008464" strokeWidth="2" />
      </g>
    </g>
  );
}

function OverheadCamera({ box }: { box: boolean }) {
  const y = beltY - capHeight;
  return (
    <>
      {box
        ? <Scan origin={[265, 76]} from={[189, 208]} to={[265, 246]} line={[76, -38]} begin={2160} duration={1110} />
        : <Scan origin={[265, 76]} from={[250, y - 9]} to={[250, y + 9]} line={[30, 0]} begin={2160} duration={920} />}
      <path d="M226 51H304L294 77H236Z" fill="#303841" />
      <rect x="219" y="32" width="92" height="33" rx="8" fill="#474e57" stroke="#89929b" />
      <path d="M230 43h30m-30 6h21" stroke="#959fa9" strokeWidth="2" />
      <rect x="247" y="70" width="36" height="6" rx="3" fill="#82e6c6" />
      <circle cx="296" cy="49" r="4" fill="#a3aab3">
        <animate attributeName="fill" begin={box ? "3270ms" : "3080ms"} dur="220ms" to="#7dffcc" fill="freeze" />
      </circle>
    </>
  );
}

function SideCamera() {
  return (
    <>
      <Scan origin={[394, 292]} from={[286, 258]} to={[286, 288]} line={[44, -22]} begin={4470} duration={900} />
      <rect x="421" y="298" width="13" height="55" rx="4" fill="#4a535c" />
      <rect x="407" y="340" width="41" height="16" rx="5" fill="#798490" />
      <g transform="translate(394 292) rotate(21)">
        <path d="M0-12H22V12H0Z" fill="#272f38" />
        <path d="M1-9V9" stroke="#71e9c3" strokeWidth="4" strokeLinecap="round" />
        <rect x="12" y="-19" width="54" height="38" rx="7" fill="#444d59" stroke="#87929e" />
        <path d="M22-8h14M22-2h10" stroke="#96a6b0" strokeWidth="2" />
        <circle cx="54" r="4" fill="#a3aab3">
          <animate attributeName="fill" begin="5370ms" dur="220ms" to="#7dffcc" fill="freeze" />
        </circle>
      </g>
    </>
  );
}

// The projected base spans y=63..128, centred at 95.5. Align that entire
// footprint with the deck, including the shadow along both contact edges.
function LoadedBox({ id }: { id: string }) {
  return (
    <g transform="scale(1.3) translate(0 -95.5)" strokeLinejoin="round">
      <path d="M-69 96 0 61 69 96 0 131Z" fill="#243838" opacity=".28" />
      <path d="M0 0 65 32.5 0 65 -65 32.5Z" fill="#305b55" />
      {[0, 1, 2].map(row => [0, 1, 2].map(col => (
        <g key={col} transform={`translate(${(col - row) * 20} ${12.5 + (row + col) * 10})`}>
          <ellipse cy="3" rx="13" ry="7" fill={`url(#${id}-glass)`} />
          <use href={`#${id}-cap`} transform="translate(0 -2) scale(.38)" />
        </g>
      )))}
      <path d="M-65 32.5 0 65V128L-65 95.5Z" fill={`url(#${id}-mint)`} />
      <path d="M0 65 65 32.5V95.5L0 128Z" fill="#529887" />
      <path d="M-51 63V50m-4 3 4-3 4 7m7 11V55m-4 3 4-3 4 7m-20 5 21 10.5" stroke="#337364" strokeWidth="1.8" fill="none" />
      <g transform="matrix(.75 -.375 0 .75 15 69)"><ShippingLabel /></g>
      <Lids begin={3440} side={65} />
      <path d="M-39 19.5 26 52v14l6-6 7 .5V45.5L-26 13Z" fill="#253b3a" opacity="0">
        <animate attributeName="opacity" begin="4170ms" dur="240ms" to=".19" fill="freeze" />
      </path>
    </g>
  );
}

export function Conveyor({ id, box }: { id: string; box: boolean }) {
  return (
    <>
      <Belt id={id} />
      <g transform="translate(-144 0)">
        <animateTransform attributeName="transform" type="translate" values="-144 0;0 0" {...travel} />
        {box ? (
          <g transform={`translate(265 ${beltY})`}><LoadedBox id={id} /></g>
        ) : [-1, 0, 1, 2].map(position => (
          <g key={position} opacity={position === -1 ? 0 : 1} transform={`translate(${265 + position * 144} ${beltY})`}>
            {position === -1 && <animate attributeName="opacity" begin="1220ms" dur="620ms" from="0" to="1" fill="freeze" />}
            {position === 2 && <animate attributeName="opacity" begin="470ms" dur="550ms" from="1" to="0" fill="freeze" />}
            <Bottle id={id} />
          </g>
        ))}
      </g>
      <OverheadCamera box={box} />
      {box && <SideCamera />}
    </>
  );
}
