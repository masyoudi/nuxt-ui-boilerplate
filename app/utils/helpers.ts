import { Comment, Fragment, Text, type Component, type VNode } from 'vue';
import { serialize as serializeFormData, type Options as FormDataBuilderOptions } from 'object-to-formdata';

/**
 * Find childrend nodes
 * @param vnodes - Vue Nodes
 * @param names - Node names
 * @returns vnode
 */
export function findNodeChildrens(vnodes: VNode[] | undefined, ...names: string[]): VNode[] {
  if (!Array.isArray(vnodes)) {
    return [];
  }

  const matchAll = names.includes('*');
  const result: VNode[] = [];

  for (const vnode of vnodes) {
    if (!vnode || vnode.type === Comment || vnode.type === Text) {
      continue;
    }

    if (vnode.type === Fragment && Array.isArray(vnode.children)) {
      result.push(...findNodeChildrens(vnode.children as VNode[], ...names));
      continue;
    }

    const component = vnode.type as Component & { __name?: string };
    const componentName = component?.name ?? component?.__name ?? '';
    if (matchAll || (componentName && names.includes(componentName))) {
      result.push(vnode);
    }
  }

  return result;
}

/**
 * Build form data
 * @param body - Raw body
 * @param options - Options
 */
export function formDataBuilder(body: Record<string, any>, options?: FormDataBuilderOptions) {
  return serializeFormData(body, options ?? { indices: true });
}
