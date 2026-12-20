<template>
  <Primitive
    :as="props.as"
    data-slot="root"
    :class="cn('w-full', props?.class)"
  >
    <DefineRowTemplate v-slot="{ row, index }">
      <tr
        :ref="measureRowRef"
        :[indexAttribute]="index"
        :data-selected="row.getIsSelected()"
        :data-row-striped="getRowStripe(row)"
        :data-selectable="!!props.onSelect || !!props.onHover || !!props.onContextmenu"
        :data-expanded="row.getIsExpanded()"
        :data-pinned="row.getIsPinned() || undefined"
        :data-hovered="hoveredRowId && hoveredRowId === row.id"
        :role="props.onSelect ? 'button' : undefined"
        :tabindex="props.onSelect ? 0 : undefined"
        data-slot="tr"
        :class="uiTable.tr({ class: [props.ui?.tr, resolveValue(meta.class?.tr, row)] })"
        :style="resolveValue(meta.style?.tr, row)"
        @click="onRowSelect($event, row)"
        @keydown.self.exact.enter.space="onRowSelect($event, row)"
        @pointerenter="onRowHover($event, row)"
        @pointerleave="onRowHover($event, null)"
        @contextmenu="onRowContextmenu($event, row)"
      >
        <td
          v-for="cell in row.getVisibleCells()"
          :key="cell.id"
          :colspan="resolveValue(getColumnMeta(cell.column)?.colspan?.td, cell)"
          :rowspan="resolveValue(getColumnMeta(cell.column)?.rowspan?.td, cell)"
          data-slot="td"
          :data-label="findHeaderLabel(columnDefs, cell.column.id)"
          :data-pinned="cell.column.getIsPinned()"
          :data-pinned-index="cell.column.getIsPinned() ? cell.column.getPinnedIndex() : undefined"
          :data-pinned-section="getColumnPinningSection(cell.column)"
          :class="uiTable.td({
            class: [props.ui?.td, resolveValue(getColumnMeta(cell.column)?.class?.td, cell)],
            pinned: !!cell.column.getIsPinned()
          })"
          :style="[
            getColumnStyles(cell.column),
            resolveValue(getColumnMeta(cell.column)?.style?.td, cell)
          ]"
        >
          <FlexRender :cell="cell" />
        </td>
      </tr>

      <TransitionGroup
        v-bind="props.expandedTransition"
        @after-enter="onExpandedRowMounted({ el: $event })"
        @after-leave="onExpandedRowUnmounted({ el: $event })"
      >
        <slot
          v-if="row.getIsExpanded()"
          name="expanded"
          :row="row"
          :table="tableApi"
          :numbering="getNumbering(row)"
          :ui="{
            tr: uiTable.tr({ class: props.ui?.tr }),
            td: uiTable.td({ class: props.ui?.td })
          }"
        />
      </TransitionGroup>
    </DefineRowTemplate>

    <div :class="cn('grid grid-cols-1 lg:grid-cols-2 gap-5 mb-4', props.uiLayout?.toolbar)">
      <div class="relative">
        <div class="relative flex flex-wrap justify-end gap-4">
          <slot
            name="toolbar"
            :table="tableApi"
            :data="coreRows.map((r) => r.original)"
            :loading="isLoading"
          />
        </div>
      </div>
      <div class="relative">
        <div
          v-if="isSearchable"
          class="flex flex-wrap justify-end gap-4"
        >
          <UInput
            v-model="searchTerm"
            icon="mdi:magnify"
            class="w-0 min-w-62 lg:min-w-75"
            v-bind="searchInputProps"
            @update:model-value="onInputSearch"
          />
        </div>
      </div>
    </div>

    <div
      ref="wrapperRef"
      :class="uiTable.root({ class: ['w-full flex-1', props.ui?.root] })"
    >
      <table
        ref="tableRef"
        :aria-busy="isLoading ? 'true' : undefined"
        data-slot="base"
        :class="uiTable.base({ class: [props.ui?.base] })"
      >
        <caption
          v-if="props.caption || !!slots.caption"
          data-slot="caption"
          :class="uiTable.caption({ class: props.ui?.caption })"
        >
          <slot name="caption">
            {{ props.caption }}
          </slot>
        </caption>

        <thead
          data-slot="thead"
          :class="uiTable.thead({ class: props.ui?.thead })"
        >
          <tr
            v-for="headerGroup in headerGroups"
            :key="headerGroup.id"
            data-slot="tr"
            :class="uiTable.tr({ class: props.ui?.tr })"
          >
            <th
              v-for="{ header, rowSpan } in headerGroup.headers"
              :key="header.id"
              :scope="header.colSpan > 1 ? 'colgroup' : 'col'"
              :colspan="header.colSpan > 1 ? header.colSpan : undefined"
              :rowspan="rowSpan > 1 ? rowSpan : undefined"
              :aria-sort="getAriaSort(tableApi, header)"
              data-slot="th"
              :data-pinned="header.column.getIsPinned()"
              :data-pinned-index="header.column.getIsPinned() ? header.column.getPinnedIndex() : undefined"
              :data-pinned-section="getColumnPinningSection(header.column)"
              :data-column-order-id="isColumnReorderable(header) ? header.column.id : undefined"
              :data-reorderable="isColumnReorderable(header) || undefined"
              :data-dragging="draggedColumnId === header.column.id || undefined"
              :data-drop-target="dropTargetColumnId === header.column.id && draggedColumnId !== header.column.id || undefined"
              :class="uiTable.th({
                class: resolveHeaderClass(header),
                pinned: !!header.column.getIsPinned()
              })"
              :style="[
                getColumnStyles(header.column),
                resolveValue(getColumnMeta(header.column)?.style?.th, header)
              ]"
              @dragstart="isColumnReorderable(header) && onColumnDragStart($event, header.column.id)"
              @dragenter="onColumnDragEnter($event, header)"
              @dragleave="onColumnDragLeave($event, header)"
              @dragover="onColumnDragOver($event, header)"
              @drop="isColumnReorderable(header) && onColumnDrop($event, header.column.id)"
              @dragend="resetColumnReorderState"
            >
              <div
                v-if="isColumnReorderable(header)"
                class="flex h-full w-full items-center gap-2"
                :class="props.variant === 'separated' ? 'px-4 py-1' : 'px-4 py-3.5'"
              >
                <UButton
                  class="cursor-grab active:cursor-grabbing"
                  v-bind="columnReorderingOptions?.handleProps"
                  :draggable="true"
                  :aria-label="`Move ${getColumnReorderLabel(header)} column`"
                  @click.stop
                />

                <div class="min-w-0 flex-1">
                  <FlexRender :header="header" />
                </div>
              </div>

              <FlexRender
                v-else-if="!header.isPlaceholder"
                :header="header"
              />
            </th>
          </tr>

          <tr
            data-slot="separator"
            :class="uiTable.separator({ class: props.ui?.separator })"
          />
        </thead>

        <tbody
          data-slot="tbody"
          :class="uiTable.tbody({
            class: [props.ui?.tbody, rows.length > 0 && isLoading && 'opacity-55 pointer-events-none transition-opacity duration-200']
          })"
        >
          <slot
            name="body-top"
            :table="tableApi"
            :ui="{
              tr: uiTable.tr({ class: props.ui?.tr }),
              td: uiTable.td({ class: props.ui?.td })
            }"
          />

          <template v-if="rows.length">
            <ReuseRowTemplate
              v-for="row in topRows"
              :key="row.id"
              :row="row"
            />

            <template v-if="virtualizer">
              <tr
                v-if="virtualPaddingTop > 0"
                :style="{ height: `${virtualPaddingTop}px` }"
                aria-hidden="true"
              >
                <td :colspan="visibleLeafColumnCount" />
              </tr>
              <template
                v-for="virtualRow in virtualItems"
                :key="centerRows[virtualRow.index]?.id ?? `virtual-${virtualRow.index}`"
              >
                <ReuseRowTemplate
                  v-if="centerRows[virtualRow.index]"
                  :row="centerRows[virtualRow.index]!"
                  :index="virtualRow.index"
                />
              </template>
              <tr
                v-if="virtualPaddingBottom > 0"
                :style="{ height: `${virtualPaddingBottom}px` }"
                aria-hidden="true"
              >
                <td :colspan="visibleLeafColumnCount" />
              </tr>
            </template>

            <template v-else>
              <ReuseRowTemplate
                v-for="row in centerRows"
                :key="row.id"
                :row="row"
              />
            </template>

            <ReuseRowTemplate
              v-for="row in bottomRows"
              :key="row.id"
              :row="row"
            />
          </template>

          <template v-else-if="isLoading">
            <tr
              v-if="slots.loading"
              :class="uiTable.tr({ class: props.ui?.tr })"
            >
              <td
                :colspan="visibleLeafColumnCount"
                data-slot="loading"
                :class="uiTable.loading({ class: props.ui?.loading })"
              >
                <slot name="loading" />
              </td>
            </tr>
            <tr
              v-for="skeletonRow in 5"
              v-else
              :key="`skeleton-${skeletonRow}`"
              data-slot="tr"
              :class="uiTable.tr({ class: props.ui?.tr })"
            >
              <td
                v-for="(col, colIndex) in tableApi?.getVisibleLeafColumns() ?? []"
                :key="`${skeletonRow}-${col.id}`"
                data-slot="td"
                :class="uiTable.td({ class: [props.ui?.td, 'py-3.5 px-4', props.mobileCards && 'items-center before:content-none'] })"
              >
                <USkeleton
                  v-if="props.mobileCards"
                  class="h-4 w-24 shrink-0 rounded-md lg:hidden"
                />
                <USkeleton
                  class="h-4 rounded-md"
                  :class="col.id === '__numbering' || col.id === '__selection' ? 'w-6' : colIndex === 0 ? 'w-1/2 lg:w-3/4' : 'w-2/5 lg:w-2/3'"
                />
              </td>
            </tr>
          </template>

          <tr
            v-else
            :class="uiTable.tr({ class: props.ui?.tr })"
          >
            <td
              :colspan="visibleLeafColumnCount"
              data-slot="empty"
              :class="uiTable.empty({ class: props.ui?.empty })"
            >
              <slot name="empty">
                <div class="flex flex-col py-20">
                  <div class="flex justify-center mb-2">
                    <UIcon
                      name="ph:database-bold"
                      class="size-8"
                    />
                  </div>
                  <p class="text-center">
                    {{ props.empty || 'No data available' }}
                  </p>
                </div>
              </slot>
            </td>
          </tr>

          <slot
            name="body-bottom"
            :table="tableApi"
            :ui="{
              tr: uiTable.tr({ class: props.ui?.tr }),
              td: uiTable.td({ class: props.ui?.td })
            }"
          />
        </tbody>

        <tfoot
          v-if="hasFooter"
          :class="uiTable.tfoot({ class: props.ui?.tfoot })"
          data-slot="tfoot"
        >
          <tr
            data-slot="separator"
            :class="uiTable.separator({ class: props.ui?.separator })"
          />
          <tr
            v-for="footerGroup in tableApi.getFooterGroups()"
            :key="footerGroup.id"
            data-slot="tr"
            :class="uiTable.tr({ class: props.ui?.tr })"
          >
            <th
              v-for="header in footerGroup.headers"
              :key="header.id"
              :scope="header.colSpan > 1 ? 'colgroup' : 'col'"
              :colspan="header.colSpan > 1 ? header.colSpan : undefined"
              :rowspan="header.rowSpan > 1 ? header.rowSpan : undefined"
              data-slot="th"
              :data-pinned="header.column.getIsPinned()"
              :data-pinned-index="header.column.getIsPinned() ? header.column.getPinnedIndex() : undefined"
              :data-pinned-section="getColumnPinningSection(header.column)"
              :class="uiTable.th({
                class: [props.ui?.th, resolveValue(getColumnMeta(header.column)?.class?.th, header)],
                pinned: !!header.column.getIsPinned()
              })"
              :style="[
                getColumnStyles(header.column),
                resolveValue(getColumnMeta(header.column)?.style?.th, header)
              ]"
            >
              <FlexRender
                v-if="!header.isPlaceholder"
                :footer="header"
              />
            </th>
          </tr>
        </tfoot>
      </table>
    </div>

    <DataTablePagination
      v-if="isPaginated"
      :page-index="paginationState.pageIndex"
      :page-size="paginationState.pageSize"
      :total-row-count="totalRowCount"
      :pagination-simple="props.paginationSimple"
      :has-prev-pagination-simple="hasPrevPaginationSimple"
      :has-next-pagination-simple="hasNextPaginationSimple"
      :is-loading="isLoading"
      :ui-pagination="props.uiPagination"
      :pagination-class="props.uiLayout?.pagination"
      @change-page="onChangePage"
      @prev-simple="onPrevPaginationSimple"
      @next-simple="onNextPaginationSimple"
    >
      <template
        v-if="props.showPerPage"
        #bottom-left
      >
        <div

          class="inline-flex items-center gap-x-2"
        >
          <div class="inline-flex text-sm">
            Show
          </div>
          <USelect
            :model-value="paginationState.pageSize"
            :items="pageSizeOptions"
            trailing-icon="mdi:menu-down"
            :ui="{
              content: 'z-40'
            }"
            :content="{
              bodyLock: false,
              position: 'popper',
              positionStrategy: 'absolute'
            }"
            class="w-19"
            @update:model-value="onChangePerPage"
          />
          <div class="inline-flex text-sm">
            entries
          </div>
        </div>
      </template>
    </DataTablePagination>
  </Primitive>
