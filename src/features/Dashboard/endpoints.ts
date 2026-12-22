import { defineEndpoints } from '@shared/api/endpoints/builder';

const E = defineEndpoints('dashboard');

export const dashboardEndpoints = E((e) => ({
  system: e.get('system', 'v1/admin/dashboard').query<{ includePacks: boolean }>().tag('dashboard:system'),
  packs: e.get('packs', 'v1/admin/dashboard/packs').query<{ exact: boolean }>().tag('dashboard:packs'),
}));
