import type { PaginationState, SortDirection } from '@tanstack/vue-table';
import type { CheckboxProps } from '@nuxt/ui/components/Checkbox.vue';
import UCheckbox from '@nuxt/ui/components/Checkbox.vue';
import { Fragment, camelize, h } from 'vue';
import type { Component, ComputedRef, Ref, VNode } from 'vue';
import type { DataTableColumnProps, DataTableColumnSlots } from './DataTableColumn.vue';
import type { DataTableColumnGroupProps, DataTableColumnGroupSlots } from './DataTableColumnGroup.vue';
import DataTableHeaderSorting from './DataTableHeaderSorting.vue';
import type {
  DataTableCellContext,
  DataTableFilterFnOption,
  DataTableHeaderContext,
  DataTableRow
} from './features';
import type {
  DataTableColumnDef,
  DataTableColumnNumbering,
  DataTableColumnSelection,
  DataTableItem
} from './types';
import { resolveValue } from './utils';

type SlotHeaderProps = {
  isSorted: false | SortDirection;
  onSorting: () => void;
};

export const DATA_TABLE_COLUMN_NODE_NAMES = ['DataTableColumn', 'DataTableColumnGroup'] as const;

export function normalizeBoolProps(value: unknown) {
  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'string') {
    if (value === '' || value === 'true') {
      return true;
    }

    if (value === 'false') {
      return false;
    }
  }

  return undefined;
}

function isColumnGroupNode(node: VNode) {
  const component = node.type as Component & { __name?: string };
  const name = component?.name ?? component?.__name;
  return name === 'DataTableColumnGroup';
}

export function defineDataTableColumn<T extends DataTableItem>(
  node: VNode,
  index: number,
  parentPath = ''
): DataTableColumnDef<T, unknown> {
  const path = parentPath ? `${parentPath}.${index}` : `${index}`;
  const camelizeProps = Object.entries(node.props || {}).map(([k, v]) => [camelize(k), v]);

  if (isColumnGroupNode(node)) {
    const groupProps = Object.fromEntries(camelizeProps) as DataTableColumnGroupProps<T>;
    const visible = normalizeBoolProps(groupProps.visible) ?? true;
    const label = groupProps.label ?? '';
    const slot = (node.children || {} as unknown) as Partial<DataTableColumnGroupSlots<T>>;
    const childNodes = findNodeChildrens(slot.default?.(), ...DATA_TABLE_COLUMN_NODE_NAMES);

    const header = (ctx: DataTableHeaderContext<T, unknown>) => (
      typeof slot.header === 'function' ? h(Fragment, null, slot.header({ ...ctx })) : label
    );

    const footer = typeof slot.footer === 'function' ? (ctx: DataTableHeaderContext<T, any>) => h(Fragment, null, slot.footer!({ ...ctx })) : undefined;

    return {
      id: groupProps.id || `group-${path}`,
      label,
      visible,
      header,
      footer,
      meta: groupProps.meta,
      enableHiding: visible ? normalizeBoolProps(groupProps.enableHiding) : false,
      enablePinning: normalizeBoolProps(groupProps.enablePinning),
      enableOrdering: false,
      columns: childNodes.map((childNode, i) => defineDataTableColumn<T>(childNode, i, path))
    };
  }

  const rawProps = Object.fromEntries(camelizeProps) as DataTableColumnProps<T>;
  const { accessorKey: rawAccessorKey, accessorFn: rawAccessorFn, ...restProps } = rawProps;

  const visible = normalizeBoolProps(rawProps.visible) ?? true;
  const accessorKey = rawAccessorKey?.trim() || '';
  const hasAccessorFn = typeof rawAccessorFn === 'function';
  const hasAccessor = hasAccessorFn || Boolean(accessorKey);
  const filterFn = typeof rawProps.filterFn === 'function' || typeof rawProps.filterFn === 'string' ? rawProps.filterFn as DataTableFilterFnOption<T> : 'auto';
  const label = rawProps.label ?? '';
  const enableHiding = visible ? normalizeBoolProps(rawProps.enableHiding) : false;
  const enablePinning = normalizeBoolProps(rawProps.enablePinning);
  const enableSorting = normalizeBoolProps(rawProps.enableSorting);
  const enableMultiSort = normalizeBoolProps(rawProps.enableMultiSort);
  const slot = (node.children || {} as unknown) as DataTableColumnSlots<T>;
  const columns = findNodeChildrens(slot?.columns?.(), ...DATA_TABLE_COLUMN_NODE_NAMES);
  const isGroupColumn = columns.length > 0;

  const hasHeaderSlot = typeof slot.header === 'function';
  const header = (ctx: DataTableHeaderContext<T, unknown>) => {
    const canSort = Boolean(enableSorting) && !isGroupColumn && ctx.column.getCanSort();
    const renderSlotHeader = (slotHeaderProps?: SlotHeaderProps) => (
      h(Fragment, null, slot.header!({ ...ctx, ...slotHeaderProps }))
    );

    if (!canSort) {
      return hasHeaderSlot ? renderSlotHeader() : label;
    }

    return h(
      DataTableHeaderSorting,
      {
        label,
        column: ctx.column
      },
      hasHeaderSlot ? { default: renderSlotHeader } : undefined
    );
  };

  const cell = (ctx: DataTableCellContext<T, unknown>) => {
    if (typeof slot.default === 'function') {
      return h(Fragment, null, slot.default({ ...ctx, item: ctx.row.original }));
    }

    return hasAccessor ? ctx.getValue() : undefined;
  };

  const footer = (ctx: DataTableHeaderContext<T, any>) => h(Fragment, null, slot.footer({ ...ctx }));

  return {
    ...restProps,
    visible,
    id: rawProps.id || accessorKey || `${isGroupColumn ? 'group' : 'col'}-${path}`,
    ...(!isGroupColumn && accessorKey && { accessorKey }),
    ...(!isGroupColumn && hasAccessor && {
      accessorFn: hasAccessorFn ? rawAccessorFn : (row: T) => getObjectValue(row as any, accessorKey)
    }),
    filterFn,
    label,
    header,
    ...(!isGroupColumn && { cell }),
    footer: typeof slot.footer === 'function' ? footer : undefined,
    enableHiding,
    enablePinning,
    enableSorting: isGroupColumn ? false : enableSorting,
    enableMultiSort: isGroupColumn ? false : enableMultiSort,
    enableGrouping: normalizeBoolProps(rawProps.enableGrouping),
    enableOrdering: isGroupColumn ? false : normalizeBoolProps(rawProps.enableOrdering),
    enableColumnFilter: normalizeBoolProps(rawProps.enableColumnFilter),
    enableGlobalFilter: normalizeBoolProps(rawProps.enableGlobalFilter),
    enableResizing: normalizeBoolProps(rawProps.enableResizing),
    ...(isGroupColumn && {
      columns: columns.map((columnNode, i) => defineDataTableColumn<T>(columnNode, i, path))
    })
  };
}