</template>

<script lang="ts">
import type {
  ColumnFiltersState,
  ColumnOrderState,
  ColumnPinningState,
  ColumnSizingState,
  columnResizingState as ColumnSizingInfoState,
  ExpandedState,
  GroupingState,
  RowPinningState,
  RowSelectionState,
  SortingState,
  ColumnVisibilityState as VisibilityState
} from '@tanstack/vue-table';
import { FlexRender, useTable } from '@tanstack/vue-table';
import type { InputProps } from '@nuxt/ui';
import { createRef, createReusableTemplate, reactivePick } from '@vueuse/core';
import { Primitive, useForwardProps } from 'reka-ui';
import { cn } from 'tailwind-variants';
import defu from 'defu';
import { dataTableFeatures } from './features';
import type { DataTableApi, DataTableHeader, DataTableTanStackOptions } from './features';
import type {
  DataTableColumnDef,
  DataTableItem,
  DataTableProps,
  DataTableRow,
  DataTableSlots
} from './types';
import { dataTableTheme } from './theme';
import {
  getAriaSort,
  getColumnMeta,
  getColumnPinningSection,
  getColumnStyles,
  resolveValue,
  valueUpdater
} from './utils';
import {
  DATA_TABLE_COLUMN_NODE_NAMES,
  createNumberingColumn,
  createSelectionColumn,
  defineDataTableColumn,
  filterVisibleColumns,
  findHeaderLabel,
  getHierarchicalRowNumber,
  getRowNumbering,
  hasColumnFooter
} from './columns';
import { useDataTableFetch } from './useDataTableFetch';
import { useDataTableSelection } from './useDataTableSelection';
import { useColumnReorder } from './useColumnReorder';
import { useDataTableVirtualizer } from './useDataTableVirtualizer';
import DataTablePagination from './DataTablePagination.vue';

