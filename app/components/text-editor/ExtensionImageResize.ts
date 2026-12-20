import Image from '@tiptap/extension-image';
import { VueNodeViewRenderer } from '@tiptap/vue-3';
import ImageResizeComponent from './NodeImageResize.vue';

function parseSize(value: string | null | undefined) {
  if (!value) {
    return null;
  }

  const size = Number.parseFloat(value);
  return Number.isFinite(size) ? Math.round(size) : null;
}

export const ImageResize = Image.extend({
  name: 'imageResize',

  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: (element) => parseSize(element.style.maxWidth || element.getAttribute('width')),
        renderHTML: (attrs) => ({
          style: attrs.width ? `max-width: ${attrs.width}px; width: 100%;` : null
        })
      },
      height: {
        default: null,
        parseHTML: (element) => parseSize(element.style.maxHeight || element.getAttribute('height')),
        renderHTML: (attrs) => ({
          style: attrs.height ? `max-height: ${attrs.height}px;` : null
        })
      }
    };
  },

  addNodeView() {
    return VueNodeViewRenderer(ImageResizeComponent);
  }
}).configure({ allowBase64: true });

export default ImageResize;
