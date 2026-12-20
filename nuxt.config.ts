import { colors, createAssetColors } from './config/colors';
import { fakerGenerator } from './faker-generator';

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@nuxt/ui', '@nuxt/eslint'],

  ssr: false,
  pages: {
    pattern: ['**/*.vue', '!**/_components/**', '!**/*/_utils/**']
  },

  components: [
    {
      path: '~/components',
      extensions: ['.vue']
    }
  ],

  devtools: {
    enabled: true
  },

  app: {
    buildAssetsDir: '/_assets/'
  },

  css: ['~/assets/css/main.css'],

  ui: {
    colorMode: true,
    theme: {
      colors: [...Object.keys(colors), 'error']
    }
  },

  srcDir: 'app/',

  future: {
    compatibilityVersion: 4
  },

  experimental: {
    payloadExtraction: false,
    renderJsonPayloads: true,
    viteEnvironmentApi: true
  },
  compatibilityDate: '2024-11-01',

  vite: {
    server: {
      open: true
    },
    plugins: [
      {
        name: 'api-dev',
        configureServer(server) {
          server.middlewares.use('/api-dev', (req, res, next) => {
            if (!req.url) {
              return next();
            }

            const q = new URLSearchParams(req.url?.split('?').at(1));
            const page = Number(q.get('page')) || 1;
            const perPage = Number.parseInt(String(q.get('perpage'))) || 10;
            const requestedModules = q.get('modules')?.split(',') ?? ['book', 'lorem'];

            const data: Record<string, any>[] = [...Array(!Number.isNaN(perPage) ? perPage : 10)].map((_, i) => ({
              id: page <= 1 ? (i + 1) : ((page - 1) * perPage) + (i + 1),
              ...fakerGenerator(requestedModules as any)
            }));

            res.writeHead(200, { 'content-type': 'application/json' });
            return res.end(JSON.stringify({ data }));
          });
        }
      }
    ],
    optimizeDeps: {
      include: [
        '@internationalized/date',
        '@tiptap/core',
        '@tiptap/extension-subscript',
        '@tiptap/extension-superscript',
        '@tiptap/extension-table',
        '@tiptap/extension-text-align',
        '@tiptap/extension-text-style',
        '@nuxt/ui > prosemirror-state',
        '@nuxt/ui > prosemirror-transform',
        '@nuxt/ui > prosemirror-model',
        '@nuxt/ui > prosemirror-view',
        '@nuxt/ui > prosemirror-gapcursor',
        '@tanstack/vue-table',
        '@tanstack/vue-virtual',
        '@vueuse/core',
        '@vueuse/components',
        '@unovis/ts',
        '@unovis/vue',
        'object-to-formdata',
        'tailwind-variants',
        'theme-colors',
        'vue-imask',
        'zod'
      ]
    }
  },

  typescript: {
    strict: true,
    tsConfig: {
      compilerOptions: {
        allowArbitraryExtensions: true,
        types: ['./app/types/app.d.ts']
      }
    }
  },

  telemetry: false,

  hooks: {
    'build:before': () => createAssetColors()
  },

  eslint: {
    config: {
      formatters: true,
      stylistic: {
        semi: true,
        quotes: 'single',
        commaDangle: 'never',
        arrowParens: true
      }
    }
  }
});
