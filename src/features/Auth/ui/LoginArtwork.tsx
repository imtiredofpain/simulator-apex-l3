import { useEffect, useState } from "react";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { PackLevelIcon } from "@shared/components/PackLevel";
import { Button } from "@shared/components/ui/button";
import { levels } from "@shared/lib/packLevel";
import { PackagingIllustration, useMotionBlocked, type LoginAnimation, type Scene } from "./PackagingIllustration";

export function LoginArtwork({ mode }: { mode: LoginAnimation }) {
  const blocked = useMotionBlocked();
  const interactive = mode !== "still" && !blocked;
  const [current, setCurrent] = useState<{ scene?: Scene; play: number }>({ play: 0 });
  const [next, setNext] = useState<{ scene?: Scene } | null>(null);
  if (!interactive && (current.scene || next)) {
    setNext(null);
    setCurrent({ play: current.play });
  }

  // Let the old drawing fade out. Only the last request in a burst is played.
  useEffect(() => {
    if (!next) return;
    const timer = window.setTimeout(() => {
      setCurrent(({ play }) => ({ scene: next.scene, play: play + 1 }));
      setNext(null);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [next]);

  return (
    <aside className="auth-art relative row-span-2 hidden flex-col items-center justify-center overflow-hidden rounded-[17px] bg-background px-6 pb-8 pt-24 lg:flex">
      {interactive && (
        <div className="absolute right-6 top-6 z-20 flex items-center gap-2">
          {current.scene && (
            <Button type="button" size="sm" variant="ghost" className="rounded-full text-xs text-muted-foreground"
              onClick={() => setNext({})}>
              <ArrowLeft /> К началу
            </Button>
          )}
          <Button type="button" size="sm" variant="outline" aria-label="Повторить анимацию"
            className="group h-9 gap-2 rounded-full border-foreground/10 bg-card/80 text-xs font-medium text-foreground/80 shadow-sm hover:border-primary/30 hover:bg-card has-[>svg]:px-3.5"
            onClick={() => setNext(next ?? current)}>
            <RotateCcw className="size-4 text-primary motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:-rotate-45" />
            Повторить
          </Button>
        </div>
      )}
      <div className={`w-full max-w-[660px] transition-opacity duration-150 ${next ? "opacity-0" : "opacity-100"}`}>
        <PackagingIllustration key={current.play} mode={mode} scene={current.scene} />
      </div>
      <h2 className="text-center text-[clamp(22px,2.1vw,36px)] font-medium tracking-tight">
        Apex L3
      </h2>
      <ul className="mt-5 flex gap-1 xl:gap-3" aria-label="Уровни упаковки">
        {levels.map(({ id, name, label, tone }) => (
          <li key={id}>
            <button type="button" disabled={!interactive} title={label} aria-label={name + " — " + label}
              aria-pressed={interactive && (next ?? current).scene === tone}
              data-level={tone} onClick={() => setNext({ scene: tone })}
              className="level-option flex w-16 flex-col items-center gap-2 rounded-xl py-2 font-mono text-xs tracking-wide text-muted-foreground outline-none transition-colors enabled:cursor-pointer enabled:hover:bg-card/70 focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-card aria-pressed:text-[var(--pack-color)] aria-pressed:shadow-sm">
              <PackLevelIcon level={id} className="size-6" />
              {name}
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}
