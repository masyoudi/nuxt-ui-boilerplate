import type { RowSelectionState, Updater } from '@tanstack/vue-table';
import type { ComputedRef, Ref } from 'vue';
import type { DataTableApi } from './features';
import type { DataTableItem } from './types';
import { valueUpdater } from './utils';

export interface UseDataTableSelectionOptions<T extends DataTableItem> {
  isServerPagination: ComputedRef<boolean>;
  hasMultipleRemotePages: ComputedRef<boolean>;
  rowSelection: Ref<RowSelectionState>;
  getTableApi: () => DataTableApi<T> | undefined;
}

function getSelectedIdSet(selection: RowSelectionState | undefined) {
  const ids = new Set<string>();
  for (const [id, selected] of Object.entries(selection || {})) {
    if (selected) {
      ids.add(id);
    }
  }
  return ids;
}

export function useDataTableSelection<T extends DataTableItem>(options: UseDataTableSelectionOptions<T>) {
  const selectedRows = ref<Record<string, Record<string, any>>>({});
  const isAllRemoteSelected = ref(false);
  const excludedRowIds = ref<Set<string>>(new Set());

  const excludedIds = computed(() => Array.from(excludedRowIds.value));

  function getHeaderSelectionState(): boolean | 'indeterminate' {
    const tableApi = options.getTableApi();
    if (!tableApi) {
      return false;
    }

    if (!options.isServerPagination.value) {
      if (tableApi.getIsAllRowsSelected()) {
        return true;
      }

      return tableApi.getFilteredRowModel().flatRows.some((row) => row.getIsSelected()) ? 'indeterminate' : false;
    }

    const selectedIds = getSelectedIdSet(options.rowSelection.value);

    if (isAllRemoteSelected.value) {
      if (excludedRowIds.value.size === 0) {
        return true;
      }

      if (!options.hasMultipleRemotePages.value && selectedIds.size === 0) {
        return false;
      }

      return 'indeterminate';
    }

    if (selectedIds.size === 0) {
      return false;
    }

    if (!options.hasMultipleRemotePages.value && tableApi.getIsAllPageRowsSelected()) {
      return true;
    }

    return 'indeterminate';
  }

  function selectAllCurrentRemotePage() {
    const tableApi = options.getTableApi();
    if (!tableApi) {
      return;
    }

    const nextSelection = Object.entries(options.rowSelection.value || {}).reduce((acc, [id, selected]) => {
      if (selected) {
        acc.set(id, true);
      }

      return acc;
    }, new Map<string, true>());
    const nextSelectedRows = new Map<string, Record<string, any>>(Object.entries(selectedRows.value));

    for (const row of tableApi.getRowModel().rows) {
      if (!row.getCanSelect()) {
        continue;
      }

      if (excludedRowIds.value.has(row.id)) {
        nextSelection.delete(row.id);
        nextSelectedRows.delete(row.id);
        continue;
      }

      nextSelection.set(row.id, true);
      nextSelectedRows.set(row.id, row.original as Record<string, any>);
    }

    options.rowSelection.value = Object.fromEntries(nextSelection);
    selectedRows.value = Object.fromEntries(nextSelectedRows);
  }

  function clearSelection() {
    isAllRemoteSelected.value = false;
    excludedRowIds.value = new Set();
    options.rowSelection.value = {};
    selectedRows.value = {};
  }

  function onToggleAllRows(checked: boolean) {
    const tableApi = options.getTableApi();
    if (!tableApi) {
      return;
    }

    if (!options.isServerPagination.value) {
      tableApi.toggleAllRowsSelected(checked);
      return;
    }

    if (!checked) {
      clearSelection();
      return;
    }

    isAllRemoteSelected.value = true;
    excludedRowIds.value = new Set();
    selectAllCurrentRemotePage();
  }

  async function onRowSelectionChange(updaterOrValue: Updater<RowSelectionState>) {
    const prevSelection = options.rowSelection.value || {};
    valueUpdater(updaterOrValue, options.rowSelection);

    if (options.isServerPagination.value && isAllRemoteSelected.value) {
      const nextSelection = options.rowSelection.value || {};
      const nextExcluded = new Set(excludedRowIds.value);
      const tableApi = options.getTableApi();

      for (const row of tableApi?.getRowModel().rows ?? []) {
        if (!row.getCanSelect()) {
          continue;
        }

        const wasSelected = Boolean(prevSelection[row.id]);
        const isNowSelected = Boolean(nextSelection[row.id]);

        if (wasSelected && !isNowSelected) {
          nextExcluded.add(row.id);
        }
        else if (!wasSelected && isNowSelected) {
          nextExcluded.delete(row.id);
        }
      }

      excludedRowIds.value = nextExcluded;

      if (!options.hasMultipleRemotePages.value && getSelectedIdSet(nextSelection).size === 0) {
        isAllRemoteSelected.value = false;
        excludedRowIds.value = new Set();
      }
    }

    await nextTick();

    const tableApi = options.getTableApi();
    if (!tableApi) {
      return;
    }

    const rowsMap = Object.fromEntries(
      tableApi.getSelectedRowModel().rows.map((item) => [item.id, item.original as Record<string, any>])
    );

    if (!options.isServerPagination.value) {
      selectedRows.value = rowsMap;
      return;
    }

    const selectedIds = getSelectedIdSet(options.rowSelection.value);
    selectedRows.value = Object.fromEntries(
      Object.entries({ ...selectedRows.value, ...rowsMap }).filter(([key]) => selectedIds.has(key))
    );
  }

  async function syncRemoteSelection() {
    if (!options.isServerPagination.value || !isAllRemoteSelected.value) {
      return;
    }

    await nextTick();
    selectAllCurrentRemotePage();
  }

  return {
    selectedRows,
    isAllRemoteSelected,
    excludedRowIds: excludedIds,
    getHeaderSelectionState,
    onToggleAllRows,
    onRowSelectionChange,
    syncRemoteSelection,
    clearSelection
  };
}
