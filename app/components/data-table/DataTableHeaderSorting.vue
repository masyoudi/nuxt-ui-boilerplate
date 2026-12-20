<template>
  <slot
    v-bind="{
      isSorted,
      onSorting
    }"
  >
    <UButton
      :label="props.label"
      :icon="isSorted ? isSorted === 'asc' ? props.iconSortAsc : props.iconSortDesc : props.iconUnsort"
      :color="isSorted ? 'primary' : 'neutral'"
      :variant="isSorted ? 'soft' : 'ghost'"
      class="-mx-2.5"
      @click="onSorting"
    />
  </slot>
</template>

<script setup lang="ts">
import type { SortDirection } from '@tanstack/vue-table';

interface SortableColumn {
  getIsSorted: () => false | SortDirection;
  toggleSorting: (desc?: boolean, multi?: boolean) => void;
  getToggleSortingHandler?: () => ((event: unknown) => void) | undefined;
}

interface Props {
  label?: string;
  column: SortableColumn;
  iconSortAsc?: string;
  iconSortDesc?: string;
  iconUnsort?: string;
}

defineOptions({
  name: 'DataTableHeaderSorting',
  inheritAttrs: false
});

const props = withDefaults(defineProps<Props>(), {
  iconSortAsc: 'lucide:arrow-up-narrow-wide',
  iconSortDesc: 'lucide:arrow-down-wide-narrow',
  iconUnsort: 'lucide:arrow-up-down'
});
const isSorted = computed(() => props.column?.getIsSorted?.() ?? false);

function onSorting(event?: Event) {
  if (typeof props.column?.getToggleSortingHandler === 'function') {
    const handler = props.column.getToggleSortingHandler();
    if (!handler) {
      return;
    }

    if (event) {
      handler(event);
      return;
    }
  }

  props.column?.toggleSorting?.(undefined, false);
}
</script>
