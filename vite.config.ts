import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

const source = (path: string) => fileURLToPath(new URL(`./src/${path}.ts`, import.meta.url))
const ENTRIES = ['index', 'all', 'catalog', 'conversation', 'dates', 'rules', 'times', 'vitals']

export default defineConfig({
  plugins: [vue()],
  build: {
    lib: {
      entry: { ...Object.fromEntries(ENTRIES.map(name => [name, source(name)])), icons: source('icons/kit') },
      formats: ['es'],
    },
    rollupOptions: {
      external: ['vue', /^@momo-framework\/(themes|motion)/],
      output: {
        preserveModules: true,
        preserveModulesRoot: 'src',
        entryFileNames: ({ name, facadeModuleId }) => facadeModuleId?.includes('?vue&type=') ? `${name}_vue_type_part.js` : `${name.replace(/\.vue$/, '')}.js`,
      },
    },
    sourcemap: false,
    minify: false,
    emptyOutDir: false,
  },
})
