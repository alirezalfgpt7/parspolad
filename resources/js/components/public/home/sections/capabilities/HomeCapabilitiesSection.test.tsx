import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { HomeCapabilitiesSection } from './HomeCapabilitiesSection.tsx';

describe('HomeCapabilitiesSection', () => {
  afterEach(cleanup);

  it('keeps the manually selected service order', () => {
    const { container } = render(
      <MemoryRouter>
        <HomeCapabilitiesSection
          services={[
            {
              id: 4,
              slug: 'field-installation',
              title_fa: 'نصب و پشتیبانی',
              title_en: 'Field installation',
              summary_fa: 'خلاصه',
              summary_en: 'Summary',
              sort_order: 4,
            },
            {
              id: 1,
              slug: 'design-engineering',
              title_fa: 'طراحی و مهندسی',
              title_en: 'Design engineering',
              summary_fa: 'خلاصه',
              summary_en: 'Summary',
              sort_order: 1,
            },
          ]}
          language="fa"
          text={() => ''}
          backgroundUrl=""
          backgroundColor="#071522"
          accentColor="#22d3ee"
          overlayOpacity={0.72}
        />
      </MemoryRouter>,
    );

    expect(screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual([
      'نصب و پشتیبانی',
      'طراحی و مهندسی',
    ]);
    expect(container.querySelector('.home-road-connectors')?.getAttribute('d')).toBe(
      'M1050 111.5 V189 M750 91.5 V189 M450 140.1 V189 M150 84.7 V189',
    );
  });
});
