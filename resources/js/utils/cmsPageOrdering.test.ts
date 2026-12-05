import { describe, expect, it } from 'vitest';
import { orderPagesByNavigation } from './cmsPageOrdering.ts';

describe('orderPagesByNavigation', () => {
  it('places homepage content and public pages in navigation order', () => {
    const pages = [
      { slug: 'albums' },
      { slug: 'about' },
      { slug: 'faq' },
      { slug: 'home-spotlight' },
      { slug: 'home' },
      { slug: 'services' },
      { slug: 'products' },
      { slug: 'projects' },
      { slug: 'contracts' },
      { slug: 'org-chart' },
      { slug: 'org-team' },
      { slug: 'news' },
    ];

    const ordered = orderPagesByNavigation(pages, [
      {
        url: '/',
        is_active: true,
        children: [],
      },
      {
        url: '/services',
        is_active: true,
        children: [{ url: '/products?cat=wellhead', is_active: true }],
      },
      {
        url: '/projects',
        is_active: true,
        children: [{ url: '/contracts', is_active: true }],
      },
      {
        url: '/about',
        is_active: true,
        children: [
          { url: '/org-chart', is_active: true },
          { url: '/org-team', is_active: true },
          { url: '/news', is_active: true },
          { url: '/albums', is_active: true },
        ],
      },
    ]);

    expect(ordered.map(({ slug }) => slug)).toEqual([
      'home',
      'home-spotlight',
      'services',
      'products',
      'projects',
      'contracts',
      'about',
      'org-chart',
      'org-team',
      'news',
      'albums',
      'faq',
    ]);
  });

  it('keeps pages outside active navigation in their original order', () => {
    const pages = [{ slug: 'sitemap' }, { slug: 'products' }, { slug: 'legal' }];

    const ordered = orderPagesByNavigation(pages, [
      { url: '/products', is_active: true },
      { url: '/sitemap', is_active: false },
    ]);

    expect(ordered.map(({ slug }) => slug)).toEqual(['products', 'sitemap', 'legal']);
  });
});
