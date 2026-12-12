// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Button, IconButton, NumericInput } from '../components/controls';
import { ErrorState, LoadingState } from '../components/feedback';
import { Tabs } from '../components/interaction';
import { AppearanceProvider } from './AppearanceProvider';
import { messages } from './messages';
import { routes } from './router';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

beforeEach(() => {
  localStorage.clear();
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function open(path = '/') {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  if (!router.state.initialized) {
    await new Promise<void>((resolve) => {
      const stop = router.subscribe((state) => {
        if (state.initialized) {
          stop();
          resolve();
        }
      });
    });
  }
  await act(() =>
    root.render(
      <AppearanceProvider>
        <RouterProvider router={router} />
      </AppearanceProvider>,
    ),
  );
  return router;
}

function button(label: string) {
  const item = [...host.querySelectorAll('button')].find(
    (node) => node.getAttribute('aria-label') === label,
  );
  if (!item) throw new Error('Missing button: ' + label);
  return item;
}

describe('application shell', () => {
  it('uses system appearance on first visit, then saves and restores an explicit theme', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    await open();
    expect(document.documentElement.dataset.theme).toBe('dark');
    await act(() => button(messages.en.light).click());
    expect(localStorage.getItem('predictai.theme')).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');
    await act(() => root.unmount());
    root = createRoot(host);
    await open();
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('localizes navigation, updates document direction and restores Arabic on remount', async () => {
    await open();
    await act(() => button(messages.en.switchLanguage).click());
    expect(localStorage.getItem('predictai.language')).toBe('ar');
    expect(document.documentElement.lang).toBe('ar');
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.title).toBe(messages.ar.home + ' | PredictAI');
    expect(host.querySelector('h1')?.textContent).toBe(messages.ar.tagline);
    await act(() => root.unmount());
    root = createRoot(host);
    await open('/prediction');
    expect(host.querySelector('h1')?.textContent).toBe(messages.ar.prediction);
    await act(() => button(messages.ar.switchLanguage).click());
    expect(document.documentElement.dir).toBe('ltr');
    expect(document.documentElement.lang).toBe('en');
  });

  it('applies preferences when storage is unavailable', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Restricted');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Restricted');
    });
    await open();
    await act(() => button(messages.en.switchLanguage).click());
    expect(document.documentElement.dir).toBe('rtl');
  });

  it.each([
    ['/', 'Intelligent Industrial Maintenance', 'Home'],
    ['/prediction', 'Prediction', 'Prediction'],
    ['/results', 'Results & Analysis', 'Results & Analysis'],
    ['/experiments', 'Experiments', 'Experiments'],
    ['/about', 'About', 'About'],
  ])('renders %s with an active link', async (path, title, active) => {
    await open(path);
    expect(host.querySelector('h1')?.textContent).toBe(title);
    expect(host.querySelector('nav a[aria-current="page"]')?.textContent).toBe(
      active,
    );
  });

  it('renders the not-found recovery link', async () => {
    await open('/missing');
    expect(host.querySelector('h1')?.textContent).toBe(messages.en.notFound);
    expect(host.querySelector('main a')?.getAttribute('href')).toBe('/');
  });

  it('opens mobile navigation, supports Escape, and focuses main after navigation', async () => {
    const router = await open();
    const trigger = button(messages.en.openMenu);
    const region = host.querySelector<HTMLElement>('#mobile-navigation');
    expect(region?.hidden).toBe(true);
    await act(() => trigger.click());
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(region?.hidden).toBe(false);
    const link = region?.querySelector<HTMLAnchorElement>('a[href="/results"]');
    link?.focus();
    await act(() =>
      link?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
      ),
    );
    expect(region?.hidden).toBe(true);
    expect(document.activeElement).toBe(trigger);
    await act(() => trigger.click());
    await act(async () => {
      link?.click();
      if (router.state.navigation.state !== 'idle') {
        await new Promise<void>((resolve) => {
          const stop = router.subscribe((state) => {
            if (state.navigation.state === 'idle') {
              stop();
              resolve();
            }
          });
        });
      }
    });
    expect(router.state.location.pathname).toBe('/results');
    expect(region?.hidden).toBe(true);
    expect(document.activeElement).toBe(host.querySelector('main'));
    await act(() => router.navigate(-1));
    expect(host.querySelector('h1')?.textContent).toBe(messages.en.tagline);
    expect(region?.hidden).toBe(true);
  });

  it('keeps the disclosure open when a modified activation leaves the current route in place', async () => {
    const router = await open();
    await act(() => button(messages.en.openMenu).click());
    const region = host.querySelector<HTMLElement>('#mobile-navigation');
    const link = region?.querySelector<HTMLAnchorElement>('a[href="/about"]');
    if (!link) throw new Error('Missing mobile About link');
    host.addEventListener('click', (event) => event.preventDefault(), {
      once: true,
    });
    link.focus();
    await act(() =>
      link.dispatchEvent(
        new MouseEvent('click', {
          ctrlKey: true,
          bubbles: true,
          cancelable: true,
        }),
      ),
    );
    expect(router.state.location.pathname).toBe('/');
    expect(region?.hidden).toBe(false);
    expect(document.activeElement).toBe(link);
  });
});

