import { PATHS } from '@shared/config/pathRoute';
import type { RouteConfig } from '@shared/navigation/types';
import { lazy } from 'react';

const PackagesPage = lazy(() => import('./ui'));
const PackagePage = lazy(() => import('./ui/Package'));
const PackageEditor = lazy(() => import('./ui/PackageEditor'));

export const PackagesRoutes = [
  {
    path: PATHS.packages.main,
    name: 'packages',
    element: PackagesPage,
    layout: 'app',
    permissions: [],
    groups: [],
    meta: {
      innRequired: true,
    },
    handle: {
      crumb: () => 'Упаковки',
    },
    children: [
      {
        path: ':id',
        name: 'package',
        element: PackagePage,
        layout: 'app',
        permissions: [],
        groups: [],
        handle: {
          crumb: () => 'Упаковка',
        },
        meta: {
          innRequired: true,
        },
        children: [
          {
            path: 'edit',
            name: 'edit package',
            element: PackageEditor,
            layout: 'app',
            permissions: [],
            groups: [],
            meta: {
              innRequired: true,
            },
            handle: {
              crumb: () => 'Редактирование упаковки',
            },
          },
        ],
      },
      {
        path: 'create',
        name: 'create package',
        element: PackageEditor,
        layout: 'app',
        permissions: [],
        groups: [],
        meta: {
          innRequired: true,
        },
        handle: {
          crumb: () => 'Создание упаковки',
        },
      },
    ],
  },
] as const satisfies readonly RouteConfig[];
