import { defineConfig, devices } from '@playwright/test'

// 本地优先用已安装的 Chrome（省掉一次 chromium 下载）；CI 里装的是 Playwright 自带版本。
const channel = process.env.CI ? undefined : 'chrome'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  timeout: 30_000,
  expect: { timeout: 7_000 },

  use: {
    baseURL: 'http://localhost:5188',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },

  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], channel, viewport: { width: 1440, height: 1000 } },
    },
    {
      name: 'mobile',
      use: { ...devices['Pixel 7'], channel, viewport: { width: 390, height: 844 } },
    },
  ],

  webServer: {
    command: 'pnpm dev',
    url: 'http://localhost:5188',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
})
