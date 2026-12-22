import { defineConfig, devices } from '@playwright/test'

/**
 * Browser tests at phone width (375 px, touch) and desktop width (1280 px), against a RUNNING local test server.
 * Never point TEST_URL at the live site. See docs/15-environment-setup.md → Tests.
 * PW_CHANNEL picks the installed browser (default: Microsoft Edge on Windows, Playwright's Chromium elsewhere).
 */
const BASE = (process.env.TEST_URL || 'http://localhost:3411').replace(/\/$/, '')
const channel = process.env.PW_CHANNEL || (process.platform === 'win32' ? 'msedge' : undefined)

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 120_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: !!process.env.CI,
  reporter: [['list']],
  use: { baseURL: BASE, trace: 'retain-on-failure', screenshot: 'only-on-failure', locale: 'hi-IN', timezoneId: 'Asia/Kolkata' },
  projects: [
    { name: 'mobile', use: { ...devices['Pixel 7'], viewport: { width: 375, height: 812 }, channel } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 }, channel } },
  ],
})
