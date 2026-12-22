import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { RotateCcw } from "lucide-react";
import { Button } from "@shared/components/ui/button";
import { PackagingIllustration, useMotionBlocked, type LoginAnimation } from "@features/Auth/ui/PackagingIllustration";
import type { CustomRendererProps } from "../../model/registry";

type Props = CustomRendererProps<LoginAnimation, Record<string, unknown>>;

export function LoginAnimationControl({ id, value, disabled, onChange }: Props) {
  const { t } = useTranslation();
  const [replay, setReplay] = useState(0);
  const picker = useRef<HTMLFieldSetElement>(null);
  const revealPreview = () => picker.current?.scrollIntoView({ block: "nearest" });
  const blocked = useMotionBlocked();
  const animated = value !== "still";
  const label = (key: string) => t("settings.appearance.login." + key);

  return (
    <fieldset ref={picker} disabled={disabled} className="min-w-0 space-y-3">
      <legend className="mb-2 text-sm">{label("animation")}</legend>
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
        {(["assembly", "classic", "still"] as const).map(mode => (
          <label key={mode} className="relative flex min-h-9 cursor-pointer items-center justify-center rounded-lg px-1 text-center text-xs text-muted-foreground has-checked:bg-card has-checked:font-medium has-checked:text-primary has-checked:shadow-sm has-focus-visible:ring-2 has-focus-visible:ring-ring sm:text-sm">
            <input type="radio" name={id} value={mode} checked={value === mode} className="sr-only"
              onChange={() => { onChange(mode); revealPreview(); }} />
            {label(mode)}
          </label>
        ))}
      </div>
      <div className="flex flex-col items-center gap-3 rounded-xl border bg-background p-3 sm:flex-row">
        <PackagingIllustration key={value + replay} mode={value} className="h-32 w-full shrink-0 sm:w-44" />
        <div className="flex min-w-0 flex-col items-start gap-3">
          <p className="text-[13px] leading-relaxed text-muted-foreground">
            {label(animated && blocked ? "reduced" : value + "Hint")}
          </p>
          {animated && !blocked && (
            <Button type="button" size="sm" variant="outline" onClick={() => { setReplay(n => n + 1); revealPreview(); }}>
              <RotateCcw /> {label("replay")}
            </Button>
          )}
        </div>
      </div>
    </fieldset>
  );
}
