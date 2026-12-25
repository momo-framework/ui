import { fileURLToPath } from 'node:url'
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import vue from '@vitejs/plugin-vue'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'
import type { BrowserCommand } from 'vitest/node'

const storybook = fileURLToPath(new URL('./.storybook', import.meta.url))

const screenshots = { comparatorName: 'pixelmatch', comparatorOptions: { threshold: 0.1, allowedMismatchedPixelRatio: 0.002 } } as const

const forcedColors: BrowserCommand<[active: boolean]> = async ({ page }, active) => {
  await page.emulateMedia({ forcedColors: active ? 'active' : 'none' })
}

export default defineConfig({
  plugins: [vue()],
  optimizeDeps: {
    include: ['gsap', 'gsap/CustomEase', 'gsap/ScrollTrigger', 'gsap/SplitText', '@momo-framework/motion', '@momo-framework/motion/gsap', '@momo-framework/motion > lenis', '@momo-framework/themes'],
  },
  test: {
    globals: true,
    server: { deps: { inline: ['@momo-framework/motion'] } },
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
          hookTimeout: 90_000,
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
        resolve: { alias: [{ find: /^vue$/, replacement: 'vue/dist/vue.esm-bundler.js' }] },
        test: {
          name: 'visual',
          include: ['test/visual/**/*.visual.ts'],
          setupFiles: ['test/visual/setup.ts'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium', viewport: { width: 800, height: 1200 } }],
            expect: { toMatchScreenshot: screenshots },
            commands: { forcedColors },
          },
        },
      },
      {
        extends: true,
        resolve: { alias: [{ find: /^vue$/, replacement: 'vue/dist/vue.esm-bundler.js' }] },
        test: {
          name: 'system-bars',
          include: ['test/visual/{panel-scroll,scroll-bars}.visual.ts'],
          setupFiles: ['test/visual/setup.ts'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } }),
            screenshotFailures: false,
            instances: [{ browser: 'chromium', viewport: { width: 800, height: 1200 } }],
            commands: { forcedColors },
          },
        },
      },
      {
        extends: true,
        resolve: { alias: [{ find: /^vue$/, replacement: 'vue/dist/vue.esm-bundler.js' }] },
        test: {
          name: 'engines',
          include: ['test/visual/{cold,floating,layers,panel-scroll,popup-leave,scroll-bars,table,theme-scope,vitals}.visual.ts'],
          setupFiles: ['test/visual/setup.ts'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            screenshotFailures: false,
            instances: [
              { browser: 'firefox', viewport: { width: 800, height: 1200 } },
              { browser: 'webkit', viewport: { width: 800, height: 1200 }, provider: playwright({ launchOptions: process.env.WEBKIT_PATH ? { executablePath: process.env.WEBKIT_PATH } : {} }) },
            ],
          },
        },
      },
      {
        extends: true,
        plugins: [storybookTest({ configDir: storybook, storybookScript: 'pnpm storybook --no-open' })],
        test: {
          name: 'visual-stories',
          setupFiles: ['test/visual/stories.setup.ts'],
          api: { allowWrite: true },
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({ contextOptions: { reducedMotion: 'reduce' } }),
            instances: [{ browser: 'chromium' }],
            expect: {
              toMatchScreenshot: {
                ...screenshots,
                resolveScreenshotPath: ({ root, arg, browserName, platform, ext }) => `${root}/test/visual/__screenshots__/stories/${arg}-${browserName}-${platform}${ext}`,
              },
            },
          },
        },
      },
    ],
  },
})
