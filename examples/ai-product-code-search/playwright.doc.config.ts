import { defineConfig } from '@playwright/test'
import config from './playwright.config'
export default defineConfig({ ...config, webServer: { ...config.webServer as NonNullable<typeof config.webServer>, command: 'pnpm dev --host 127.0.0.1' } })
