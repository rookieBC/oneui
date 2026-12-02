import { expect, test } from '@playwright/test'

test.describe('连接', () => {
  test('列表渲染、搜索与详情抽屉', async ({ page }) => {
    await page.goto('/connections?demo')

    const closeButtons = page.getByRole('button', { name: /关闭 .* 的连接/ })
    await expect(closeButtons.first()).toBeVisible()

    const footer = page.getByText(/条连接/).first()
    await expect(footer).toBeVisible()

    await page.getByLabel('搜索连接').fill('github')
    await expect(page.getByText(/\d+ \/ \d+ 条连接/)).toBeVisible()

    await page.getByLabel('搜索连接').fill('')
    await page.locator('div.cursor-pointer').first().click()
    const sheet = page.getByRole('dialog')
    await expect(sheet).toBeVisible()
    await expect(sheet.getByText('代理链路')).toBeVisible()
    await expect(sheet.getByRole('button', { name: '断开此连接' })).toBeVisible()
  })

  test('按类型过滤', async ({ page }) => {
    await page.goto('/connections?demo')

    const network = page.getByRole('radiogroup', { name: '连接类型' })
    await network.getByRole('radio', { name: 'UDP' }).click()
    await expect(network.getByRole('radio', { name: 'UDP' })).toHaveAttribute(
      'aria-checked',
      'true',
    )

    const badges = page.locator('div.cursor-pointer span.uppercase')
    await expect(badges.first()).toBeVisible()
    const count = await badges.count()
    for (let index = 0; index < count; index += 1) {
      await expect(badges.nth(index)).toHaveText(/UDP/i)
    }
  })

  test('全部断开后清空列表（随后允许新连接回填）', async ({ page }) => {
    await page.goto('/connections?demo')

    const rows = page.locator('div.cursor-pointer')
    await expect(rows.first()).toBeVisible()
    const before = await rows.count()

    await page.getByRole('button', { name: '全部断开' }).click()
    const confirm = page.getByRole('dialog')
    await expect(confirm.getByText('断开全部连接？')).toBeVisible()
    await confirm.getByRole('button', { name: '全部断开' }).click()

    // Demo churn may open a fresh connection within a second, so assert the drop.
    await expect.poll(() => rows.count(), { timeout: 10_000 }).toBeLessThan(before / 2)
  })
})
