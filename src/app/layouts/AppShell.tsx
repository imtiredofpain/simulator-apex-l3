import { AdminAccessGate } from '@features/Auth/ui/AdminAccessGate';
import useHasLogin from '@features/Auth/hooks/useHasLogin';
import { RegisterSettingRenderers, SettingsDialog } from '@features/Settings';
import { SidebarProvider, SidebarInset } from '@shared/components/ui/sidebar';
import { Navigate, Outlet } from 'react-router-dom';
import LogOutDialog from '@features/Auth/ui/Log-outDialog';
import { HeaderBar } from '@features/Header';
import { PowerSavingBridge } from '@shared/processes/power-saving/ui/PowerSavingBridge';
import { AppSidebar } from '@shared/components/Sidebar/ui';
import { PATHS } from '@shared/config/pathRoute';

export function AppShell() {
  const { data, isLoading } = useHasLogin();

  if (!data?.isValid && !isLoading) {
    return <Navigate to={PATHS.signIn} replace />;
  }

  const workspace = (
    <>
      <SidebarProvider className="apex-shell h-dvh w-full overflow-hidden" defaultOpen={window.matchMedia('(min-width: 1120px)').matches}>
        <AppSidebar />
        <SidebarInset className="apex-workspace min-w-0">
          <div className="flex min-h-0 flex-1 flex-col">
            <HeaderBar />
            <div className="min-h-0 flex-1 overflow-auto p-4 sm:p-6 xl:px-8 xl:py-7">
              <Outlet />
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
      <LogOutDialog />
      <SettingsDialog />
      <RegisterSettingRenderers />
      <PowerSavingBridge />
    </>
  );

  if (import.meta.env.MODE !== 'admin' || import.meta.env.BASE_URL !== '/admin/') return workspace;
  if (isLoading) return null;
  return <AdminAccessGate>{workspace}</AdminAccessGate>;
}