it('has complete nonempty English and Arabic dictionaries', () => {
  expect(Object.keys(messages.ar).sort()).toEqual(
    Object.keys(messages.en).sort(),
  );
  expect(
    Object.values(messages.ar).every((message) =>
      /[\u0600-\u06ff]/u.test(message),
    ),
  ).toBe(true);
  expect(
    Object.values(messages.en).every((message) => message.trim().length > 0),
  ).toBe(true);
});

it('labels icon controls and numeric fields and presents busy and error feedback', async () => {
  const retry = vi.fn();
  await act(() =>
    root.render(
      <AppearanceProvider>
        <IconButton label="Help">?</IconButton>
        <Button busy>Save</Button>
        <NumericInput label="Temperature" unit="K" error="Required" />
        <LoadingState />
        <ErrorState onRetry={retry}>Failed</ErrorState>
      </AppearanceProvider>,
    ),
  );
  expect(button('Help')).toBeTruthy();
  expect(host.querySelector('button[aria-busy="true"]:disabled')).toBeTruthy();
  const input = host.querySelector('input');
  expect(host.querySelector('label')?.htmlFor).toBe(input?.id);
  expect(input?.getAttribute('aria-invalid')).toBe('true');
  expect(input?.getAttribute('aria-describedby')?.split(' ')).toHaveLength(2);
  expect(host.querySelector('[role="status"]')?.textContent).toBe(
    messages.en.loading,
  );
  expect(host.querySelector('[role="alert"]')?.textContent).toContain('Failed');
  await act(() =>
    host.querySelector<HTMLButtonElement>('[role="alert"] button')?.click(),
  );
  expect(retry).toHaveBeenCalledOnce();
});

it('moves focus and selection with RTL arrow keys in tabs', async () => {
  localStorage.setItem('predictai.language', 'ar');
  await act(() =>
    root.render(
      <AppearanceProvider>
        <Tabs
          label="Details"
          items={[
            { id: 'one', label: 'One', content: 'A' },
            { id: 'two', label: 'Two', content: 'B' },
            { id: 'three', label: 'Three', content: 'C' },
          ]}
        />
      </AppearanceProvider>,
    ),
  );
  const first = host.querySelector('[role="tab"]');
  await act(() =>
    first?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    ),
  );
  expect(host.querySelector('[aria-selected="true"]')?.textContent).toBe(
    'Three',
  );
  expect(document.activeElement?.textContent).toBe('Three');
  expect(
    host.querySelector('[role="tabpanel"]:not([hidden])')?.textContent,
  ).toBe('C');
});
