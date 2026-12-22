import { Rise } from "./PackagingAssembly";
import { Bottle, ShippingLabel } from "./PackagingProducts";

function Film() {
  const loose = "M90 90Q94 59 133 57H356Q386 57 400 80L447 148Q460 168 460 197V319Q460 357 418 357H161Q130 357 112 325L76 281Q66 270 70 231L74 166Z";
  const tight = "M129 100Q129 84 152 84H337Q355 84 365 98L399 134Q424 174 424 215V313Q424 338 380 338H192Q157 338 145 315L115 285Q105 277 105 251L105 183Z";
  return (
    <g opacity="0" strokeLinejoin="round">
      <animate attributeName="opacity" begin="1780ms" dur="480ms" to="1" fill="freeze" />
      <path d={loose} fill="#bce6f3" fillOpacity=".23" stroke="#f8ffff" strokeWidth="2">
        <animate attributeName="d" begin="1940ms" dur="880ms" values={loose + ";" + tight}
          calcMode="spline" keySplines=".39 0 .32 1" fill="freeze" />
      </path>
      <g opacity="0">
        <animate attributeName="opacity" begin="2390ms" dur="570ms" to="1" fill="freeze" />
        <path d="M129 100 168 144Q172 128 193 128H377Q394 128 400 139M168 144 147 212V313M147 215Q285 231 423 214"
          stroke="#fff" strokeWidth="1.7" opacity=".8" fill="none" />
        <path d="M137 92H349L387 126H179Z" fill="#fff" opacity=".14" />
        <path d="M119 174 145 206 148 304 112 259ZM160 310 201 138H226L183 323ZM336 133 283 333H292L346 133Z"
          fill="#fff" opacity=".25" />
        <path d="M150 306 182 322 229 327 181 329ZM419 301 366 327 407 319ZM110 244 140 290 111 262Z"
          fill="#efffff" opacity=".62" />
        <path d="M154 319Q174 333 204 331H377Q411 331 419 315" fill="none" stroke="#60998f" opacity=".65" />
      </g>
      <g transform="translate(308 252) scale(1.2)">
        <g opacity="0">
          <animate attributeName="opacity" begin="2860ms" dur="290ms" from="0" to="1" fill="freeze" />
          <animateTransform attributeName="transform" type="translate" begin="2860ms" dur="600ms"
            values="33 9;0 0" calcMode="spline" keySplines=".28 0 .22 1" fill="freeze" />
          <ShippingLabel />
        </g>
      </g>
    </g>
  );
}

function Group({ id }: { id: string }) {
  return (
    <>
      {[0, 1].map(row => [-1, 0, 1].map(col => (
        <g key={col} transform={`translate(${245 + row * 40 + col * 92} ${272 + row * 44})`}>
          <Rise begin={80 + row * 420 + (col + 1) * 120} from={-30} duration={680}>
            <g transform={`translate(${col * 40} ${row ? 20 : -20})`}>
              <animateTransform attributeName="transform" type="translate" begin="920ms" dur="980ms"
                from={`${col * 40} ${row ? 20 : -20}`} to="0 0" calcMode="spline" keySplines=".4 0 .36 1" fill="freeze" />
              <Bottle id={id} />
            </g>
          </Rise>
        </g>
      )))}
      <Film />
    </>
  );
}

function JuiceCarton() {
  return (
    <g>
      <path d="M-39-126-23-151H31L41-126V0H-39Z" fill="#f3b568" />
      <path d="M-39-126-23-151H31L22-126Z" fill="#ffe5b6" />
      <path d="M22-126 31-151 41-126V0H22Z" fill="#ce824c" />
      <path d="M22-126 31-138 41-126Z" fill="#99512c" />
      <rect x="-24" y="-158" width="56" height="8" rx="1" fill="#e69a54" />
      <path d="M-39-117H22V-48H-39Z" fill="#fffaf0" />
      <circle cx="-8" cy="-79" r="18" fill="#f5a443" />
      <path d="M-8-97Q-7-112 10-109Q9-96-8-97" fill="#44856c" />
      <path d="M-25-38H7M-25-31H-5" stroke="#fff6d8" strokeWidth="3" />
    </g>
  );
}

function Can({ id }: { id: string }) {
  return (
    <g>
      <path d="M-29-129H29L35-118V-14L30-5Q0 6-30-5L-35-14V-118Z" fill={`url(#${id}-steel)`} />
      <path d="M-35-111Q0-97 35-111V-17Q0-4-35-17Z" fill="#42749d" />
      <path d="M-35-60Q0-90 35-68V-44Q0-62-35-35Z" fill="#a0d4e4" />
      <path d="M-35-60Q0-90 35-68" fill="none" stroke="#fff" strokeWidth="3.5" />
      <path d="M-24-103V-24" stroke="white" opacity=".15" strokeWidth="10" />
      <ellipse cy="-129" rx="30" ry="8" fill="#b4bec6" stroke="#edf4f6" strokeWidth="3" />
      <ellipse cx="9" cy="-129" rx="9" ry="4" fill="#63717c" />
      <ellipse cx="-5" cy="-129" rx="9" ry="3" fill="none" stroke="white" strokeWidth="2" />
    </g>
  );
}

function SetBox({ id }: { id: string }) {
  return (
    <>
      <rect x="106" y="128" width="318" height="201" rx="8" fill="#416960" />
      <path d="M112 295H418L407 312H126Z" fill="#639d8b" />
      <g transform="translate(169 292) scale(.8)"><Rise begin={110} duration={900} from={-96}><Bottle id={id} /></Rise></g>
      <g transform="translate(266 303)"><Rise begin={470} duration={900} from={-96}><JuiceCarton /></Rise></g>
      <g transform="translate(362 303)"><Rise begin={830} duration={900} from={-96}><Can id={id} /></Rise></g>
      <g opacity="0">
        <animate attributeName="opacity" begin="1640ms" dur="520ms" to="1" fill="freeze" />
        <rect x="117" y="135" width="296" height="176" rx="8" fill="#e7ffff" opacity=".1" />
        <path d="M134 311 204 140H223L153 311ZM316 311 386 140H393L323 311Z" fill="#fff" opacity=".2" />
      </g>
      <path d="M106 128H125V302Q125 310 133 310H397Q405 310 405 302V128H424V322Q424 332 414 332H116Q106 332 106 322Z"
        fill="#80cbb2" />
      <Rise begin={1880} duration={980} from={-55}>
        <rect x="99" y="102" width="332" height="37" rx="6" fill="#bfebda" stroke="#e6fff6" />
        <path d="M245 102H285V139H245Z" fill="#468c7d" />
        <path d="M265 101C169 103 196 26 265 101C334 26 361 103 265 101Z"
          fill="none" stroke="#438979" strokeWidth="11" strokeLinejoin="round" />
        <rect x="249" y="88" width="32" height="20" rx="7" fill="#79bdab" />
      </Rise>
    </>
  );
}

export function Bundle({ id, group }: { id: string; group: boolean }) {
  return (
    <>
      <path d="M42 298 265 226 488 298 265 370ZM68 322 265 386 462 322M68 279V119M462 279V119"
        stroke="currentColor" opacity=".23" strokeDasharray="4 5" fill="none" />
      <ellipse cx="265" cy="320" rx="217" ry="57" fill={`url(#${id}-ambient)`} />
      {group ? <Group id={id} /> : <SetBox id={id} />}
    </>
  );
}
