import type { ColumnOrderState } from '@tanstack/vue-table';
import defu from 'defu';
import type { ComputedRef, Ref } from 'vue';
import type { ClassValue } from 'tailwind-variants';
import type { DataTableApi, DataTableHeader } from './features';
import type {
  DataTableColumnDef,
  DataTableColumnReorderEvent,
  DataTableColumnReorderingOptions,
  DataTableItem
} from './types';
import { getColumnMeta, resolveValue } from './utils';

export interface UseColumnReorderOptions<T extends DataTableItem> {
  columnReordering: ComputedRef<boolean | DataTableColumnReorderingOptions | undefined>;
  columnOrder: Ref<ColumnOrderState | undefined>;
  tableRef: Readonly<Ref<HTMLTableElement | null>>;
  thClass: ComputedRef<ClassValue | undefined>;
  getTableApi: () => DataTableApi<T>;
  onColumnReorder?: (event: DataTableColumnReorderEvent) => void;
}

export function useColumnReorder<T extends DataTableItem>(options: UseColumnReorderOptions<T>) {
  const draggedColumnId = ref<string | null>(null);
  const dropTargetColumnId = ref<string | null>(null);

  const columnReorderingOptions = computed(() => {
    if (!options.columnReordering.value) {
      return undefined;
    }

    const handleProps = {
      icon: 'lucide:grip-vertical',
      color: 'neutral' as const,
      variant: 'ghost' as const,
      size: 'xs' as const
    };

    return defu(typeof options.columnReordering.value === 'object' ? options.columnReordering.value : {}, {
      animationDuration: 240,
      handleProps
    });
  });

  function isColumnReorderable(header: DataTableHeader<T>) {
    const column = header.column;
    const columnDef = column.columnDef as DataTableColumnDef<T>;

    return (
      !!columnReorderingOptions.value
      && !header.isPlaceholder
      && header.subHeaders.length === 0
      && !column.id.startsWith('__')
      && !column.getIsPinned()
      && columnDef.enableOrdering !== false
    );
  }

  function getColumnReorderLabel(header: DataTableHeader<T>) {
    return (header.column.columnDef as DataTableColumnDef<T>)?.label ?? header.column.id;
  }

  function resetColumnReorderState() {
    draggedColumnId.value = null;
    dropTargetColumnId.value = null;
  }

  function getColumnHeaderPositions() {
    const elements = [...(options.tableRef.value?.querySelectorAll<HTMLTableCellElement>('[data-column-order-id]') ?? [])];
    const positions = elements.reduce((result, element) => {
      const columnId = element.dataset.columnOrderId;
      if (columnId) {
        result.set(columnId, element.getBoundingClientRect().left);
      }

      return result;
    }, new Map<string, number>());

    return positions;
  }

  function animateColumnCell(element: HTMLTableCellElement, prevPositions: Map<string, number>, duration: number) {
    const columnId = element.dataset.columnOrderId;
    const previousLeft = columnId ? prevPositions.get(columnId) : undefined;
    if (previousLeft === undefined) {
      return;
    }

    const offsetX = previousLeft - element.getBoundingClientRect().left;
    if (offsetX === 0) {
      return;
    }

    element.animate(
      [
        { transform: `translateX(${offsetX}px)` },
        { transform: 'translateX(0)' }
      ],
      {
        duration,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)'
      }
    );
  }

  async function animateColumnOrder(previousPositions: Map<string, number>) {
    await nextTick();

    const duration = columnReorderingOptions.value?.animationDuration ?? 0;
    if (duration <= 0 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    options.tableRef.value?.querySelectorAll<HTMLTableCellElement>('[data-column-order-id]').forEach((element) => {
      animateColumnCell(element, previousPositions, duration);
    });
  }

  function onColumnDragStart(event: DragEvent, columnId: string) {
    draggedColumnId.value = columnId;
    dropTargetColumnId.value = null;

    if (event.dataTransfer) {
      const header = event.currentTarget instanceof HTMLElement ? event.currentTarget : undefined;

      if (header) {
        const rect = header.getBoundingClientRect();
        event.dataTransfer.setDragImage(
          header,
          event.clientX - rect.left,
          event.clientY - rect.top
        );
      }

      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', columnId);
    }
  }

  function onColumnDragEnter(event: DragEvent, header: DataTableHeader<T>) {
    if (!isColumnReorderable(header)) {
      dropTargetColumnId.value = null;
      return;
    }

    event.preventDefault();
    dropTargetColumnId.value = header.column.id;
  }

  function onColumnDragLeave(event: DragEvent, header: DataTableHeader<T>) {
    const currentTarget = event.currentTarget;
    const relatedTarget = event.relatedTarget;

    if (
      currentTarget instanceof Node
      && relatedTarget instanceof Node
      && currentTarget.contains(relatedTarget)
    ) {
      return;
    }

    if (dropTargetColumnId.value === header.column.id) {
      dropTargetColumnId.value = null;
    }
  }

  function onColumnDragOver(event: DragEvent, header: DataTableHeader<T>) {
    if (!isColumnReorderable(header)) {
      return;
    }

    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
  }

  async function onColumnDrop(event: DragEvent, targetColumnId: string) {
    event.preventDefault();

    const sourceColumnId = draggedColumnId.value ?? event.dataTransfer?.getData('text/plain');
    if (!sourceColumnId || sourceColumnId === targetColumnId) {
      resetColumnReorderState();
      return;
    }

    const leafIds = options.getTableApi().getAllLeafColumns().map((column) => column.id);
    const currentOrder = options.columnOrder.value?.length ? options.columnOrder.value : [];
    const nextOrder = [
      ...currentOrder.filter((id) => leafIds.includes(id)),
      ...leafIds.filter((id) => !currentOrder.includes(id))
    ];
    const oldIndex = nextOrder.indexOf(sourceColumnId);
    const targetIndex = nextOrder.indexOf(targetColumnId);
    if (oldIndex === -1 || targetIndex === -1) {
      resetColumnReorderState();
      return;
    }

    const previousPositions = getColumnHeaderPositions();
    nextOrder.splice(oldIndex, 1);
    nextOrder.splice(targetIndex, 0, sourceColumnId);
    options.columnOrder.value = nextOrder;

    await animateColumnOrder(previousPositions);
    options.onColumnReorder?.({
      columnId: sourceColumnId,
      targetColumnId,
      oldIndex,
      newIndex: nextOrder.indexOf(sourceColumnId),
      columnOrder: nextOrder
    });
    resetColumnReorderState();
  }

  function resolveHeaderClass(header: DataTableHeader<T>) {
    const isDragged = draggedColumnId.value === header.column.id;
    const isDropped = dropTargetColumnId.value === header.column.id && draggedColumnId.value !== header.column.id;
    return [
      isColumnReorderable(header) && 'p-0 transition-[opacity,background-color,box-shadow] duration-200',
      isDragged && 'opacity-40',
      isDropped && 'bg-primary/10 ring-1 ring-primary/30',
      options.thClass.value,
      resolveValue(getColumnMeta(header.column)?.class?.th, header)
    ];
  }

  return {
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
  };
}
