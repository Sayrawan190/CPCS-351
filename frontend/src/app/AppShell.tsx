import { ChevronRight, Menu, Moon, Sun, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { BrandLogo } from '../components/BrandLogo';
import { Button, IconButton } from '../components/controls';
import { useAppearance } from './appearance-context';
import { navigation } from './navigation';

function Navigation() {
  const { t } = useAppearance();
  return (
    <nav aria-label={t('navigation')} className="shell-nav">
      {navigation.map(({ path, label, icon: Icon }) => (
        <NavLink key={path} to={path} end>
          <Icon size={16} strokeWidth={1.9} aria-hidden="true" />
          <span>{t(label)}</span>
        </NavLink>
      ))}
    </nav>
  );
}

export function AppShell() {
  const { t, theme, language, toggleLanguage, toggleTheme } = useAppearance();
  const location = useLocation();
  const previous = useRef(location.key);
  const main = useRef<HTMLElement>(null);
  const menu = useRef<HTMLButtonElement>(null);
  const [menuLocation, setMenuLocation] = useState<string | null>(null);
  const menuOpen = menuLocation === location.key;
  const active = navigation.find((item) => item.path === location.pathname);
  const ThemeIcon = theme === 'dark' ? Sun : Moon;
  const pageLabel = t(
    active?.label ??
      (import.meta.env.DEV && location.pathname === '/dev/components'
        ? 'preview'
        : import.meta.env.DEV && location.pathname === '/dev/api'
          ? 'apiCheck'
          : 'notFound'),
  );

  useEffect(() => {
    document.title = `${pageLabel} | PredictAI`;
  }, [pageLabel]);

  useEffect(() => {
    if (previous.current !== location.key) {
      previous.current = location.key;
      setMenuLocation(null);
      main.current?.focus();
    }
  }, [location.key]);

  return (
    <div
      className="app-shell"
      onKeyDown={(event) => {
        if (menuOpen && event.key === 'Escape') {
          setMenuLocation(null);
          menu.current?.focus();
        }
      }}
    >
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          main.current?.focus();
        }}
      >
        {t('skip')}
      </a>
      <aside className="shell-sidebar">
        <BrandLogo />
        <p className="shell-nav-heading">{t('workspace')}</p>
        <Navigation />
        <p className="shell-course">
          <strong>{t('prototype')}</strong>
          <span>{t('course')}</span>
        </p>
      </aside>
      <div className="shell-body">
        <header className="shell-header">
          <div className="shell-mobile-brand">
            <BrandLogo />
          </div>
          <span className="shell-breadcrumb">
            <span dir="ltr">PredictAI</span>
            <ChevronRight size={14} aria-hidden="true" />
            <span>{pageLabel}</span>
          </span>
          <div className="shell-actions">
            <IconButton
              label={t(theme === 'dark' ? 'light' : 'dark')}
              onClick={toggleTheme}
            >
              <ThemeIcon size={16} aria-hidden="true" />
            </IconButton>
            <Button
              variant="quiet"
              aria-label={t('switchLanguage')}
              className="language-button"
              onClick={toggleLanguage}
            >
              {language === 'en' ? (
                <span lang="ar">العربية</span>
              ) : (
                <span lang="en">English</span>
              )}
            </Button>
            <button
              ref={menu}
              type="button"
              className="ui-button ui-button--quiet ui-icon-button shell-menu-button"
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              aria-label={t(menuOpen ? 'closeMenu' : 'openMenu')}
              onClick={() => setMenuLocation(menuOpen ? null : location.key)}
            >
              {menuOpen ? (
                <X size={18} aria-hidden="true" />
              ) : (
                <Menu size={18} aria-hidden="true" />
              )}
            </button>
          </div>
        </header>
        <div
          id="mobile-navigation"
          className="shell-mobile-nav"
          hidden={!menuOpen}
        >
          <Navigation />
        </div>
        <main
          id="main-content"
          ref={main}
          tabIndex={-1}
          className="shell-content"
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
