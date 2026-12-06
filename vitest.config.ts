import { fileURLToPath } from 'node:url'
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import vue from '@vitejs/plugin-vue'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

const storybook = fileURLToPath(new URL('./.storybook', import.meta.url))

export default defineConfig({
  plugins: [vue()],
  optimizeDeps: {
    include: ['uqr', '@momo-framework/motion > gsap/ScrollTrigger', '@momo-framework/motion > gsap/SplitText', '@momo-framework/motion > lenis'],
  },
  test: {
    globals: true,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,vue}'],
      reporter: ['text-summary', 'json-summary', 'html'],
      thresholds: { 100: true },
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          environment: 'happy-dom',
          testTimeout: 20_000,
          include: ['test/**/*.spec.ts'],
          setupFiles: ['test/setup.ts'],
        },
      },
      {
        extends: true,
        plugins: [storybookTest({ configDir: storybook, storybookScript: 'pnpm storybook --no-open' })],
        test: {
          name: 'storybook',
          setupFiles: ['test/stories.setup.ts'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
      {
        extends: true,
        resolve: { alias: { vue: 'vue/dist/vue.esm-bundler.js' } },
        test: {
          name: 'visual',
          include: ['test/visual/**/*.visual.ts'],
          setupFiles: ['test/visual/setup.ts'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium', viewport: { width: 800, height: 1200 } }],
            expect: { toMatchScreenshot: { comparatorName: 'pixelmatch', comparatorOptions: { threshold: 0.1, allowedMismatchedPixelRatio: 0.002 } } },
          },
        },
      },
    ],
  },
})
