<template>
  <span />
</template>

<script lang="ts">
import type { VNode } from 'vue';
import type { RowData } from '@tanstack/vue-table';
import type {
  DataTableColumnMeta,
  DataTableHeaderContext
} from './features';

export interface DataTableColumnGroupProps<T extends RowData = any> {
  id?: string;
  label?: string;
  visible?: boolean;
  meta?: DataTableColumnMeta<T, any>;
  enableHiding?: boolean;
  enablePinning?: boolean;
}

export interface DataTableColumnGroupSlots<T extends RowData = any> {
  default: () => VNode[];
  header: (slotProps: DataTableHeaderContext<T, any>) => VNode[];
  footer: (slotProps: DataTableHeaderContext<T, any>) => VNode[];
}
</script>

<script setup lang="ts">
defineOptions({
  name: 'DataTableColumnGroup',
  inheritAttrs: false
});

defineProps<DataTableColumnGroupProps>();
defineSlots<DataTableColumnGroupSlots>();
</script>
