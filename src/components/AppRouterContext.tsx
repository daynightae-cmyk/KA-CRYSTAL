import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export interface NavigateOptions {
  /** Replace the current history entry instead of pushing a new one. */
  replace?: boolean;
  /** Scroll to top after navigation. Defaults to true; pass false to keep the viewport (e.g. store filters/search). */
  scroll?: boolean;
}

interface RouterContextValue {
  pathname: string;
  search: string;
  navigate: (to: string, options?: NavigateOptions) => void;
}

const RouterContext = createContext<RouterContextValue>({
  pathname: '/',
  search: '',
  navigate: () => {},
});

const RAW_BASE =
  typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL
    ? import.meta.env.BASE_URL
    : '/';

export const ROUTER_BASE = RAW_BASE.replace(/\/+$/, '');

export function normalizePathname(rawPath: string): string {
  if (!rawPath || rawPath === '/') return '/';
  const cleaned = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  return cleaned.endsWith('/') ? cleaned : `${cleaned}/`;
}

export function stripRouterBase(browserPathname: string): string {
  if (!ROUTER_BASE) return normalizePathname(browserPathname);
  if (browserPathname === ROUTER_BASE || browserPathname === `${ROUTER_BASE}/`) {
    return '/';
  }
  if (browserPathname.startsWith(`${ROUTER_BASE}/`)) {
    return normalizePathname(browserPathname.slice(ROUTER_BASE.length));
  }
  return normalizePathname(browserPathname);
}

export function withRouterBase(appPath: string): string {
  const normalized = appPath.startsWith('/') ? appPath : `/${appPath}`;
  return ROUTER_BASE ? `${ROUTER_BASE}${normalized}` : normalized;
}

export const AppRouterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locationState, setLocationState] = useState(() => ({
    pathname: stripRouterBase(window.location.pathname),
    search: window.location.search,
  }));

  useEffect(() => {
    const onPopState = () => {
      setLocationState({
        pathname: stripRouterBase(window.location.pathname),
        search: window.location.search,
      });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string, options?: NavigateOptions) => {
    const url = new URL(to, window.location.origin);
    const nextAppPath = stripRouterBase(url.pathname);
    const nextSearch = url.search;
    const nextHash = url.hash;
    const browserPath = withRouterBase(`${nextAppPath}${nextSearch}${nextHash}`);

    if (options?.replace) {
      window.history.replaceState({}, '', browserPath);
    } else {
      window.history.pushState({}, '', browserPath);
    }

    setLocationState({ pathname: nextAppPath, search: nextSearch });

    if (nextHash) {
      window.requestAnimationFrame(() => {
        const el = document.getElementById(nextHash.slice(1));
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      });
    } else if (options?.scroll !== false) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  return (
    <RouterContext.Provider value={{ ...locationState, navigate }}>
      {children}
    </RouterContext.Provider>
  );
};

export function useAppRouter() {
  return useContext(RouterContext);
}

interface AppLinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: string;
  /** Passed to navigate(): replace history entry. */
  replace?: boolean;
  /** Passed to navigate(): false keeps the current viewport position. */
  scroll?: boolean;
}

export const AppLink: React.FC<AppLinkProps> = ({
  to,
  onClick,
  children,
  replace,
  scroll,
  ...rest
}) => {
  const { navigate } = useAppRouter();

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (onClick) onClick(e);
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    ) {
      return;
    }
    e.preventDefault();
    navigate(to, { replace, scroll });
  };

  return (
    <a href={withRouterBase(to)} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
};
