import type { ReactNode } from "react";

// Coordinates in the same isometric projection as the pallet. Each flap rotates
// about its own hinge, so its free edge follows a circular arc in 3D.
const edges = ["backLeft", "frontRight", "backRight", "frontLeft"] as const;
type Edge = typeof edges[number];

function project(edge: Edge, side: number, along: number, inward: number, height: number) {
  const offset = edge.startsWith("front") ? side - inward : inward;
  const [u, v] = edge === "backLeft" || edge === "frontRight" ? [offset, along] : [along, offset];
  return `${(u - v).toFixed(2)},${((u + v) / 2 - height).toFixed(2)}`;
}

function panel(edge: Edge, side: number, base: number, length: number, angle: number, hinge = 0) {
  const radians = angle * Math.PI / 180;
  const reach = hinge + length * Math.cos(radians);
  const height = base + length * Math.sin(radians);
  return [
    project(edge, side, 0, hinge, base),
    project(edge, side, side, hinge, base),
    project(edge, side, side, reach, height),
    project(edge, side, 0, reach, height),
  ].join(" ");
}

const steps = Array.from({ length: 33 }, (_, i) => (1 - Math.cos(Math.PI * i / 32)) / 2);
const foldStart = 2360;
const sealedAt = 3090;
const sealDuration = 170;
const cartonColors = ["#8cc6b6", "#9fd3c4", "#abe2d0", "#c2efdf"];

function Fold({ frames, begin, duration, fill }: {
  frames: string[]; begin: number; duration: number; fill: string;
}) {
  return (
    <polygon points={frames[0]} fill={fill} strokeLinejoin="round" strokeWidth=".6" stroke="#f1fff8">
      <animate attributeName="points" begin={begin + "ms"} dur={duration + "ms"}
        values={frames.join(";")} fill="freeze" />
    </polygon>
  );
}

function Wall({ edge, fill }: { edge: Edge; fill: string }) {
  const begin = edge.startsWith("front") ? 1700 : 1570;
  const wall = steps.map(t => panel(edge, 65, -63, 63, 180 - 90 * t));
  // Keep the rear flaps behind the products until the walls are upright.
  // Their hinges follow the top edge of the rotating wall.
  const flap = steps.map(t => {
    const angle = Math.PI * (1 - t / 2);
    return panel(edge, 65, 63 * (Math.sin(angle) - 1), 32.5, 145 * t, 63 * Math.cos(angle));
  });
  return (
    <>
      <Fold frames={wall} begin={begin} duration={660} fill={fill} />
      <g>
        <set attributeName="visibility" to="hidden" begin={foldStart + "ms"} fill="freeze" />
        <Fold frames={flap} begin={begin} duration={660} fill={cartonColors[edges.indexOf(edge)]} />
      </g>
    </>
  );
}

export function Rise({ begin, children, from = -32, duration = 540 }: {
  begin: number; children: ReactNode; from?: number; duration?: number;
}) {
  return (
    <g opacity="0" transform={`translate(0 ${from})`}>
      <animate attributeName="opacity" begin={begin + "ms"} dur="270ms" from="0" to="1"
        calcMode="spline" keySplines=".36 0 .4 1" fill="freeze" />
      <animateTransform attributeName="transform" type="translate" begin={begin + "ms"} dur={duration + "ms"}
        values={`0 ${from};0 0`} calcMode="spline" keySplines=".35 0 .25 1" fill="freeze" />
      {children}
    </g>
  );
}

export function Lids({ side, begin }: { side: number; begin: number }) {
  const fills = side === 65 ? cartonColors : ["#aebac1", "#dce6eb", "#e7edf1", "#ffffff"];
  return edges.map((edge, index) => (
    <Fold key={edge} frames={steps.map(t => panel(edge, side, 0, side / 2, 145 * (1 - t)))}
      fill={fills[index]} begin={begin + Math.floor(index / 2) * (side === 65 ? 225 : 200)} duration={side === 65 ? 510 : 440} />
  ));
}

