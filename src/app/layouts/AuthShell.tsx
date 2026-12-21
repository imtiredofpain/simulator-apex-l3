import { Outlet } from "react-router-dom";
import { Settings } from "lucide-react";
import { RegisterSettingRenderers, SettingsDialog } from "@features/Settings";
import { useSettingsDialogQuery } from "@features/Settings/model/hooks";
import { PackagingIllustration } from "@features/Auth/ui/PackagingIllustration";
import { PackLevelIcon } from "@shared/components/PackLevel";
import { levels } from "@shared/lib/packLevel";
import { Button } from "@shared/components/ui/button";
import { PowerSavingBridge } from "@shared/processes/power-saving/ui/PowerSavingBridge";

export function AuthShell({ children }: { children?: React.ReactNode }) {
  const { openDialog } = useSettingsDialogQuery();

  return (
    <>
      <main className="h-dvh overflow-auto bg-[var(--desktop)] p-3 sm:p-5">
        <div className="auth-shell relative mx-auto grid min-h-[calc(100dvh-24px)] grid-rows-[auto_1fr] rounded-[22px] bg-sidebar p-1.5 sm:min-h-[calc(100dvh-40px)] lg:grid-cols-2">
          <header className="z-10 col-span-full flex items-center justify-between px-4 py-4 sm:px-8 sm:py-6 lg:absolute lg:inset-x-0 lg:top-1">
            <div className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
              <span className="auth-brand">
                <img src={`${import.meta.env.BASE_URL}apex_icon.svg`} alt="" className="size-6" />
              </span>
              Apex{" "}
              <span className="text-sm font-medium tracking-normal text-muted-foreground">
                L3
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => openDialog("general")}
            >
              <Settings />
              Настройки
            </Button>
          </header>
          <aside className="auth-art relative row-span-2 hidden flex-col items-center justify-center overflow-hidden rounded-[17px] bg-background px-6 pb-8 pt-24 lg:flex">
            <PackagingIllustration />
            <h2 className="text-center text-[clamp(22px,2.1vw,36px)] font-medium tracking-tight">
              Apex L3
            </h2>
            <ul className="mt-7 flex flex-wrap justify-center gap-6 xl:gap-9">
              {levels.map(({ id, name, label }) => (
                <li
                  key={id}
                  title={label}
                  className="level-option flex flex-col items-center gap-2 font-mono text-xs tracking-wide text-muted-foreground"
                >
                  <PackLevelIcon level={id} className="size-6" />
                  {name}
                </li>
              ))}
            </ul>
          </aside>
          <div className="row-span-2 flex items-center justify-center px-5 pb-16 sm:px-10 lg:py-28">
            <div className="w-full max-w-[360px]">{children ?? <Outlet />}</div>
          </div>
        </div>
      </main>
      <SettingsDialog />
      <RegisterSettingRenderers />
      <PowerSavingBridge />
    </>
  );
}
