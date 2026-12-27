import { test, expect } from '@playwright/test'
import { authenticate, installApiMocks } from './fixtures'

test('product code is sent to the list API and removed on reset', async({ page, context }) => {
  await authenticate(context)
  const { calls } = await installApiMocks(page)
  await page.goto('/#/demo/product')
  await expect(page.locator('.el-table')).toBeVisible()
  await expect.poll(() => calls.product.list).toBeGreaterThan(0)
  await page.getByPlaceholder('请输入编码').fill('A-001')
  await page.getByRole('button', { name: '搜索', exact: true }).click()
  await expect.poll(() => new URLSearchParams(calls.product.listQueries.at(-1)).get('code')).toBe('A-001')
  await page.getByRole('button', { name: '重置', exact: true }).click()
  await expect.poll(() => new URLSearchParams(calls.product.listQueries.at(-1)).get('code')).toBeNull()
  await expect(page.getByPlaceholder('请输入编码')).toHaveValue('')
})
