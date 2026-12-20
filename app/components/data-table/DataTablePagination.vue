<template>
  <div
    :class="cn('grid grid-cols-1 lg:grid-cols-[max-content_1fr] gap-4 py-4', paginationClass)"
  >
    <div>
      <slot name="bottom-left" />
    </div>

    <div class="flex justify-center lg:justify-end">
      <UPagination
        v-if="!paginationSimple"
        :page="pageIndex + 1"
        :items-per-page="pageSize"
        :total="totalRowCount"
        size="sm"
        :ui="uiPagination"
        @update:page="emit('change-page', $event)"
      />
      <div
        v-else
        class="flex flex-wrap gap-2"
      >
        <UButton
          class="min-w-8 justify-center ring-1"
          icon="lucide:chevron-left"
          aria-label="Previous page"
          :color="hasPrevPaginationSimple ? 'primary' : 'neutral'"
          variant="outline"
          size="sm"
          :disabled="!hasPrevPaginationSimple || isLoading"
          @click="emit('prev-simple')"
        />

        <UButton
          class="min-w-8 justify-center"
          size="sm"
        >
          {{ pageIndex + 1 }}
        </UButton>

        <UButton
          class="min-w-8 justify-center ring-1"
          icon="lucide:chevron-right"
          aria-label="Next page"
          :color="hasNextPaginationSimple ? 'primary' : 'neutral'"
          variant="outline"
          size="sm"
          :disabled="!hasNextPaginationSimple || isLoading"
          @click="emit('next-simple')"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { PaginationProps } from '@nuxt/ui';
import { cn } from 'tailwind-variants';

defineProps<{
  pageIndex: number;
  pageSize: number;
  totalRowCount: number;
  paginationSimple?: boolean;
  hasPrevPaginationSimple: boolean;
  hasNextPaginationSimple: boolean;
  isLoading: boolean;
  uiPagination?: PaginationProps['ui'];
  paginationClass?: string;
}>();

const emit = defineEmits<{
  'change-page': [page: number];
  'prev-simple': [];
  'next-simple': [];
}>();
</script>
