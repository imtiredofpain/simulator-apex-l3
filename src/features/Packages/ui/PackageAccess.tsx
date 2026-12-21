import type { ReactNode } from "react";
import { usePermissions } from "@shared/api/hooks/usePermissions";
import { useSelectedInn } from "@features/Organizations/store/useOrganizationsStore";
import { ReadState } from "@features/Packs/details/components";
import { SimplePage } from "@shared/components/SimplePage";

export type PackageRights = {
  manage: boolean;
  products: boolean;
  codes: boolean;
  scripts: boolean;
  printTemplates: boolean;
};

export function PackageAccess({
  children,
  editor = false,
}: {
  editor?: boolean;
  children: (rights: PackageRights, inn: string) => ReactNode;
}) {
  const inn = useSelectedInn();
  const access = usePermissions();
  const has = (name: string) => access.data?.has(name) ?? false;
  const rights = {
    manage: has("Packages.Manage") && has("Products.View"),
    products: has("Products.View"),
    codes: has("Packs.View"),
    scripts: has("CodeGeneration.View"),
    printTemplates: has("PrintTemplates.View"),
  };
  if (!inn || !has("Packages.View") || (editor && !rights.manage)) {
    return (
      <SimplePage
        title="Упаковки"
        contentComponent={
          <ReadState query={access}>
            <p role="alert" className="app-surface p-6 text-sm">
              {!inn
                ? "Выберите организацию."
                : editor
                  ? "Недостаточно прав для изменения упаковок."
                  : "Недостаточно прав для просмотра упаковок."}
            </p>
          </ReadState>
        }
      />
    );
  }
  return (
    <div key={inn} className="flex min-w-0 flex-1 flex-col">
      {children(rights, inn)}
    </div>
  );
}
