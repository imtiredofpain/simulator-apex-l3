import { defineEndpoints } from "@shared/api/endpoints/builder";

export interface AppSetting {
  section: string;
  key: string;
  name: string;
  value: string;
  source: string;
  description?: string | null;
  isSensitive: boolean;
}

export const appSettingsEndpoints = defineEndpoints("appSettings")((e) => ({
  list: e.get("list", "v1/admin/app-settings").response<AppSetting[]>().tag("admin-settings:list"),
}));
