import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { RouteScrollReset } from './RouteScrollReset.tsx';

const NavigateButton = () => {
  const navigate = useNavigate();
  return <button type="button" onClick={() => navigate('/next')}>Next page</button>;
};

describe('RouteScrollReset', () => {
  afterEach(cleanup);

  it('resets window and admin content scroll positions after route changes', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const { container } = render(
      <MemoryRouter initialEntries={['/current']}>
        <RouteScrollReset />
        <div className="admin-shell">
          <main />
        </div>
        <NavigateButton />
      </MemoryRouter>,
    );
    const adminContent = container.querySelector<HTMLElement>('.admin-shell main');
    if (!adminContent) throw new Error('Admin scroll container was not rendered.');
    adminContent.scrollTop = 320;

    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));

    expect(scrollTo).toHaveBeenLastCalledWith({ top: 0, left: 0, behavior: 'auto' });
    expect(adminContent.scrollTop).toBe(0);
    scrollTo.mockRestore();
  });
});
