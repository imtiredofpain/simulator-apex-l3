import { Settings } from 'lucide-react';
import * as React from 'react';
import { useCallback, memo } from 'react';
import {
  useSearchParams as useRRSearchParams,
  useNavigate,
  useLocation,
} from 'react-router-dom';
import { SettingsSidebar } from './SettingsSidebar';
import { SettingsContent } from './SettingsContent';
import { useSettingsDialogQuery } from '@features/Settings/model/hooks';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@shared/components/ui/dialog';
import { Separator } from '@shared/components/ui/separator';

const SettingsDialog: React.FC = () => {
  // react-router-dom hooks
  const [searchParams] = useRRSearchParams();
  const navigate = useNavigate();
  const location = useLocation();

  const { open, path } = useSettingsDialogQuery();

  const clearParam = useCallback(() => {
    // Клонируем текущие параметры и удаляем settings
    const current = new URLSearchParams(searchParams.toString());
    current.delete('settings');

    // Собираем новый URL (тот же pathname, обновлённый search)
    const nextSearch = current.toString();
    navigate(
      {
        pathname: location.pathname,
        search: nextSearch ? `?${nextSearch}` : '',
      },
      { replace: true } // аналог router.replace(...)
    );
  }, [searchParams, navigate, location.pathname]);

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) clearParam();
      }}
    >
      <DialogTrigger asChild>
        <button className="hidden" aria-hidden />
      </DialogTrigger>

      <DialogContent className="w-[calc(100%-1.25rem)] max-w-[840px]! max-h-[88dvh] grid-cols-[minmax(0,1fr)] rounded-2xl bg-card px-0 pb-0 overflow-hidden">
        <DialogHeader className="px-6">
          <DialogTitle className="flex items-center gap-2 font-semibold">
            <Settings className="size-5 text-primary" /> Настройки
          </DialogTitle>
        </DialogHeader>

        <Separator />

        <div className="grid grid-cols-[minmax(0,1fr)] grid-rows-[minmax(100px,32%)_minmax(0,1fr)] sm:grid-rows-1 sm:grid-cols-[minmax(200px,30%)_1px_minmax(0,1fr)] -mt-4 h-[min(560px,calc(88dvh-76px))] overflow-hidden">
          <SettingsSidebar currentPath={path} />
          <Separator orientation="vertical" className="hidden sm:block" />
          <SettingsContent currentPath={path} />
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default memo(SettingsDialog);
