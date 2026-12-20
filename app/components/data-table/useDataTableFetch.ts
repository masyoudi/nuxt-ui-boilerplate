import type { PaginationState, SortingState } from '@tanstack/vue-table';
import { useDebounceFn } from '@vueuse/core';
import type { ComputedRef, Ref } from 'vue';
import type { DataTableApi, DataTableRow } from './features';
import type { DataTableItem, GetDataParams, GetDataResult } from './types';
import { valueUpdater } from './utils';

export interface UseDataTableFetchOptions<T extends DataTableItem> {
  pagination: ComputedRef<false | 'client' | 'server'>;
  getData: ComputedRef<((params: GetDataParams) => GetDataResult<T> | Promise<GetDataResult<T>>) | undefined>;
  hasItems: ComputedRef<boolean>;
  loadingProp: ComputedRef<boolean | undefined>;
  initialPagination?: Partial<PaginationState>;
  perPages: Ref<number[]>;
  sorting: Ref<SortingState>;
  searchTerm: Ref<string>;
  searchDebounce: number;
  data: Ref<T[]>;
  getTableApi: () => DataTableApi<T> | undefined;
  getRows: () => DataTableRow<T>[];
  onDataLoaded?: () => void | Promise<void>;
  onReset?: () => void;
}

export function useDataTableFetch<T extends DataTableItem>(options: UseDataTableFetchOptions<T>) {
  const paginationState = ref<PaginationState>({
    pageIndex: options.initialPagination?.pageIndex ?? 0,
    pageSize: options.initialPagination?.pageSize ?? options.perPages.value[0] ?? 10
  });

  const isPaginated = computed(() => (
    options.pagination.value === 'client' || options.pagination.value === 'server'
  ));
  const isServerPagination = computed(() => options.pagination.value === 'server');

  const total = ref(0);
  let activeRequestId = 0;

  const _loading = ref(isServerPagination.value && typeof options.getData.value === 'function');
  const isLoading = computed({
    get: () => Boolean(options.loadingProp.value || _loading.value),
    set: (value) => {
      _loading.value = value;
    }
  });

  const totalRowCount = computed(() => options.getTableApi()?.getRowCount() || 0);

  const hasPrevPaginationSimple = computed(() => paginationState.value.pageIndex > 0);
  const hasNextPaginationSimple = computed(() => (
    (paginationState.value.pageIndex + 1) * paginationState.value.pageSize < totalRowCount.value
  ));

  const hasMultipleRemotePages = computed(() => {
    if (!isServerPagination.value) {
      return false;
    }

    return hasPrevPaginationSimple.value || (paginationState.value.pageIndex + 1) * paginationState.value.pageSize < total.value;
  });

  const fetchParams = computed<GetDataParams>(() => {
    const tableApi = options.getTableApi();
    const _sorting = options.sorting.value.map((v) => ({
      col: v.id,
      dir: v.desc ? 'desc' as const : 'asc' as const
    }));
    const useMultiSort = Boolean(tableApi?.options.enableMultiSort) || _sorting.length > 1;

    return {
      page: paginationState.value.pageIndex + 1,
      perpage: paginationState.value.pageSize,
      q: options.searchTerm.value,
      ...(useMultiSort && _sorting.length > 0 && {
        sorting: _sorting
      }),
      ...(!useMultiSort && _sorting.length === 1 && {
        order_by: _sorting[0]?.col,
        order_dir: _sorting[0]?.dir
      })
    };
  });

  const debouncedSearchFetch = useDebounceFn(() => {
    if (!isPaginated.value) {
      return;
    }

    options.getTableApi()?.setPageIndex(0);
    options.data.value = [];
    total.value = 0;
    nextTick(fetchData);
  }, options.searchDebounce);

  async function fetchData() {
    const fetcher = options.getData.value;
    if (typeof fetcher !== 'function') {
      isLoading.value = false;
      return;
    }

    const requestId = ++activeRequestId;

    try {
      isLoading.value = true;
      const result = await fetcher(fetchParams.value);

      if (requestId !== activeRequestId) {
        return;
      }

      options.data.value = result.data;
      total.value = isServerPagination.value ? result.total ?? 0 : result.data.length;

      await options.onDataLoaded?.();
    }
    catch (err) {
      if (requestId === activeRequestId) {
        displayError(err);
      }
    }
    finally {
      if (requestId === activeRequestId) {
        isLoading.value = false;
      }
    }
  }

  function onChangePage(value: number) {
    const index = value - 1;
    if (index === paginationState.value.pageIndex) {
      return;
    }

    options.getTableApi()?.setPageIndex(index);
    if (isServerPagination.value) {
      options.data.value = [];
      fetchData();
    }
  }

  function onPrevPaginationSimple() {
    if (!hasPrevPaginationSimple.value || isLoading.value) {
      return;
    }

    const page = paginationState.value.pageIndex;
    onChangePage(page);
  }

  function onNextPaginationSimple() {
    if (!hasNextPaginationSimple.value || isLoading.value) {
      return;
    }

    const page = paginationState.value.pageIndex + 2;
    onChangePage(page);
  }

  function onChangePerPage(value: number) {
    const tableApi = options.getTableApi();
    tableApi?.setPageSize(value);
    if (isServerPagination.value) {
      tableApi?.setPageIndex(0);
      options.data.value = [];
      fetchData();
    }
  }

  function onSorting(updaterOrValue: any) {
    valueUpdater(updaterOrValue, options.sorting);
    if (isServerPagination.value) {
      options.getTableApi()?.setPageIndex(0);
      options.data.value = [];
      fetchData();
    }
  }

  function onInputSearch(value: string) {
    if (isServerPagination.value) {
      debouncedSearchFetch();
      return;
    }

    options.getTableApi()?.setGlobalFilter(value);
    onChangePage(1);
  }

  async function refresh() {
    await fetchData();
  }

  async function reset() {
    options.onReset?.();
    options.getTableApi()?.setPageIndex(0);

    if (options.hasItems.value) {
      return;
    }

    const hasFetcher = typeof options.getData.value === 'function';
    isLoading.value = hasFetcher;
    options.data.value = [];
    total.value = 0;

    await nextTick();
    await fetchData();
  }

  return {
    paginationState,
    isPaginated,
    isServerPagination,
    total,
    isLoading,
    hasPrevPaginationSimple,
    hasNextPaginationSimple,
    hasMultipleRemotePages,
    totalRowCount,
    fetchParams,
    fetchData,
    onChangePage,
    onPrevPaginationSimple,
    onNextPaginationSimple,
    onChangePerPage,
    onSorting,
    onInputSearch,
    refresh,
    reset
  };
}
