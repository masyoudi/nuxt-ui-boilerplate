import type {
  ColumnOrderState,
  RowData,
  SortDirection,
  TableOptions_ColumnFiltering as ColumnFilteringOptions,
  TableOptions_ColumnGrouping as ColumnGroupingOptions,
  TableOptions_ColumnPinning as ColumnPinningOptions,
  TableOptions_ColumnResizing as ColumnResizingOptions,
  TableOptions_ColumnSizing as ColumnSizingOptions,
  TableOptions_ColumnVisibility as ColumnVisibilityOptions,
  TableOptions_GlobalFiltering as GlobalFilteringOptions,
  TableOptions_RowExpanding as RowExpandingOptions,
  TableOptions_RowPagination as RowPaginationOptions,
  TableOptions_RowPinning as RowPinningOptions,
  TableOptions_RowSelection as RowSelectionOptions,
  TableOptions_RowSorting as RowSortingOptions
} from '@tanstack/vue-table';
import type { VirtualizerOptions } from '@tanstack/vue-virtual';
import type { AppConfig } from '@nuxt/schema';
import type { ComponentConfig, InputProps, PaginationProps } from '@nuxt/ui';
import type { ButtonProps } from '@nuxt/ui/components/Button.vue';
import type { CheckboxProps } from '@nuxt/ui/components/Checkbox.vue';
import type theme from '#build/ui/table';
import type { ClassValue } from 'tailwind-variants';
import type { TransitionProps, VNode, WatchOptions } from 'vue';
import type {
  DataTableApi,
  DataTableCellContext,
  DataTableColumnDef as TanStackDataTableColumnDef,
  DataTableFeatures,
  DataTableHeaderContext,
  DataTableMeta,
  DataTableRow as TanStackDataTableRow,
  DataTableTanStackOptions
} from './features';

export type DataTableItem = RowData;

export type DataTableRow<T extends DataTableItem> = TanStackDataTableRow<T>;

export type DataTableColumnDef<T extends DataTableItem, D = unknown> = TanStackDataTableColumnDef<T, D> & {
  enableOrdering?: boolean;
  label?: string;
  visible?: boolean;
  columns?: DataTableColumnDef<T, unknown>[];
};

export type DataTableOptions<T extends DataTableItem = DataTableItem> = Omit<
  Partial<DataTableTanStackOptions<T>>,
  'features'
  | 'data'
  | 'columns'
  | 'state'
  | 'atoms'
  | 'onGlobalFilterChange'
  | 'onColumnFiltersChange'
  | 'onColumnOrderChange'
  | 'onColumnPinningChange'
  | 'onColumnSizingChange'
  | 'onColumnResizingChange'
  | 'onColumnVisibilityChange'
  | 'onSortingChange'
  | 'onGroupingChange'
  | 'onExpandedChange'
  | 'onRowSelectionChange'
  | 'onRowPinningChange'
  | 'onPaginationChange'
>;

export type DataTableTheme = ComponentConfig<typeof theme, AppConfig, 'table'>;

export type DataTableThemeUIProps = DataTableTheme['slots'];

export interface DataTableColumnNumbering<T extends DataTableItem> {
  label?: string;
  mode?: 'flat' | 'hierarchical';
  meta?: DataTableColumnDef<T>['meta'];
}

export type SelectionCheckboxProps = Omit<CheckboxProps, 'modelValue' | 'defaultValue'>;

export interface DataTableColumnSelection<T extends DataTableItem> {
  label?: string;
  checkboxHeaderProps?: SelectionCheckboxProps | ((cell: DataTableHeaderContext<T, unknown>) => SelectionCheckboxProps);
  checkboxCellProps?: SelectionCheckboxProps | ((cell: DataTableCellContext<T, unknown>) => SelectionCheckboxProps);
  meta?: DataTableColumnDef<T>['meta'];
}

export interface DataTableUILayout {
  toolbar?: string;
  pagination?: string;
}

export interface DataTableColumnReorderingOptions {
  animationDuration?: number;
  handleProps?: ButtonProps;
}

export interface DataTableColumnReorderEvent {
  columnId: string;
  targetColumnId: string;
  oldIndex: number;
  newIndex: number;
  columnOrder: ColumnOrderState;
}

export type DataTableVirtualizeOptions = Partial<
  Omit<VirtualizerOptions<Element, Element>, 'count' | 'estimateSize' | 'overscan'>
> & {
  /**
   * Number of items rendered outside the visible area.
   * @defaultValue 12
   */
  overscan?: number;
  /**
   * Estimated size (in px) of each item, or a function that returns the size for a given index.
   * @defaultValue 65
   */
  estimateSize?: number | ((index: number) => number);
};

