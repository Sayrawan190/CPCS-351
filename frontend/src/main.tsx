import React from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { createAppRouter } from './app/router';
import { AppearanceProvider } from './app/AppearanceProvider';
import './styles/index.css';

const root = document.getElementById('root');
if (!root) throw new Error('The application root is missing.');
const router = createAppRouter();

createRoot(root).render(
  <React.StrictMode>
    <AppearanceProvider>
      <RouterProvider router={router} />
    </AppearanceProvider>
  </React.StrictMode>,
);
