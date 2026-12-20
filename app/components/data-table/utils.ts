import type { Updater } from '@tanstack/vue-table';
import type { Ref } from 'vue';
import type {
  DataTableApi,
  DataTableColumn,
  DataTableColumnMeta,
  DataTableHeader
} from './features';
import type { DataTableItem } from './types';

export function valueUpdater<U extends Updater<any>>(updaterOrValue: U, target: Ref) {
  target.value = typeof updaterOrValue === 'function' ? updaterOrValue(target.value) : updaterOrValue;
}

export function resolveValue<T, Arg = undefined>(prop: T | ((arg: Arg) => T), arg?: Arg): T | undefined {
  if (typeof prop === 'function') {
    // @ts-expect-error: TS can't narrow callable union here
    return prop(arg);
  }
  return prop;
}

export function getColumnStyles<T extends DataTableItem>(column: DataTableColumn<T>): Record<string, string> {
  const styles: Record<string, string> = {};
  const pinned = column.getIsPinned();

  if (pinned === 'start') {
    styles.insetInlineStart = `${column.getStart(pinned)}px`;
  }
  else if (pinned === 'end') {
    styles.insetInlineEnd = `${column.getAfter(pinned)}px`;
  }

  return styles;
}

export function getColumnPinningSection<T extends DataTableItem>(column: DataTableColumn<T>) {
  const position = column.getIsPinned();
  if (!position) {
    return undefined;
  }

  return column.getIsFirstColumn(position) ? 'start' : column.getIsLastColumn(position) ? 'end' : 'middle';
}

export function getColumnMeta<T extends DataTableItem>(column: DataTableColumn<T>): DataTableColumnMeta<T> | undefined {
  return column.columnDef.meta as DataTableColumnMeta<T> | undefined;
}

export function isColumnSortable<T extends DataTableItem>(column: DataTableColumn<T>) {
  return column.columnDef.enableSorting === true && column.getCanSort();
}

export function getAriaSort<T extends DataTableItem>(
  tableApi: DataTableApi<T>,
  header: DataTableHeader<T>
): 'ascending' | 'descending' | 'none' | undefined {
  if (header.isPlaceholder || !isColumnSortable(header.column)) {
    return undefined;
  }

  const sorted = header.column.getIsSorted();
  if (!sorted) {
    return 'none';
  }

  const sortableIds = new Set(
    tableApi.getVisibleLeafColumns().filter((col) => isColumnSortable(col)).map((col) => col.id)
  );
  const primary = tableApi.store.state.sorting?.find(({ id }) => sortableIds.has(id));
  if (primary?.id !== header.column.id) {
    return 'none';
  }

  return sorted === 'asc' ? 'ascending' : 'descending';
}
