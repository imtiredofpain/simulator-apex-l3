import { memo, useId, useState } from "react";
import { usePowerSavingStore } from "@shared/processes/power-saving/model/store";
import { useSetting } from "@features/Settings/model/hooks";
import type { levels } from "@shared/lib/packLevel";
import { Conveyor } from "./Conveyor";
import { Bundle } from "./Bundle";
import { ProductDefs } from "./PackagingProducts";
import { Assembly, Rise } from "./PackagingAssembly";

const scanStart = 5090;
const scanDuration = 590;

export type Scene = typeof levels[number]["tone"];
export type LoginAnimation = "assembly" | "classic" | "still";

export function useMotionBlocked() {
  const { value: powerMode } = useSetting<string>("powerSavingMode");
  const saving = usePowerSavingStore(state => state.enabled || state.signals.prefersReducedMotion);
  return saving || powerMode === "on" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// The two carton axes project to (68, 34) and (-68, 34) respectively.
function Carton({ x, y, id, accent = false, seal = false }: {
  x: number; y: number; id: string; accent?: boolean; seal?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y})`} strokeLinejoin="round">
      <g strokeWidth="1.25" stroke={accent ? '#c1f7e6' : '#f1f3f5'}>
        <path d="M0 0 65 32.5 0 65 -65 32.5Z" fill={accent ? '#c2efdf' : '#fcfcfc'} />
        <path d="M-65 32.5 0 65V128L-65 95.5Z" fill={accent ? `url(#${id}-mint)` : `url(#${id}-silver)`} />
        <path d="M0 65 65 32.5V95.5L0 128Z" fill={accent ? '#589e8a' : `url(#${id}-shade)`} />
      </g>
      <g opacity={seal ? 0 : 1}>
        {seal && <animate attributeName="opacity" begin="3220ms" dur="260ms" from="0" to="1" fill="freeze" />}
        <path d="M-39 19.5 26 52v14l6-6 7 .5V45.5L-26 13Z" fill="#222830" opacity=".14" />
        <path d="M-32.5 16.25 32.5 48.75" stroke="#1b222a" opacity=".28" />
      </g>
      <g opacity={seal ? 0 : 1} transform="matrix(1 .5 0 1 -56 57)">
        {seal && <animate attributeName="opacity" begin="3330ms" dur="260ms" from="0" to="1" fill="freeze" />}
        <rect width="25" height="22" rx="1" fill="#fff" opacity=".93" />
        <path d="M4 5H15M4 8H20M4 12V18M7 12V18M9 12V18M13 12V18M16 12V18M18 12V18M21 12V18" stroke="#37393f" strokeWidth="1.2" />
        {seal && (
          <g opacity="0">
            <animate attributeName="opacity" begin={scanStart + "ms"} dur={scanDuration + "ms"} values="0;1;1;0" fill="freeze" />
            <animateTransform attributeName="transform" type="translate" begin={scanStart + "ms"} dur={scanDuration + "ms"} calcMode="spline" keySplines=".42 0 .58 1" values="0 0;0 22" fill="freeze" />
            <path d="M-3 0H28" stroke="#52ffcb" strokeWidth="5" opacity=".36" />
            <path d="M-3 0H28" stroke="#078460" strokeWidth="1.5" />
          </g>
        )}
      </g>
      <path d="M45 96v-9m-3 5 3-5 3 2m4 3v-9m-3 5 3-5 3 2m-14 16 15-7.5" stroke="#283339" opacity=".62" strokeWidth="1.4" fill="none" />
    </g>
  );
}

const tiers = [
  [[265, 128], [197, 162], [333, 162], [265, 196]],
  [[265, 61], [197, 95], [333, 95], [265, 129]],
];

export const PackagingIllustration = memo(function PackagingIllustration({ mode, scene, className = "w-full max-w-[660px] lg:h-[clamp(320px,55vh,620px)]" }: {
  mode: LoginAnimation; scene?: Scene; className?: string;
}) {
  const id = useId();
  const blocked = useMotionBlocked();
  // Once interrupted, leave the current illustration at rest until an explicit replay.
  const [stopped, setStopped] = useState(blocked);
  if (blocked && !stopped) setStopped(true);
  const active = stopped || mode === "still" ? undefined : scene;
  const assemble = !active && mode === "assembly" && !stopped;
  const classic = !active && mode === "classic" && !stopped;
  const stacking = active === "pallet";
  return (
    <svg viewBox="0 0 530 416" aria-hidden data-scene={stopped ? "still" : active ?? mode} className={className}>
      <defs>
        <linearGradient id={`${id}-silver`} x2="0.9" y2="0.6">
          <stop stopColor="#f1f2f4" /><stop offset="1" stopColor="#cacdd2" />
        </linearGradient>
        <linearGradient id={`${id}-shade`} x2="1" y2="0.1">
          <stop stopColor="#91969e" /><stop offset="1" stopColor="#b6bbc3" />
        </linearGradient>
        <linearGradient id={`${id}-mint`} x2="1" y2="1">
          <stop stopColor="#b3e8d8" /><stop offset="1" stopColor="#7cc9b0" />
        </linearGradient>
        <radialGradient id={`${id}-ambient`}>
          <stop stopColor="#1c1c23" stopOpacity=".4" /><stop offset="1" stopColor="#1c1c23" stopOpacity="0" />
        </radialGradient>
        {active && !stacking && <ProductDefs id={id} />}
      </defs>
      {active === "unit" || active === "box" ? (
        <Conveyor id={id} box={active === "box"} />
      ) : active === "set" || active === "group" ? (
        <Bundle id={id} group={active === "group"} />
      ) : (
        <g>
          {assemble && (
            <ellipse cx="265" cy="298" rx="135" ry="55" fill={`url(#${id}-ambient)`} opacity=".55">
              <animate attributeName="opacity" begin="3320ms" dur="500ms" from=".55" to="0" fill="freeze" />
            </ellipse>
          )}
          <g opacity={assemble ? 0 : 1}>
            {assemble && <animate attributeName="opacity" begin="3400ms" dur="500ms" from="0" to="1" fill="freeze" />}
            <ellipse cx="268" cy="309" rx="223" ry="98" fill={`url(#${id}-ambient)`} />
            <g fill="none" stroke="currentColor" opacity=".24" strokeWidth=".8">
              <path d="m41 263 224 112 224-112-224-112zM70 310l194 97 195-97" strokeDasharray="3 5" />
              <path d="M121 293V90m288 203V90M65 252h-9m4-4v9m406-5h9m-5-4v9" />
              <path className={classic ? "drawing-guide" : undefined} d="M64 110l201-100 201 100" pathLength="1" strokeDasharray="1" />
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
          </g>
          {tiers.map((tier, layer) => (
            <g key={layer} className={classic ? (layer ? "carton-layer carton-upper" : "carton-layer") : undefined}>
              {tier.map(([x, y], position) => {
                const accent = layer === 1 && position === 3;
                if (assemble && accent) return null;
                const carton = <Carton key={position} id={id} x={x} y={y} accent={accent} />;
                if (stacking) {
                  return <Rise key={position} begin={160 + layer * 1370 + position * 215} from={-49} duration={820}>{carton}</Rise>;
                }
                return assemble
                  ? <Rise key={position} begin={3580 + layer * 500 + position * 105}>{carton}</Rise>
                  : carton;
              })}
            </g>
          ))}
          {assemble && <Assembly><Carton id={id} x={0} y={0} accent seal /></Assembly>}
        </g>
      )}
    </svg>
  );
});
