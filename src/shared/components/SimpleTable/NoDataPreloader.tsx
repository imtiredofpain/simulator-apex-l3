import { cn } from "@shared/lib/utils";
import { Inbox, type LucideProps } from "lucide-react"
import { memo, type ForwardRefExoticComponent, type RefAttributes } from "react"

interface NoDataPreloaderProps {
  icon?: ForwardRefExoticComponent<
    Omit<LucideProps, "ref"> & RefAttributes<SVGSVGElement>
  >;
  classNameIcon?: string;
  title?: string;
  titleHasSearch?: string;
  description?: string;
  descriptionHasSearch?: string;
  valueSearch?: string;
}

function NoDataPreloader(props: NoDataPreloaderProps) {
  const {
    icon: Icon = Inbox,
    classNameIcon = "",
    valueSearch,
    title = "Нет записей",
    titleHasSearch = "Ничего не найдено",
    description = "Здесь появятся данные, когда они будут доступны.",
    descriptionHasSearch = "Измените поисковый запрос или сбросьте фильтры.",
  } = props;
  const hasSearch = !!valueSearch;
  return (
    <div className="flex flex-col justify-center items-center text-center gap-3 p-4">
      <div>
        <Icon
          size={24}
          className={cn("h-8 w-8 text-muted-foreground", classNameIcon)}
        />
      </div>
      <div className="flex flex-col gap-1">
        <div className="font-semibold">{hasSearch ? titleHasSearch : title}</div>
        <div className={cn("text-muted-foreground text-xs", hasSearch ? "max-w-[400px]" : "max-w-[250px]")}>
          {hasSearch ? descriptionHasSearch : description}
        </div>
      </div>
    </div>
  );
}

export default memo(NoDataPreloader)