export type {
  DataTableColumnGroupProps,
  DataTableColumnGroupSlots
} from './DataTableColumnGroup.vue';

export type {
  DataTableColumnDef,
  DataTableColumnReorderEvent,
  DataTableColumnReorderingOptions,
  DataTableItem,
  DataTableOptions,
  DataTableProps,
  DataTableRow,
  DataTableSlots,
  GetDataParams,
  GetDataResult
} from './types';
</script>

<script setup lang="ts" generic="T extends DataTableItem">
const props = withDefaults(defineProps<DataTableProps<T>>(), {
  as: 'div',
  pagination: 'client',
  virtualize: false,
  showPerPage: true,
  searchInput: () => ({
    placeholder: 'Search...'
  }),
  searchDebounce: 350,
  enableGlobalFilter: undefined,
  initialState: () => ({
    pagination: {
      pageIndex: 0,
      pageSize: 10
    }
  }),
  expandedTransition: () => ({
    enterActiveClass: 'animate-[slide-in-from-top-and-fade_200ms_ease-out]',
    leaveActiveClass: 'animate-[slide-out-to-top-and-fade_200ms_ease-in]'
  }),
  watchOptions: () => ({
    deep: true
  }),
  numbering: () => ({
    label: 'No.'
  }),
  mobileCards: true,
  variant: 'separated'
});
const slots = defineSlots<DataTableSlots<T>>();