export function filterVisibleColumns<T extends DataTableItem>(
  columns: DataTableColumnDef<T, unknown>[]
): DataTableColumnDef<T, unknown>[] {
  const result: DataTableColumnDef<T, unknown>[] = [];

  for (const column of columns) {
    if (column.visible === false) {
      continue;
    }

    if (Array.isArray(column.columns)) {
      const visibleChildren = filterVisibleColumns(column.columns);
      if (visibleChildren.length === 0) {
        continue;
      }

      result.push({
        ...column,
        columns: visibleChildren
      });
      continue;
    }

    result.push(column);
  }

  return result;
}

export function hasColumnFooter<T extends DataTableItem>(columns: DataTableColumnDef<T, unknown>[]): boolean {
  for (const column of columns) {
    if (column.footer !== undefined) {
      return true;
    }

    if (Array.isArray(column.columns) && hasColumnFooter(column.columns)) {
      return true;
    }
  }

  return false;
}

function getColumnId<T extends DataTableItem>(col: DataTableColumnDef<T, unknown>): string | undefined {
  if (col.id !== undefined) {
    return String(col.id);
  }

  if ('accessorKey' in col && col.accessorKey !== undefined) {
    return String(col.accessorKey).replace(/\./g, '_');
  }

  return typeof col.header === 'string' ? col.header : undefined;
}

export function findHeaderLabel<T extends DataTableItem>(
  columns: DataTableColumnDef<T, unknown>[],
  columnId: string
): string | undefined {
  for (const col of columns) {
    if (getColumnId(col) === columnId) {
      return col.label;
    }

    if (Array.isArray(col.columns) && col.columns.length > 0) {
      const nested = findHeaderLabel(col.columns, columnId);
      if (nested !== undefined) {
        return nested;
      }
    }
  }

  return undefined;
}

const hierarchicalNumberingCache = new WeakMap<object, Map<string, string>>();

