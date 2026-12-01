interface NavigationPageLink {
  url: string;
  is_active: boolean;
  children?: NavigationPageLink[];
}

export const orderPagesByNavigation = <T extends { slug: string }>(
  pages: T[],
  navigationItems: NavigationPageLink[],
): T[] => {
  const orderBySlug = new Map<string, number>([
    ['home', 0],
    ['home-spotlight', 1],
  ]);
  let nextOrder = orderBySlug.size;

  const addNavigationItem = (item: NavigationPageLink) => {
    if (!item.is_active || !item.url.startsWith('/')) return;

    const path = item.url.split(/[?#]/, 1)[0];
    const segments = path.split('/').filter(Boolean);
    const slug = segments.at(-1) || 'home';
    if (!orderBySlug.has(slug)) orderBySlug.set(slug, nextOrder++);

    item.children?.forEach(addNavigationItem);
  };

  navigationItems.forEach(addNavigationItem);

  return pages
    .map((page, index) => ({
      page,
      index,
      order: orderBySlug.get(page.slug) ?? Number.MAX_SAFE_INTEGER,
    }))
    .sort((a, b) => a.order - b.order || a.index - b.index)
    .map(({ page }) => page);
};
