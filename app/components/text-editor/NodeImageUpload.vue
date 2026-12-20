<script setup lang="ts">
import type { NodeViewProps } from '@tiptap/vue-3';
import { NodeViewWrapper } from '@tiptap/vue-3';
import { maxImageSizeKey } from './imageUpload';

const props = defineProps<NodeViewProps>();

const KB = 1024;
const file = ref<File | null>(null);
const loading = ref(false);
const maxImageSize = inject(maxImageSizeKey, computed(() => 2 * KB * KB));

const maxImageSizeLabel = computed(() => {
  const bytes = maxImageSize.value;

  if (bytes >= KB * KB) {
    const mb = bytes / (KB * KB);
    return `${Number.isInteger(mb) ? mb : mb.toFixed(1)}MB`;
  }

  if (bytes >= KB) {
    const kb = bytes / KB;
    return `${Number.isInteger(kb) ? kb : kb.toFixed(1)}KB`;
  }

  return `${bytes}B`;
});

let uploadId = 0;

async function onChange() {
  const currentUploadId = ++uploadId;

  if (!file.value) {
    loading.value = false;
    return;
  }

  if (file.value.size > maxImageSize.value) {
    file.value = null;
    loading.value = false;
    return;
  }

  loading.value = true;

  const reader = new FileReader();

  reader.onerror = () => {
    if (currentUploadId === uploadId) {
      loading.value = false;
    }
  };

  reader.onload = async (e) => {
    if (currentUploadId !== uploadId) {
      return;
    }

    const dataUrl = e.target?.result as string;
    if (!dataUrl) {
      if (currentUploadId === uploadId) {
        loading.value = false;
      }
      return;
    }

    // Simulate upload delay
    await new Promise((resolve) => setTimeout(resolve, 1000));

    if (currentUploadId !== uploadId) {
      return;
    }

    const pos = props.getPos();
    if (typeof pos !== 'number') {
      loading.value = false;
      return;
    }

    props.editor
      .chain()
      .focus()
      .deleteRange({ from: pos, to: pos + 1 })
      .setImage({ src: dataUrl })
      .setNodeSelection(pos)
      .run();

    loading.value = false;
  };
  reader.readAsDataURL(file.value);
}

onBeforeUnmount(() => {
  uploadId++;
});
</script>

<template>
  <NodeViewWrapper>
    <UFileUpload
      v-model="file"
      accept="image/*"
      label="Upload an image"
      :description="`SVG, PNG, JPG or GIF (max. ${maxImageSizeLabel})`"
      :preview="false"
      class="min-h-48"
      @change="onChange"
    >
      <template #leading>
        <UAvatar
          :icon="loading ? 'lucide:loader-circle' : 'lucide:image'"
          size="xl"
          :ui="{ icon: [loading && 'animate-spin'] }"
        />
      </template>
    </UFileUpload>
  </NodeViewWrapper>
</template>
