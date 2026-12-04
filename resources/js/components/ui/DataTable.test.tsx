import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { DataTable, type Column } from './DataTable.tsx';

interface Row {
  id: number;
  name: string;
  email: string;
}

const rows: Row[] = Array.from({ length: 6 }, (_, index) => ({
  id: index + 1,
  name: `User ${index + 1}`,
  email: `user${index + 1}@example.com`,
}));

const columns: Column<Row>[] = [
  { key: 'name', header: 'Name', render: (row) => row.name },
  { key: 'email', header: 'Email', hideable: true, render: (row) => row.email },
];

describe('DataTable', () => {
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  it('announces loading when the count summary is hidden', () => {
    render(
      <DataTable
        data={[]}
        columns={columns}
        loading
        loadingText="Loading machinery..."
        pageSizeOptions={[]}
        showCount={false}
      />,
    );

    expect(screen.getByRole('status').textContent).toBe('Loading machinery...');
  });

  it('offers the five-row page size and lets users hide optional columns', () => {
    render(
      <DataTable
        data={rows}
        columns={columns}
        rowKey={(row) => row.id}
        tableLabel="Users"
        pageSize={10}
      />,
    );

    fireEvent.click(screen.getByRole('combobox', { name: 'تعداد ردیف در هر صفحه' }));
    fireEvent.click(screen.getByRole('option', { name: '5' }));
    expect(screen.getAllByRole('row')).toHaveLength(6);

    fireEvent.click(screen.getByText('ستون‌ها'));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Email' }));

    expect(screen.queryByRole('columnheader', { name: 'Email' })).toBeNull();
    expect(screen.getByRole('columnheader', { name: 'Name' })).toBeTruthy();
  });

  it('offers all data columns while keeping actions fixed and one data column visible', () => {
    render(
      <DataTable
        data={rows}
        columns={[
          { key: 'name', header: 'Name', render: (row) => row.name },
          { key: 'email', header: 'Email', render: (row) => row.email },
          { key: 'actions', header: 'Actions', render: () => 'Edit' },
        ]}
        pageSizeOptions={[]}
      />,
    );

    fireEvent.click(screen.getByText('ستون‌ها'));
    const nameColumn = screen.getByRole('checkbox', { name: 'Name' });
    const emailColumn = screen.getByRole('checkbox', { name: 'Email' });
    expect(screen.queryByRole('checkbox', { name: 'Actions' })).toBeNull();

    fireEvent.click(nameColumn);
    expect(screen.queryByRole('columnheader', { name: 'Name' })).toBeNull();
    expect(emailColumn).toHaveProperty('disabled', true);
    expect(screen.getByRole('columnheader', { name: 'Actions' })).toBeTruthy();
  });

  it('remembers hidden columns after the table is remounted', () => {
    const { unmount } = render(
      <DataTable data={rows} columns={columns} tableLabel="User directory" />,
    );

    fireEvent.click(screen.getByText('ستون‌ها'));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Email' }));
    unmount();

    render(<DataTable data={rows} columns={columns} tableLabel="User directory" />);

    expect(screen.queryByRole('columnheader', { name: 'Email' })).toBeNull();
    expect(screen.getByRole('columnheader', { name: 'Name' })).toBeTruthy();
  });
});
