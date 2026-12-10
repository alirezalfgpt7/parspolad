import React, { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

export const RouteScrollReset: React.FC = () => {
  const { pathname, hash } = useLocation();

  useLayoutEffect(() => {
    if (hash) {
      const target = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (target) {
        target.scrollIntoView({ block: 'start' });
        return;
      }
    }

    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    const adminContent = document.querySelector<HTMLElement>('.admin-shell main');
    if (adminContent) adminContent.scrollTop = 0;
  }, [pathname, hash]);

  return null;
};