const wrapperRef = useTemplateRef<HTMLElement>('wrapperRef');
const tableRef = useTemplateRef<HTMLTableElement>('tableRef');

const initialSorting = [...(props.initialState?.sorting ?? [])];
const initialRowSelection = { ...(props.initialState?.rowSelection ?? {}) };
const initialGlobalFilter = props.initialState?.globalFilter;

const globalFilter = defineModel<string | Record<string, any>>('globalFilter');
const columnFilters = defineModel<ColumnFiltersState>('columnFilters');
const columnOrder = defineModel<ColumnOrderState>('columnOrder');
const columnPinning = defineModel<ColumnPinningState>('columnPinning');
const columnSizing = defineModel<ColumnSizingState>('columnSizing');
const columnSizingInfo = defineModel<ColumnSizingInfoState>('columnSizingInfo');
const columnVisibility = defineModel<VisibilityState>('columnVisibility');
const sortingModel = defineModel<SortingState>('sorting', {
  required: false
});
const sorting = computed<SortingState>({
  get: () => sortingModel.value ?? initialSorting,
  set: (value) => {
    sortingModel.value = value;
  }
});
const grouping = defineModel<GroupingState>('grouping');
const expanded = defineModel<ExpandedState>('expanded');
const rowSelectionModel = defineModel<RowSelectionState>('rowSelection', {
  required: false
});
const rowSelection = computed<RowSelectionState>({
  get: () => rowSelectionModel.value ?? initialRowSelection,
  set: (value) => {
    rowSelectionModel.value = value;
  }
});
const rowPinning = defineModel<RowPinningState>('rowPinning');

