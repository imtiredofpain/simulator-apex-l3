import { LogOut, Settings } from 'lucide-react';
import { useLogoutUrlParam } from '@features/Auth';
import { useSettingsDialogQuery } from '@features/Settings/model/hooks';
import useMe from '@features/Users/hooks/useMe';
import { ProfileAvatar } from '@shared/components/ProfileAvatar';
import { Button } from '@shared/components/ui/button';
import { SidebarFooter, useSidebar } from '@shared/components/ui/sidebar';
import { Skeleton } from '@shared/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@shared/components/ui/tooltip';

function useAccountActions() {
  const { openDialog } = useSettingsDialogQuery();
  const { open: logout } = useLogoutUrlParam();
  return [
    { label: 'Настройки', icon: Settings, onClick: () => openDialog('general') },
    { label: 'Выход из системы', icon: LogOut, onClick: logout },
  ];
}

export function UserProfile() {
  const { data, isLoading } = useMe();
  const user = data?.user;
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim();
  const login = user?.login?.trim();
  const showLogin = name && login && name.toLowerCase() !== login.toLowerCase();
  if (isLoading) return <Skeleton className="mx-1 mb-6 h-12" />;

  return (
    <div className="nav-profile">
      <ProfileAvatar />
      <span className="grid min-w-0 flex-1 text-left">
        <span className="truncate text-sm font-medium">{name || login || 'Профиль'}</span>
        {showLogin && <span className="truncate text-[13px] text-muted-foreground">{login}</span>}
      </span>
    </div>
  );
}

export function SidebarActions({ compact = false }: { compact?: boolean }) {
  const actions = useAccountActions();
  const { isMobile, setOpenMobile } = useSidebar();
  return (
    <SidebarFooter className={compact ? 'rail-actions' : 'gap-1 border-t px-0 py-3'}>
      {actions.map(({ label, icon: Icon, onClick }) => (
        <Tooltip key={label}>
          <TooltipTrigger asChild>
            <Button
              aria-label={label}
              variant="ghost"
              size={compact ? 'icon' : 'default'}
              className={compact ? 'rail-action' : 'justify-start'}
              onClick={() => {
                if (isMobile) setOpenMobile(false);
                onClick();
              }}
            >
              <Icon className="size-[18px]" />
              {!compact && label}
            </Button>
          </TooltipTrigger>
          {compact && <TooltipContent side="right" sideOffset={10}>{label}</TooltipContent>}
        </Tooltip>
      ))}
    </SidebarFooter>
  );
}
