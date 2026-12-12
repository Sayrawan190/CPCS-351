import { createBrowserRouter } from 'react-router';
import type { RouteObject } from 'react-router';
import { Home } from '../pages/Home';
import { NotFound } from '../pages/NotFound';
import { AppShell } from './AppShell';
import { LoadingState } from '../components/feedback';

export const routes: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      { index: true, element: <Home /> },
      {
        path: 'prediction',
        hydrateFallbackElement: <LoadingState />,
        lazy: async () => ({
          Component: (await import('../pages/Prediction')).Prediction,
        }),
      },
      {
        path: 'results',
        hydrateFallbackElement: <LoadingState />,
        lazy: async () => ({
          Component: (await import('../pages/Results')).Results,
        }),
      },
      {
        path: 'experiments',
        hydrateFallbackElement: <LoadingState />,
        lazy: async () => ({
          Component: (await import('../pages/Experiments')).Experiments,
        }),
      },
      {
        path: 'about',
        hydrateFallbackElement: <LoadingState />,
        lazy: async () => ({
          Component: (await import('../pages/About')).About,
        }),
      },
      ...(import.meta.env.DEV
        ? [
            {
              path: 'dev/components',
              lazy: async () => ({
                Component: (await import('../pages/ComponentPreview'))
                  .ComponentPreview,
              }),
            },
            {
              path: 'dev/api',
              lazy: async () => ({
                Component: (await import('../pages/ApiVerification'))
                  .ApiVerification,
              }),
            },
          ]
        : []),
      { path: '*', element: <NotFound /> },
    ],
  },
];

export function createAppRouter() {
  return createBrowserRouter(routes);
}