if (globalFilter.value === undefined && initialGlobalFilter !== undefined) {
  globalFilter.value = typeof initialGlobalFilter === 'object' && initialGlobalFilter !== null ? { ...initialGlobalFilter } : initialGlobalFilter;
}
const perPages = defineModel<number[]>('perPages', {
  default: () => [10, 25, 50, 75, 100]
});

const data = createRef(props.items ? [...props.items] : [], props.watchOptions?.deep !== false);
const searchTerm = ref(typeof initialGlobalFilter === 'string' ? initialGlobalFilter : '');
const meta = computed(() => props.meta ?? {});

const searchInputProps = toRef(() => defu(typeof props.searchInput === 'object' ? props.searchInput : {}, {
  placeholder: 'Search...'
}) as Omit<InputProps, 'modelValue' | 'defaultValue'>);
const searchFields = computed(() => toArray(props.searchField, true).filter((field) => typeof field === 'string' && field.trim().length > 0));

const {
  paginationState,
  isPaginated,
  isServerPagination,
  total,
  isLoading,
  hasPrevPaginationSimple,
  hasNextPaginationSimple,
  hasMultipleRemotePages,
  totalRowCount,
  fetchData,
  onChangePage,
  onPrevPaginationSimple,
  onNextPaginationSimple,
  onChangePerPage,
  onSorting,
  onInputSearch,
  refresh,
  reset
} = useDataTableFetch<T>({
  pagination: computed(() => props.pagination),
  getData: computed(() => props.getData),
  hasItems: computed(() => Array.isArray(props.items)),
  loadingProp: computed(() => props.loading),
  initialPagination: props.initialState?.pagination,
  perPages,
  sorting,
  searchTerm,
  searchDebounce: props.searchDebounce,
  data,
  getTableApi: (): DataTableApi<T> | undefined => tableApi,
  getRows: (): DataTableRow<T>[] => rows.value,
  onDataLoaded: async (): Promise<void> => {
    await syncRemoteSelection();
  },
  onReset: (): void => {
    clearSelection();
  }
});

const pageSizeOptions = computed(() => {
  const sizes = perPages.value;
  const current = paginationState.value.pageSize;

  return sizes.includes(current) ? sizes : [...sizes, current].sort((a, b) => a - b);
});
const isSearchable = computed(() => props.searchInput !== false && (isServerPagination.value || searchFields.value.length > 0));

const {
  selectedRows,
  isAllRemoteSelected,
  excludedRowIds,
  getHeaderSelectionState,
  onToggleAllRows,
  onRowSelectionChange,
  syncRemoteSelection,
  clearSelection
} = useDataTableSelection<T>({
  isServerPagination,
  hasMultipleRemotePages,
  rowSelection,
  getTableApi: (): DataTableApi<T> | undefined => tableApi
});

