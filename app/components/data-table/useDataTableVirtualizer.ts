import { useVirtualizer } from '@tanstack/vue-virtual';
import type { Virtualizer } from '@tanstack/vue-virtual';
import defu from 'defu';
import type { ComponentPublicInstance, ComputedRef, Ref } from 'vue';
import type { DataTableRow } from './features';
import type { DataTableItem, DataTableVirtualizeOptions } from './types';

export interface UseDataTableVirtualizerOptions<T extends DataTableItem> {
  virtualize: ComputedRef<boolean | DataTableVirtualizeOptions | undefined>;
  centerRows: ComputedRef<DataTableRow<T>[]>;
  wrapperRef: Readonly<Ref<HTMLElement | null>>;
}

export function useDataTableVirtualizer<T extends DataTableItem>(options: UseDataTableVirtualizerOptions<T>) {
  const isVirtualized = computed(() => Boolean(options.virtualize.value));

  const isExternalScroll = computed(() => (
    typeof options.virtualize.value === 'object' && !!options.virtualize.value.getScrollElement
  ));

  const virtualizerProps = toRef(() => defu(
    typeof options.virtualize.value === 'boolean' ? {} : options.virtualize.value,
    {
      estimateSize: 65,
      overscan: 12
    }
  ));

  const indexAttribute = computed(() => virtualizerProps.value.indexAttribute ?? 'data-index');
  const scrollMargin = computed(() => virtualizerProps.value.scrollMargin ?? 0);

  const getItemKey = computed(() => {
    const rows = options.centerRows.value;
    const getKey = virtualizerProps.value.getItemKey;
    return getKey ? (index: number) => getKey(index) : (index: number) => rows[index]?.id ?? index;
  });

  const expandedRows = new WeakMap<Element, Element>();
  let expandedRowsObserver: ResizeObserver | undefined;

  function measureRowElement(
    el: Element,
    entry: ResizeObserverEntry | undefined,
    instance: Virtualizer<Element, Element>
  ) {
    const customMeasure = virtualizerProps.value.measureElement;
    const height = customMeasure ? customMeasure(el, entry, instance) : entry?.borderBoxSize?.[0]?.blockSize ?? (el as HTMLElement).offsetHeight;
    const expanded = el.nextElementSibling;
    return Math.round(
      height + (expanded && expandedRows.get(expanded) === el ? (expanded as HTMLElement).offsetHeight : 0)
    );
  }

  function getScrollElement() {
    if (!isVirtualized.value) {
      return null;
    }

    return (
      (isExternalScroll.value ? virtualizerProps.value.getScrollElement?.() : options.wrapperRef.value) ?? null
    );
  }

  const virtualizerOptions = computed(() => ({
    ...virtualizerProps.value,
    enabled: isVirtualized.value,
    get count() {
      return isVirtualized.value ? options.centerRows.value.length : 0;
    },
    get scrollMargin() {
      return scrollMargin.value;
    },
    get getItemKey() {
      return getItemKey.value;
    },
    measureElement: measureRowElement,
    getScrollElement,
    estimateSize: (index: number) => {
      const estimate = virtualizerProps.value.estimateSize;
      return typeof estimate === 'function' ? estimate(index) : estimate;
    }
  }));
  const virtualizerInstance = useVirtualizer(virtualizerOptions);

  const virtualizer = computed(() => (
    isVirtualized.value ? virtualizerInstance.value : undefined
  ));

  const virtualItems = computed(() => (
    isVirtualized.value ? virtualizerInstance.value.getVirtualItems() : []
  ));
  const virtualPaddingTop = computed(() => (
    isVirtualized.value ? Math.max(0, (virtualItems.value[0]?.start ?? 0) - scrollMargin.value) : 0
  ));
  const virtualPaddingBottom = computed(() => {
    if (!isVirtualized.value || virtualItems.value.length === 0) {
      return 0;
    }

    return Math.max(
      0,
      virtualizerInstance.value.getTotalSize() - (virtualItems.value[virtualItems.value.length - 1]?.end ?? 0) + scrollMargin.value
    );
  });

  function measureRow(el: Element | ComponentPublicInstance | null) {
    if (!isVirtualized.value || !(el instanceof Element)) {
      return;
    }

    virtualizerInstance.value.measureElement(el);
  }
  const measureRowRef = measureRow;

  function remeasureRow(el: Element | undefined) {
    const instance = virtualizer.value;
    if (!el?.isConnected || !instance) {
      return;
    }

    instance.resizeItem(
      instance.indexFromElement(el),
      instance.options.measureElement(el, undefined, instance)
    );
  }

  function onExpandedRowMounted({ el }: { el?: unknown }) {
    if (!virtualizer.value || !(el instanceof Element) || !el.previousElementSibling) {
      return;
    }

    expandedRows.set(el, el.previousElementSibling);
    remeasureRow(el.previousElementSibling);

    if (typeof ResizeObserver === 'undefined') {
      return;
    }

    expandedRowsObserver ??= new ResizeObserver((entries) => {
      entries.forEach((entry) => remeasureRow(expandedRows.get(entry.target)));
    });
    expandedRowsObserver.observe(el);
  }

  function onExpandedRowUnmounted({ el }: { el?: unknown }) {
    if (!(el instanceof Element)) {
      return;
    }

    const row = expandedRows.get(el);
    expandedRows.delete(el);
    expandedRowsObserver?.unobserve(el);
    remeasureRow(row);
  }

  onBeforeUnmount(() => {
    expandedRowsObserver?.disconnect();
  });

  return {
    isExternalScroll,
    isVirtualized,
    virtualizer,
    virtualItems,
    virtualPaddingTop,
    virtualPaddingBottom,
    indexAttribute,
    measureRowRef,
    onExpandedRowMounted,
    onExpandedRowUnmounted
  };
}
