import type { ReactNode } from "react";

type IconProps = { className?: string };

function Outline({ children, className }: IconProps & { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {children}
    </svg>
  );
}

// Each part starts with the same clock. The final frame is the original outline.
function Move({
  attr,
  values,
  duration = 640,
  times,
}: {
  attr: string;
  values: string;
  duration?: number;
  times?: string;
}) {
  const segments = values.split(";").length - 1;
  const props = {
    begin: "indefinite",
    restart: "whenNotActive",
    dur: duration + "ms",
    values,
    calcMode: "spline",
    keyTimes: times,
    keySplines: Array(segments).fill(".35 0 .22 1").join(";"),
  };
  if (attr === "translate" || attr === "rotate") {
    return <animateTransform attributeName="transform" type={attr} {...props} />;
  }
  return <animate attributeName={attr} {...props} />;
}

export function OverviewIcon(props: IconProps) {
  return (
    <Outline {...props}>
      {[3, 14].map((x, i) => {
        const cut = i ? [8, 13, 7.5, 8] : [12, 7, 12.5, 12];
        return (
          <g key={x}>
            <rect x={x} y="3" width="7" height={cut[0] - 3} rx="1.4">
              <Move attr="height" values={cut.map((y) => y - 3).join(";")} />
            </rect>
            <rect x={x} y={cut[0] + 4} width="7" height={17 - cut[0]} rx="1.4">
              <Move attr="y" values={cut.map((y) => y + 4).join(";")} />
              <Move attr="height" values={cut.map((y) => 17 - y).join(";")} />
            </rect>
          </g>
        );
      })}
    </Outline>
  );
}

export function TasksIcon(props: IconProps) {
  return (
    <Outline {...props}>
      <path d="M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2" />
      <rect x="8" y="2" width="8" height="4" rx="1.5">
        <Move attr="y" values="2;3.5;1.6;2" duration={470} />
      </rect>
      {[11, 16].map((y, i) => (
        <g key={y}>
          <path d={`M8 ${y}h.1`} />
          <path d={`M12 ${y}h4`}>
            <Move
              attr="stroke-dasharray"
              values="4 5;0 5;4 5;4 5"
              times={i ? "0;.44;.92;1" : "0;.25;.69;1"}
            />
          </path>
        </g>
      ))}
    </Outline>
  );
}

export function GenerateIcon(props: IconProps) {
  return (
    <Outline {...props}>
      <path d="m6 8-4 4 4 4">
        <Move attr="translate" values="0 0;3 0;-.8 0;0 0" />
      </path>
      <path d="m18 8 4 4-4 4">
        <Move attr="translate" values="0 0;-3 0;.8 0;0 0" />
      </path>
      <path d="m14.5 4-5 16">
        <Move attr="d" values="M14.5 4L9.5 20;M12 12L12 12;M15 3L9 21;M14.5 4L9.5 20" />
      </path>
    </Outline>
  );
}

export function ScannerIcon(props: IconProps) {
  return (
    <Outline {...props}>
      <path d="M3 7V5a2 2 0 0 1 2-2h2m10 0h2a2 2 0 0 1 2 2v2M3 17v2a2 2 0 0 0 2 2h2m10 0h2a2 2 0 0 0 2-2v-2" />
      <path d="M6 12h12">
        <Move attr="translate" values="0 0;0 -6;0 6;0 0" times="0;.24;.72;1" duration={730} />
      </path>
    </Outline>
  );
}

export function PackageIcon(props: IconProps) {
  // The two flaps share a seam when closed and pivot around opposite edges.
  const flap = (hinge: string, openEdge: string) => {
    const closed = hinge + "L16.5 9.5L7.5 4.5Z";
    const open = hinge + openEdge + "Z";
    return (
      <path d={closed}>
        <Move attr="d" values={[closed, open, open, closed].join(";")} times="0;.37;.57;1" />
      </path>
    );
  };
  return (
    <Outline {...props}>
      <g>
        <Move attr="translate" values="0 0;0 1.3;0 1.3;0 0" times="0;.37;.57;1" />
        <path d="M3 7v10l9 5 9-5V7L12 2 3 7l9 5 9-5M12 12v10" />
        {flap("M3 7L12 12", "L10 8L1 3")}
        {flap("M12 2L21 7", "L23 4L14 -1")}
      </g>
    </Outline>
  );
}

export function AuditIcon(props: IconProps) {
  return (
    <Outline {...props}>
      <path d="M3 11a9 9 0 1 1 2.4 7.1M3 6v5h5" />
      <path d="M12 7v5l3 2">
        <Move attr="d" values="M12 7v5l3 2;M12 7v5l-3 2;M12 7v5l3 2" times="0;.48;1" />
      </path>
    </Outline>
  );
}

export function LogIcon(props: IconProps) {
  return (
    <Outline {...props}>
      {[5, 12, 19].map((y, i) => (
        <g key={y}>
          <path d={`M3 ${y}h1m4 0h1`} />
          <path d={`M13 ${y}h8`}>
            <Move
              attr="stroke-dasharray"
              values="8 10;0 10;8 10;8 10"
              times={["0;.23;.61;1", "0;.37;.77;1", "0;.51;.95;1"][i]}
            />
          </path>
        </g>
      ))}
    </Outline>
  );
}

export function ControlsIcon(props: IconProps) {
  return (
    <Outline {...props}>
      {[15, 8, 16].map((x, i) => {
        const y = 5 + i * 7;
        const line = (at: number) => `M3 ${y}H${at - 3}M${at} ${y - 2}V${y + 2}M${at} ${y}H21`;
        return (
          <path key={y} d={line(x)}>
            <Move
              attr="d"
              values={[x, 24 - x, x].map(line).join(";")}
              times={["0;.36;1", "0;.48;1", "0;.56;1"][i]}
            />
          </path>
        );
      })}
    </Outline>
  );
}

export function StackIcon(props: IconProps) {
  return (
    <Outline {...props}>
      {[
        [12, 2],
        [7, 10.5],
        [17, 10.5],
      ].map(([x, y], i) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d="M0 0 5 3v5l-5 3-5-3V3ZM-5 3l5 3 5-3M0 6v5">
            <Move
              attr="translate"
              values={["0 0;0 -2;0 .3;0 0", "0 0;-1.5 .8;.2 0;0 0", "0 0;1.5 .8;-.2 0;0 0"][i]}
            />
          </path>
        </g>
      ))}
    </Outline>
  );
}

export function ReportsIcon(props: IconProps) {
  return (
    <Outline {...props}>
      <path d="M5 7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2">
        <Move attr="rotate" values="0 12 18;-12 12 18;1 12 18;0 12 18" />
      </path>
      <path d="M15 2h-4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8ZM15 2v6h6">
        <Move attr="rotate" values="0 12 18;9 12 18;-1 12 18;0 12 18" />
      </path>
    </Outline>
  );
}