const numberingProps = computed(() => props.numbering ? props.numbering : undefined);
const numberingEnabled = computed(() => props.numbering !== false);
const columnNumbering = computed<DataTableColumnDef<T>>(() => createNumberingColumn<T>({
  numbering: numberingProps,
  enabled: numberingEnabled,
  isPaginated,
  isServerPagination,
  paginationState
}));

const selectionProps = toRef(() => defu(typeof props.selection === 'boolean' ? {} : props.selection, {
  label: 'Selection'
}));
const selectionEnabled = computed(() => props.selection === true || typeof props.selection === 'object');
const columnSelection = computed<DataTableColumnDef<T>>(() => createSelectionColumn<T>({
  selection: selectionProps,
  enabled: selectionEnabled,
  getHeaderSelectionState,
  onToggleAllRows
}));

const columnNodes = computed(() => {
  if (typeof slots.default !== 'function') {
    return [];
  }

  return findNodeChildrens(slots.default(), ...DATA_TABLE_COLUMN_NODE_NAMES);
});

const columnDefs = computed<DataTableColumnDef<T>[]>(() => {
  const baseColumns = Array.isArray(props.columns) ? (props.columns as DataTableColumnDef<T>[]) : columnNodes.value.map((node, i) => defineDataTableColumn<T>(node, i));

  const _columns: DataTableColumnDef<T>[] = [
    columnSelection.value,
    columnNumbering.value,
    ...baseColumns
  ];

  return filterVisibleColumns(_columns);
});

const hasFooter = computed(() => hasColumnFooter(columnDefs.value));

const TABLE_OPTIONS = [
  'autoResetAll',
  'debugAll',
  'debugCells',
  'debugColumns',
  'debugHeaders',
  'debugRows',
  'debugTable',
  'defaultColumn',
  'getSubRows',
  'initialState',
  'mergeOptions',
  'renderFallbackValue'
] as const;

const tableProps = useForwardProps(reactivePick(props, ...TABLE_OPTIONS));

const getResolvedRowId: NonNullable<DataTableTanStackOptions<T>['getRowId']> = (row, index, parent) => {
  const rowId = props.getRowId?.(row, index, parent) ?? (row as any)?.id ?? (row as any)?.code;
  if (rowId !== undefined && rowId !== null && rowId !== '') {
    return String(rowId);
  }

  return parent ? `${parent.id}.${index}` : String(index);
};

const clientGlobalFilterFn = (row: DataTableRow<T>, _columnId: string, filterValue: unknown) => {
  const fields = searchFields.value;
  const query = String(filterValue ?? searchTerm.value ?? '').trim().toLowerCase();
  if (!query || !fields.length) {
    return true;
  }

  const matches = fields.map((field) => (
    String(getObjectValue(row.original as any, field) ?? '').toLowerCase().includes(query)
  ));

  return matches.some((isMatch) => isMatch);
};

const tableState = computed(() => ({
  globalFilter: globalFilter.value ?? searchTerm.value,
  ...(columnFilters.value !== undefined && { columnFilters: columnFilters.value }),
  ...(columnVisibility.value !== undefined && { columnVisibility: columnVisibility.value }),
  ...(columnPinning.value !== undefined && { columnPinning: columnPinning.value }),
  ...(expanded.value !== undefined && { expanded: expanded.value }),
  rowSelection: rowSelection.value,
  ...(rowPinning.value !== undefined && { rowPinning: rowPinning.value }),
  sorting: sorting.value,
  ...(grouping.value !== undefined && { grouping: grouping.value }),
  ...(columnOrder.value !== undefined && { columnOrder: columnOrder.value }),
  ...(columnSizing.value !== undefined && { columnSizing: columnSizing.value }),
  ...(columnSizingInfo.value !== undefined && { columnResizing: columnSizingInfo.value }),
  pagination: paginationState.value
}));

function syncOptionalModel(target: Ref<any>, getFallback: () => any, updaterOrValue: any) {
  const current = target.value !== undefined ? target.value : getFallback();
  target.value = typeof updaterOrValue === 'function' ? updaterOrValue(current) : updaterOrValue;
}

