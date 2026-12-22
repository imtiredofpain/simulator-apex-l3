import { TitlePart } from "@shared/navigation/DocumentTitle";
import { Outlet } from "react-router-dom";
import { Settings } from "lucide-react";
import { RegisterSettingRenderers, SettingsDialog } from "@features/Settings";
import { useSetting, useSettingsDialogQuery } from "@features/Settings/model/hooks";
import type { LoginAnimation } from "@features/Auth/ui/PackagingIllustration";
import { LoginArtwork } from "@features/Auth/ui/LoginArtwork";
import { Button } from "@shared/components/ui/button";
import { PowerSavingBridge } from "@shared/processes/power-saving/ui/PowerSavingBridge";

export function AuthShell({ children }: { children?: React.ReactNode }) {
  const { openDialog, open } = useSettingsDialogQuery();
  const { value: animation } = useSetting<LoginAnimation>("loginAnimation");
  const mode = open ? "still" : animation;

  return (
    <>
      {children && <TitlePart part="access" value="Вход в админ-панель" />}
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
          <LoginArtwork key={mode} mode={mode} />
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