export interface DataTableProps<T extends DataTableItem = DataTableItem> {
  autoResetAll?: DataTableTanStackOptions<T>['autoResetAll'];
  debugAll?: DataTableTanStackOptions<T>['debugAll'];
  debugCells?: DataTableTanStackOptions<T>['debugCells'];
  debugColumns?: DataTableTanStackOptions<T>['debugColumns'];
  debugHeaders?: DataTableTanStackOptions<T>['debugHeaders'];
  debugRows?: DataTableTanStackOptions<T>['debugRows'];
  debugTable?: DataTableTanStackOptions<T>['debugTable'];
  defaultColumn?: DataTableTanStackOptions<T>['defaultColumn'];
  getRowId?: DataTableTanStackOptions<T>['getRowId'];
  getSubRows?: DataTableTanStackOptions<T>['getSubRows'];
  initialState?: DataTableTanStackOptions<T>['initialState'];
  mergeOptions?: DataTableTanStackOptions<T>['mergeOptions'];
  renderFallbackValue?: DataTableTanStackOptions<T>['renderFallbackValue'];
  as?: any;
  items?: T[];
  getData?: (params: GetDataParams) => GetDataResult<T> | Promise<GetDataResult<T>>;
  columns?: DataTableColumnDef<T>[];
  caption?: string;
  empty?: string;
  meta?: DataTableMeta<T>;
  sticky?: boolean | 'header' | 'footer';
  loading?: boolean;
  /**
   * @defaultValue 'primary'
   */
  loadingColor?: DataTableTheme['variants']['loadingColor'];
  /**
   * @defaultValue 'carousel'
   */
  loadingAnimation?: DataTableTheme['variants']['loadingAnimation'];
  /**
   * Use the `watchOptions` prop to customize reactivity.
   * @defaultValue { deep: true }
   */
  watchOptions?: WatchOptions;
  /**
   * Enable virtualization for large datasets.
   * Note: row pinning is not supported when virtualization is enabled.
   * @defaultValue false
   */
  virtualize?: boolean | DataTableVirtualizeOptions;
  globalFilterOptions?: Omit<GlobalFilteringOptions<DataTableFeatures, T>, 'onGlobalFilterChange'>;
  columnFiltersOptions?: Omit<ColumnFilteringOptions<DataTableFeatures, T>, 'onColumnFiltersChange'>;
  columnPinningOptions?: Omit<ColumnPinningOptions, 'onColumnPinningChange'>;
  columnSizingOptions?: Omit<ColumnSizingOptions & ColumnResizingOptions, 'onColumnSizingChange' | 'onColumnResizingChange'>;
  /**
   * Enable drag-and-drop column reordering for unpinned leaf columns.
   */
  columnReordering?: boolean | DataTableColumnReorderingOptions;
  visibilityOptions?: Omit<ColumnVisibilityOptions, 'onColumnVisibilityChange'>;
  sortingOptions?: Omit<RowSortingOptions, 'onSortingChange'>;
  groupingOptions?: Omit<ColumnGroupingOptions, 'onGroupingChange'>;
  expandedOptions?: Omit<RowExpandingOptions<DataTableFeatures, T>, 'onExpandedChange'>;
  /**
   * Transition props for expanded rows. The root element rendered by the `#expanded` slot must have a stable `key`.
   */
  expandedTransition?: TransitionProps;
  rowSelectionOptions?: Omit<RowSelectionOptions<DataTableFeatures, T>, 'onRowSelectionChange'>;
  rowPinningOptions?: Omit<RowPinningOptions<DataTableFeatures, T>, 'onRowPinningChange'>;
  pagination?: false | 'client' | 'server';
  paginationOptions?: Omit<RowPaginationOptions, 'onPaginationChange'>;
  paginationSimple?: boolean;
  showPerPage?: boolean;
  numbering?: false | DataTableColumnNumbering<T>;
  selection?: boolean | DataTableColumnSelection<T>;
  enableGlobalFilter?: boolean;
  searchField?: string | string[];
  searchInput?: boolean | Omit<InputProps, 'modelValue' | 'defaultValue'>;
  searchDebounce?: number;
  class?: any;
  /**
   * Display the table as card on mobile screen.
   */
  mobileCards?: boolean;
  onSelect?: (e: Event, row: DataTableRow<T>) => void;
  onHover?: (e: Event, row: DataTableRow<T> | null) => void;
  onContextmenu?: ((e: Event, row: DataTableRow<T>) => void) | Array<((e: Event, row: DataTableRow<T>) => void)>;
  onColumnReorder?: (event: DataTableColumnReorderEvent) => void;
  variant?: 'striped' | 'bordered' | 'separated';
  ui?: Partial<Record<keyof DataTableThemeUIProps, ClassValue>>;
  uiPagination?: PaginationProps['ui'];
  uiLayout?: DataTableUILayout;
}

export interface ExpandedSlotProps<T extends DataTableItem> {
  table: DataTableApi<T>;
  row: DataTableRow<T>;
  numbering: number | string;
  ui: Record<'tr' | 'td', string>;
}

export interface BodySlotProps<T extends DataTableItem> {
  table: DataTableApi<T>;
  ui: Record<'tr' | 'td', string>;
}

export interface ToolbarSlotProps<T extends DataTableItem> {
  table: DataTableApi<T>;
  loading: boolean;
  data: T[];
}

export interface FilterSlotProps<T extends DataTableItem> {
  table: DataTableApi<T>;
  data: T[];
  filterData: GetDataParams;
  loading: boolean;
  toggle: () => void;
  refetch: () => void;
}

export interface DataTableSlots<T extends DataTableItem> {
  'default': () => VNode[];
  'caption': () => VNode[];
  'toolbar': (props: ToolbarSlotProps<T>) => VNode[];
  'expanded': (props: ExpandedSlotProps<T>) => VNode[];
  'body-top': (props: BodySlotProps<T>) => VNode[];
  'body-bottom': (props: BodySlotProps<T>) => VNode[];
  'loading': () => VNode[];
  'empty': () => VNode[];
}

export interface GetDataParamsSorting {
  col: string;
  dir: SortDirection;
}

export interface GetDataParams {
  page: number;
  perpage: number;
  q: string;
  sorting?: GetDataParamsSorting[];
  order_by?: string;
  order_dir?: SortDirection;
}

export interface GetDataResult<T> {
  data: T[];
  total?: number;
}