const tableApi: DataTableApi<T> = useTable({
  features: dataTableFeatures,
  ...tableProps.value,
  get data() {
    return data.value;
  },
  get columns() {
    return columnDefs.value;
  },
  get getRowId() {
    return getResolvedRowId;
  },
  get meta() {
    return meta.value;
  },
  ...(!isServerPagination.value && isSearchable.value && {
    globalFilterFn: clientGlobalFilterFn
  }),
  get enableGlobalFilter() {
    return props.enableGlobalFilter ?? (!isServerPagination.value && isSearchable.value);
  },
  ...(props.globalFilterOptions || {}),
  onGlobalFilterChange: (updaterOrValue: any) => {
    if (globalFilter.value !== undefined) {
      valueUpdater(updaterOrValue, globalFilter);
      return;
    }

    valueUpdater(updaterOrValue, searchTerm);
  },
  ...(props.columnFiltersOptions || {}),
  get manualFiltering() {
    return isServerPagination.value;
  },
  onColumnFiltersChange: (updaterOrValue: any) => syncOptionalModel(columnFilters, () => tableApi.store.state.columnFilters ?? [], updaterOrValue),
  onColumnOrderChange: (updaterOrValue: any) => syncOptionalModel(columnOrder, () => tableApi.store.state.columnOrder ?? [], updaterOrValue),
  ...(props.columnPinningOptions || {}),
  onColumnPinningChange: (updaterOrValue: any) => syncOptionalModel(columnPinning, () => tableApi.store.state.columnPinning ?? {}, updaterOrValue),
  ...(props.columnSizingOptions || {}),
  onColumnSizingChange: (updaterOrValue: any) => syncOptionalModel(columnSizing, () => tableApi.store.state.columnSizing ?? {}, updaterOrValue),
  onColumnResizingChange: (updaterOrValue: any) => syncOptionalModel(columnSizingInfo, () => tableApi.store.state.columnResizing ?? {}, updaterOrValue),
  ...(props.rowSelectionOptions || {}),
  onRowSelectionChange: (updaterOrValue: any) => onRowSelectionChange(updaterOrValue),
  ...(props.rowPinningOptions || {}),
  onRowPinningChange: (updaterOrValue: any) => syncOptionalModel(rowPinning, () => tableApi.store.state.rowPinning ?? {}, updaterOrValue),
  ...(props.visibilityOptions || {}),
  onColumnVisibilityChange: (updaterOrValue: any) => syncOptionalModel(columnVisibility, () => tableApi.store.state.columnVisibility ?? {}, updaterOrValue),
  ...(props.sortingOptions || {}),
  get manualSorting() {
    return isServerPagination.value;
  },
  onSortingChange: (updaterOrValue: any) => onSorting(updaterOrValue),
  ...(props.groupingOptions || {}),
  onGroupingChange: (updaterOrValue: any) => syncOptionalModel(grouping, () => tableApi.store.state.grouping ?? [], updaterOrValue),
  ...(props.expandedOptions || {}),
  get getRowCanExpand() {
    return props.expandedOptions?.getRowCanExpand ?? (typeof slots.expanded === 'function' ? () => true : undefined);
  },
  onExpandedChange: (updaterOrValue: any) => syncOptionalModel(expanded, () => tableApi.store.state.expanded ?? {}, updaterOrValue),
  get manualPagination() {
    return !isPaginated.value || isServerPagination.value;
  },
  get rowCount() {
    return isServerPagination.value ? total.value : undefined;
  },
  ...(props.paginationOptions || {}),
  onPaginationChange: (updaterOrValue: any) => valueUpdater(updaterOrValue, paginationState),
  state: tableState
});

const headerGroups = computed(() => (tableApi?.getHeaderGroups() ?? []).map((headerGroup) => ({
  ...headerGroup,
  headers: headerGroup.headers.reduce<Array<{ header: DataTableHeader<T>; rowSpan: number }>>((acc, header) => {
    if (header.column.depth < headerGroup.depth) {
      return acc;
    }

    let current = header;
    let rowSpan = 1;
    while (current.isPlaceholder && current.subHeaders[0]) {
      rowSpan++;
      current = current.subHeaders[0];
    }

    acc.push({ header: current, rowSpan });
    return acc;
  }, [])
})));

