import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { transform } from 'lightningcss'
import { defineConfig } from 'vite'

const styles = fileURLToPath(new URL('./src/styles', import.meta.url))

export default defineConfig({
  plugins: [
    vue(),
    {
      name: 'momo-styles',
      apply: (_, env) => env.command === 'build' && !process.env.STORYBOOK,
      closeBundle() {
        const index = readFileSync(`${styles}/index.css`, 'utf8')
        const css = index.replace(/@import '\.\/([\w/-]+\.css)';\n/g, (_, file: string) => readFileSync(`${styles}/${file}`, 'utf8'))
        const { code } = transform({ filename: 'styles.css', code: Buffer.from(css), minify: true })
        writeFileSync(fileURLToPath(new URL('./dist/styles.css', import.meta.url)), code)
      },
    },
  ],
  build: {
    lib: {
      entry: { index: fileURLToPath(new URL('./src/index.ts', import.meta.url)), icons: fileURLToPath(new URL('./src/icons/kit.ts', import.meta.url)) },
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
