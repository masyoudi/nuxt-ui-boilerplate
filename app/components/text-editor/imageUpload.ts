import type { ComputedRef, InjectionKey } from 'vue';

export const maxImageSizeKey: InjectionKey<ComputedRef<number>> = Symbol('maxImageSize');