const visibleLeafColumnCount = computed(() => Math.max(1, tableApi?.getVisibleLeafColumns().length ?? 1));
const coreRows = computed(() => tableApi.getCoreRowModel().rows);
const rows = computed(() => tableApi.getRowModel().rows);
const topRows = computed(() => props.virtualize ? [] : tableApi.getTopRows());
const bottomRows = computed(() => props.virtualize ? [] : tableApi.getBottomRows());
const centerRows = computed(() => topRows.value.length || bottomRows.value.length ? tableApi.getCenterRows() : rows.value);

const {
  isExternalScroll,
  virtualizer,
  virtualItems,
  virtualPaddingTop,
  virtualPaddingBottom,
  indexAttribute,
  measureRowRef,
  onExpandedRowMounted,
  onExpandedRowUnmounted
} = useDataTableVirtualizer<T>({
  virtualize: computed(() => props.virtualize),
  centerRows,
  wrapperRef
});

const uiTable = computed(() => dataTableTheme({
  sticky: props.sticky,
  loading: isLoading.value,
  loadingColor: props.loadingColor,
  loadingAnimation: props.loadingAnimation,
  virtualize: Boolean(props.virtualize),
  externalScroll: isExternalScroll.value,
  mobileCards: props.mobileCards,
  variant: props.variant
}));

const {
  draggedColumnId,
  dropTargetColumnId,
  columnReorderingOptions,
  isColumnReorderable,
  getColumnReorderLabel,
  resetColumnReorderState,
  onColumnDragStart,
  onColumnDragEnter,
  onColumnDragLeave,
  onColumnDragOver,
  onColumnDrop,
  resolveHeaderClass
} = useColumnReorder<T>({
  columnReordering: computed(() => props.columnReordering),
  columnOrder,
  tableRef,
  thClass: computed(() => props.ui?.th),
  getTableApi: () => tableApi,
  onColumnReorder: (event) => props.onColumnReorder?.(event)
});

const hoveredRowId = ref<string | undefined>();

const [DefineRowTemplate, ReuseRowTemplate] = createReusableTemplate<{ row: DataTableRow<T>; index?: number }>({
  props: {
    row: {
      type: Object,
      required: true
    },
    index: {
      type: Number,
      required: false
    }
  }
});

function getRowStripe(row: DataTableRow<T>) {
  const displayIndex = row.getDisplayIndex();
  const index = displayIndex >= 0 ? displayIndex : row.index;

  return index % 2 === 0 ? 'even' : 'odd';
}

function getNumbering(row: DataTableRow<T>) {
  const mode = numberingProps.value?.mode;

  return getRowNumbering({
    rowIndex: row.index,
    rowDisplayIndex: row.getDisplayIndex(),
    rowNumber: mode === 'hierarchical' ? getHierarchicalRowNumber(row) : undefined,
    mode,
    isPaginated: isPaginated.value,
    isServerPagination: isServerPagination.value,
    paginationState: paginationState.value
  });
}

function onRowSelect(e: Event, row: DataTableRow<T>) {
  if (typeof props.onSelect !== 'function') {
    return;
  }

  const target = e.target as HTMLElement;
  if (target.closest('a, button, input, label, select, textarea')) {
    return;
  }

  e.preventDefault();
  e.stopPropagation();

  if ((e as KeyboardEvent).repeat) {
    return;
  }

  props.onSelect(e, row);
}

function onRowHover(e: Event, row: DataTableRow<T> | null) {
  if (typeof props.onHover !== 'function') {
    return;
  }

  hoveredRowId.value = row ? row.id : undefined;
  props.onHover(e, row);
}

function onRowContextmenu(e: Event, row: DataTableRow<T>) {
  if (!props.onContextmenu) {
    return;
  }

  if (Array.isArray(props.onContextmenu)) {
    props.onContextmenu.forEach((fn) => fn(e, row));
    return;
  }
  props.onContextmenu(e, row);
}

watch(() => props.items, () => {
  data.value = props.items ? [...props.items] : [];
}, props.watchOptions);

defineExpose({
  api: tableApi,
  selectedRows,
  isAllRemoteSelected,
  excludedRowIds,
  clearSelection,
  tableRef,
  wrapperRef,
  loading: isLoading,
  clearSearch: () => {
    searchTerm.value = '';
    onInputSearch('');
  },
  refresh,
  reset
});

onMounted(() => {
  fetchData();
});
</script>
