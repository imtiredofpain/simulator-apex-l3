import { Maximize, Minimize, Moon, PanelLeftClose, PanelLeftOpen, Sun } from 'lucide-react';
import { toast } from 'sonner';
import { useTheme } from '@features/Settings/providers/theme';
import { useSetting } from '@features/Settings/model/hooks';
import type { ThemeValue } from '@features/Settings/model/types';
import { useSidebar } from '@shared/components/ui/sidebar';
import { Button } from '@shared/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@shared/components/ui/tooltip';

export function WorkspaceTools() {
  const { open, toggleSidebar } = useSidebar();
  const { theme, setTheme } = useTheme();
  const { set } = useSetting<ThemeValue>('theme');
  const dark = theme === 'dark' ||
    (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const fullscreen = Boolean(document.fullscreenElement);

  const switchTheme = () => {
    const next = dark ? 'light' : 'dark';
    setTheme(next);
    void set(next, { optimistic: true });
  };

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      toast.error('Не удалось изменить полноэкранный режим');
    }
  };

  const tools = [
    { id: 'sidebar', label: open ? 'Свернуть меню' : 'Развернуть меню', icon: open ? PanelLeftClose : PanelLeftOpen, run: toggleSidebar },
    { id: 'theme', label: dark ? 'Включить светлую тему' : 'Включить тёмную тему', icon: dark ? Sun : Moon, run: switchTheme },
    ...(document.fullscreenEnabled ? [{
      id: 'fullscreen', label: fullscreen ? 'Выйти из полноэкранного режима' : 'На весь экран',
      icon: fullscreen ? Minimize : Maximize,
      run: toggleFullscreen,
    }] : []),
  ];

  return (
    <div className="flex flex-col gap-1">
      {tools.map(({ id, label, icon: Icon, run }) => (
        <Tooltip key={id}>
          <TooltipTrigger asChild>
            <Button className="nav-item" size="icon" variant="ghost" aria-label={label} onClick={run}>
              <Icon className="size-[18px]" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={12}>{label}</TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}