function Product({ x, y, order }: { x: number; y: number; order: number }) {
  const begin = order * 85;
  return (
    <g transform={`translate(${x} ${y})`}>
      <g transform={`translate(${x * 0.53} ${(y - 18) * 0.55})`}>
        <animateTransform attributeName="transform" type="translate" begin="900ms" dur="760ms" fill="freeze"
          values={`${x * 0.53} ${(y - 18) * 0.55};0 0`} calcMode="spline" keySplines=".4 0 .35 1" />
        <Rise begin={begin} from={-10} duration={405}>
          <path d="M-28 14 0 0 28 14 0 28Z" fill="#435b60" />
          <path d="M-28 14 0 28v46l-28-14Z" fill="#fafbfc" />
          <path d="M0 28 28 14v46L0 74Z" fill="#a2afb9" />
          <path d="M-28 51 0 65v9l-28-14Z" fill="#56b69b" />
          <path d="M0 65 28 51v9L0 74Z" fill="#277863" />
          <g transform="matrix(1 .5 0 1 -23 25)">
            <path d="M0 14 7 0h4l7 14h-4L9 4 4 14Z M6 14l3-6 3 6Z" fill="#227963" />
            <path d="M1 20H17M1 23H12" stroke="#9eacb4" strokeWidth="1.25" />
          </g>
          <path transform="matrix(1 -.5 0 1 6 46)" d="M0 0h14M0 3h10M0 6v6m2-6v6m3-6v6m2-6v6m1-6v6m3-6v6m2-6v6"
            stroke="#405161" strokeWidth=".85" />
          <Lids begin={185 + begin} side={28} />
        </Rise>
      </g>
    </g>
  );
}

function UnsealedCarton() {
  return (
    <g>
      <set attributeName="display" to="none" begin={sealedAt + sealDuration + "ms"} fill="freeze" />
      <Rise begin={1390} from={0}>
        <path d="M0 63 65 95.5 0 128 -65 95.5Z" fill="#699e91" />
        <Wall edge="backLeft" fill="#538e7c" />
        <Wall edge="backRight" fill="#79b8a5" />
      </Rise>
      <g transform="translate(0 -25)">
        <animateTransform attributeName="transform" type="translate" begin="1530ms" dur="720ms"
          values="0 -25;0 15" calcMode="spline" keySplines=".38 0 .35 1" fill="freeze" />
        <Product x={0} y={2.5} order={0} />
        <Product x={-32} y={18.5} order={1} />
        <Product x={32} y={18.5} order={2} />
        <Product x={0} y={34.5} order={3} />
      </g>
      <Rise begin={1390} from={0}>
        <Wall edge="frontLeft" fill="#93d4be" />
        <Wall edge="frontRight" fill="#589e8a" />
      </Rise>
      <g visibility="hidden">
        <set attributeName="visibility" to="visible" begin={foldStart + "ms"} fill="freeze" />
        <Lids begin={foldStart + 40} side={65} />
      </g>
    </g>
  );
}

// Both camera tracks share their stops so the carton stays centred during each zoom.
function cameraTrack(times: number[]) {
  const end = times[times.length - 1];
  return {
    dur: end + "ms",
    keyTimes: times.map(t => t / end).join(";"),
    calcMode: "spline" as const,
    keySplines: times.slice(1).map(() => ".42 0 .36 1").join(";"),
    fill: "freeze" as const,
  };
}

const zoom = [0, 800, 1620, 3370, 4350];

// Follow the same mint carton from the close-up to its final position on the top tier.
export function Assembly({ children }: { children: ReactNode }) {
  return (
    <g transform="translate(265 170)">
      <animateTransform attributeName="transform" type="translate" {...cameraTrack([...zoom, 4550, 5150])}
        values="265 170;265 170;265 124;265 124;265 67;265 67;265 129" />
      <g transform="scale(2.32)">
        <animateTransform attributeName="transform" type="scale" {...cameraTrack(zoom)}
          values="2.32;2.32;1.52;1.52;1" />
        <UnsealedCarton />
        <g opacity="0">
          <animate attributeName="opacity" begin={sealedAt + "ms"} dur={sealDuration + "ms"} from="0" to="1" fill="freeze" />
          {children}
        </g>
      </g>
    </g>
  );
}