export function getHierarchicalRowNumber<T extends DataTableItem>(row: DataTableRow<T>): string | undefined {
  const rows = row.table.getRowsInDisplayOrder();
  let rowNumbers = hierarchicalNumberingCache.get(rows);

  if (!rowNumbers) {
    rowNumbers = new Map();
    const siblingCounters = new Map<string, number>();

    for (const currentRow of rows) {
      const parentKey = currentRow.parentId ?? '';
      const nextSiblingNumber = (siblingCounters.get(parentKey) ?? 0) + 1;
      siblingCounters.set(parentKey, nextSiblingNumber);

      const parentNumber = currentRow.parentId ? rowNumbers.get(currentRow.parentId) : undefined;

      if (parentNumber) {
        rowNumbers.set(currentRow.id, `${parentNumber}.${nextSiblingNumber}`);
        continue;
      }

      rowNumbers.set(currentRow.id, String(nextSiblingNumber));
    }

    hierarchicalNumberingCache.set(rows, rowNumbers);
  }

  return rowNumbers.get(row.id);
}

export function getRowNumbering(options: {
  rowIndex: number;
  rowDisplayIndex: number;
  rowNumber?: string;
  mode?: 'flat' | 'hierarchical';
  isPaginated: boolean;
  isServerPagination: boolean;
  paginationState: PaginationState;
}): number | string {
  const { pageIndex, pageSize } = options.paginationState;
  const page = pageIndex ?? 0;
  const perPage = pageSize ?? 0;

  if (options.mode === 'hierarchical' && options.rowNumber) {
    if (!options.isPaginated || !options.isServerPagination) {
      return options.rowNumber;
    }

    const offset = page * perPage;
    if (!offset) {
      return options.rowNumber;
    }

    const [rootNumber, ...childNumbers] = options.rowNumber.split('.');
    return [String(Number(rootNumber) + offset), ...childNumbers].join('.');
  }

  const index = options.rowDisplayIndex >= 0 ? options.rowDisplayIndex : options.rowIndex;

  if (!options.isPaginated || !options.isServerPagination) {
    return index + 1;
  }

  return page * perPage + index + 1;
}

export function createNumberingColumn<T extends DataTableItem>(options: {
  numbering: ComputedRef<DataTableColumnNumbering<T> | undefined>;
  enabled: ComputedRef<boolean>;
  isPaginated: ComputedRef<boolean>;
  isServerPagination: ComputedRef<boolean>;
  paginationState: Ref<PaginationState>;
}): DataTableColumnDef<T> {
  return {
    accessorKey: '__numbering',
    id: '__numbering',
    label: options.numbering.value?.label,
    enableSorting: false,
    enableMultiSort: false,
    enableColumnFilter: false,
    enableGlobalFilter: false,
    enableGrouping: false,
    enableOrdering: false,
    visible: options.enabled.value,
    header: () => options.numbering.value?.label ?? '#',
    cell: ({ row }) => {
      const mode = options.numbering.value?.mode;
      const num = getRowNumbering({
        rowIndex: row.index,
        rowDisplayIndex: row.getDisplayIndex(),
        rowNumber: mode === 'hierarchical' ? getHierarchicalRowNumber(row) : undefined,
        mode,
        isPaginated: options.isPaginated.value,
        isServerPagination: options.isServerPagination.value,
        paginationState: options.paginationState.value
      });

      return h('span', num);
    },
    meta: options.numbering.value?.meta
  };
}

export function createSelectionColumn<T extends DataTableItem>(options: {
  selection: Ref<DataTableColumnSelection<T>>;
  enabled: ComputedRef<boolean>;
  getHeaderSelectionState: () => boolean | 'indeterminate';
  onToggleAllRows: (checked: boolean) => void;
}): DataTableColumnDef<T> {
  return {
    accessorKey: '__selection',
    id: '__selection',
    label: options.selection.value?.label,
    enableSorting: false,
    enableMultiSort: false,
    enableColumnFilter: false,
    enableGlobalFilter: false,
    enableGrouping: false,
    enableOrdering: false,
    visible: options.enabled.value,
    header: (ctx) => {
      const checkboxProps: CheckboxProps = {
        modelValue: options.getHeaderSelectionState(),
        size: 'lg',
        ...resolveValue(options.selection.value.checkboxHeaderProps, ctx)
      };

      return h(UCheckbox, {
        ...checkboxProps,
        'onUpdate:modelValue': (val: unknown) => {
          options.onToggleAllRows(val !== false);
        }
      });
    },
    cell: (ctx) => {
      const checkboxProps: CheckboxProps = {
        modelValue: ctx.row.getIsSelected(),
        size: 'lg',
        disabled: !ctx.row.getCanSelect(),
        ...resolveValue(options.selection.value.checkboxCellProps, ctx)
      };

      return h(UCheckbox, {
        ...checkboxProps,
        'onUpdate:modelValue': (val: unknown) => {
          ctx.row.toggleSelected(!!val);
        }
      });
    },
    meta: options.selection.value?.meta
  };
}
