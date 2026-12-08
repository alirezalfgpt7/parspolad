import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Lock } from 'lucide-react';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { Contract } from '../../types/index.ts';
import { CmsPageIntro } from '../../components/common/CmsPageIntro.tsx';
import { DataTable, type Column } from '../../components/ui/DataTable.tsx';
import { usePublicListingLimit } from '../../hooks/usePublicListingLimit.ts';
import { localizedText } from '../../utils/i18n.ts';

const CONTRACT_PAGE_SIZES = [5, 10, 20, 50] as const;

export const ContractsPage: React.FC = () => {
  const { language, user, addToast } = useAppStore();
  const configuredPerPage = usePublicListingLimit('contracts');
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [contractPage, setContractPage] = useState(1);
  const [contractLastPage, setContractLastPage] = useState(1);
  const [contractTotal, setContractTotal] = useState(0);
  const [contractPerPage, setContractPerPage] = useState<number>(configuredPerPage);
  const [contractSearch, setContractSearch] = useState('');
  const [appliedContractSearch, setAppliedContractSearch] = useState('');
  const [contractSortBy, setContractSortBy] = useState('start_year');
  const [contractSortDirection, setContractSortDirection] = useState<'asc' | 'desc'>('desc');
  const [contractsLoading, setContractsLoading] = useState(false);
  const contractPageSizes = [...new Set([...CONTRACT_PAGE_SIZES, configuredPerPage])]
    .sort((first, second) => first - second);

  useEffect(() => {
    setContractPerPage(configuredPerPage);
    setContractPage(1);
  }, [configuredPerPage]);

  useEffect(() => {
    const timer = window.setTimeout(() => setAppliedContractSearch(contractSearch.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [contractSearch]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      page: String(contractPage),
      per_page: String(contractPerPage),
      sort_by: contractSortBy,
      sort_dir: contractSortDirection,
    });
    if (appliedContractSearch) params.set('q', appliedContractSearch);
    setContractsLoading(true);
    apiRequest<{ data: Contract[]; meta: { last_page: number; total: number } }>(`/contracts?${params.toString()}`)
      .then((response) => {
        if (!active) return;
        if (contractPage > response.meta.last_page) {
          setContractPage(Math.max(1, response.meta.last_page));
          return;
        }
        setContracts(response.data);
        setContractLastPage(response.meta.last_page);
        setContractTotal(response.meta.total);
      })
      .catch((error: unknown) => {
        if (active) addToast('error', error instanceof Error ? error.message : 'دریافت قراردادها ناموفق بود.');
      })
      .finally(() => {
        if (active) setContractsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [contractPage, contractPerPage, appliedContractSearch, contractSortBy, contractSortDirection, addToast]);

  const contractCols: Column<Contract>[] = [
    {
      key: 'number',
      sortKey: 'contract_number',
      hideable: true,
      header: language === 'fa' ? 'شماره قرارداد' : 'Contract number',
      render: (contract) => <span className="font-mono text-xs font-semibold">{contract.contract_number}</span>,
    },
    {
      key: 'title',
      sortKey: 'title_fa',
      header: 'موضوع قرارداد',
      render: (contract) => (
        <div>
          <div className="font-semibold text-(--theme-text)">
            {localizedText(language, contract.title_fa, contract.title_en)}
          </div>
          <div className="text-xs text-(--theme-text-muted)">
            {localizedText(language, contract.client_fa, contract.client_en)}
          </div>
        </div>
      ),
    },
    {
      key: 'year',
      sortKey: 'start_year',
      hideable: true,
      header: language === 'fa' ? 'دوره اجرا' : 'Term',
      render: (contract) => <span>{contract.start_year} – {contract.end_year || (language === 'fa' ? 'جاری' : 'Ongoing')}</span>,
    },
    {
      key: 'status',
      sortKey: 'status',
      hideable: true,
      header: language === 'fa' ? 'وضعیت' : 'Status',
      render: (contract) => (
        <span className={contract.status === 'completed' ? 'text-emerald-600 font-semibold' : 'text-amber-600 font-semibold'}>
          {contract.status === 'completed'
            ? (language === 'fa' ? 'تکمیل‌شده' : 'Completed')
            : (language === 'fa' ? 'در حال اجرا' : 'In progress')}
        </span>
      ),
    },
    {
      key: 'doc',
      hideable: true,
      header: language === 'fa' ? 'مستندات' : 'Documents',
      render: (contract) =>
        contract.document_url ? (
          contract.requires_auth && !user ? (
            <Link to="/login" className="inline-flex items-center gap-1 text-xs text-amber-600 hover:underline">
              <Lock className="h-3.5 w-3.5" />
              <span>{language === 'fa' ? 'ورود' : 'Sign in'}</span>
            </Link>
          ) : (
            <a href={contract.document_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-(--theme-link) hover:underline">
              <Download className="h-3.5 w-3.5" />
              <span>PDF</span>
            </a>
          )
        ) : (
          <span className="text-xs text-(--theme-text-muted)">—</span>
        ),
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <CmsPageIntro slug="contracts" />
      <section>
        <h2 className="mb-5 text-xl font-bold text-(--theme-text)">
          {language === 'fa' ? 'فهرست قراردادهای شاخص سرچاهی و درون‌چاهی' : 'Selected Wellhead and Downhole Contracts'}
        </h2>
        <DataTable
          data={contracts}
          columns={contractCols}
          rowKey={(contract) => contract.id}
          tableLabel={language === 'fa' ? 'فهرست قراردادهای شاخص' : 'Selected contracts'}
          pageSize={contractPerPage}
          pageSizeOptions={contractPageSizes}
          onPageSizeChange={(size) => {
            setContractPerPage(size);
            setContractPage(1);
          }}
          currentPage={contractPage}
          lastPage={contractLastPage}
          total={contractTotal}
          onPageChange={setContractPage}
          searchValue={contractSearch}
          onSearchChange={(value) => {
            setContractSearch(value);
            setContractPage(1);
          }}
          searchPlaceholder={language === 'fa' ? 'جستجو در شماره قرارداد، عنوان یا کارفرما...' : 'Search contract number, title, or client...'}
          searchLabel={language === 'fa' ? 'جست‌وجوی قراردادها' : 'Search contracts'}
          sortBy={contractSortBy}
          sortDirection={contractSortDirection}
          onSortChange={(field, direction) => {
            setContractSortBy(field);
            setContractSortDirection(direction);
            setContractPage(1);
          }}
          loading={contractsLoading}
          emptyText={appliedContractSearch
            ? (language === 'fa' ? 'قراردادی با این جست‌وجو پیدا نشد.' : 'No contracts match this search.')
            : (language === 'fa' ? 'قراردادی برای نمایش وجود ندارد.' : 'No contracts to display.')}
        />
      </section>
    </div>
  );
};
