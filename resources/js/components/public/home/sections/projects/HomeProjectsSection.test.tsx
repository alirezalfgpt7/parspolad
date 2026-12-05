import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { HomepageProject } from '../../../../../utils/homepageSections.ts';
import { HomeProjectsSection } from './HomeProjectsSection.tsx';

const project: HomepageProject = {
  id: 1,
  slug: 'wellhead-safety-test',
  title_fa: 'ساخت و تست شیر ایمنی سرچاهی',
  title_en: 'Wellhead safety valve build and test',
  category_id: 1,
  client_name_fa: 'شرکت ملی مناطق نفت‌خیز جنوب',
  client_name_en: 'National Iranian South Oil Company',
  contract_number: 'PPA-1404-01',
  year: 1404,
  status: 'completed',
  summary_fa: 'تولید و آزمون تجهیزات فشاربالا.',
  summary_en: 'Manufacturing and testing high-pressure equipment.',
  cover_image: '/storage/projects/wellhead.webp',
};

describe('HomeProjectsSection', () => {
  it('shows the project-card back before navigating to the project page', () => {
    const { container } = render(
      <MemoryRouter>
        <HomeProjectsSection projects={[project]} language="fa" text={() => ''} />
      </MemoryRouter>,
    );

    const flipContainer = container.querySelector('.flip-card-container');
    const revealButton = screen.getByRole('button', { name: /نمایش اطلاعات پروژه/ });
    expect(flipContainer?.getAttribute('data-flipped')).toBe('false');
    expect(screen.queryByRole('link', { name: /مشاهدهٔ جزئیات پروژه/ })).toBeNull();

    fireEvent.click(revealButton);
    expect(flipContainer?.getAttribute('data-flipped')).toBe('true');
    expect(screen.getByRole('link', { name: /مشاهدهٔ جزئیات پروژه/ }).getAttribute('href'))
      .toBe('/projects/wellhead-safety-test');

    fireEvent.click(screen.getByRole('button', { name: /بازگشت به نمای جلویی پروژه/ }));
    expect(flipContainer?.getAttribute('data-flipped')).toBe('false');
  });
});
