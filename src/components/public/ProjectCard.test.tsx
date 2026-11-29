import { fireEvent, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { Project } from '../../types/index.ts';
import { ProjectCard } from './ProjectCard.tsx';

const project: Project = {
  id: 1,
  slug: 'wellhead-safety-test',
  title_fa: 'ساخت و تست شیر ایمنی سرچاهی',
  title_en: 'Wellhead safety valve build and test',
  category_id: 1,
  category: {
    id: 1,
    slug: 'wellhead',
    name_fa: 'تجهیزات سرچاهی',
    name_en: 'Wellhead equipment',
    icon: 'Factory',
    color: '#B91C1C',
  },
  client_name_fa: 'شرکت ملی مناطق نفت‌خیز جنوب',
  client_name_en: 'National Iranian South Oil Company',
  contract_number: 'PPA-1404-01',
  contract_type_fa: 'ساخت و تست',
  contract_type_en: 'Manufacturing and testing',
  location_fa: 'اهواز',
  location_en: 'Ahvaz',
  year: 1404,
  status: 'completed',
  summary_fa: 'تولید و آزمون تجهیزات فشاربالا مطابق استانداردهای فنی.',
  summary_en: 'Manufacturing and testing high-pressure equipment.',
  description_fa: '',
  description_en: '',
  standards: [],
  cover_image: '/storage/projects/wellhead.webp',
  images: [],
  videos: [],
  documents: [],
  is_featured: false,
};

describe('ProjectCard', () => {
  it('flips to a concise project summary and back with keyboard-accessible controls', () => {
    const { container, getByRole } = render(
      <MemoryRouter>
        <ProjectCard project={project} language="fa" />
      </MemoryRouter>,
    );
    const flipContainer = container.querySelector('.project-card-flip');
    const frontButton = getByRole('button', { name: /مشاهدهٔ اطلاعات پروژه/ });
    const backButton = getByRole('button', { name: /بازگشت به تصویر/ });

    expect(flipContainer?.getAttribute('data-flipped')).toBe('false');
    fireEvent.click(frontButton);
    expect(flipContainer?.getAttribute('data-flipped')).toBe('true');
    expect(document.activeElement).toBe(backButton);
    expect(getByRole('link', { name: 'مشاهدهٔ صفحهٔ پروژه' }).getAttribute('href')).toBe('/projects/wellhead-safety-test');

    fireEvent.click(backButton);
    expect(flipContainer?.getAttribute('data-flipped')).toBe('false');
    expect(document.activeElement).toBe(frontButton);
  });
});
