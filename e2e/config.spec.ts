import { expect, test } from '@playwright/test'

test.describe('配置', () => {
  test('编辑器按需加载并插入模板', async ({ page }) => {
    await page.goto('/config?demo')

    const editor = page.locator('.cm-editor')
    await expect(editor).toBeVisible()

    await page.getByRole('button', { name: '插入模板' }).click()
    await expect(page.locator('.cm-line')).toHaveCount(21)
    await expect(page.locator('.cm-line').first()).toContainText('mihomo 配置片段')
  })

  test('应用 YAML 需要二次确认', async ({ page }) => {
    await page.goto('/config?demo')

    const apply = page.getByRole('button', { name: '应用' })
    await expect(apply).toBeDisabled()

    await page.getByRole('button', { name: '插入模板' }).click()
    await expect(apply).toBeEnabled()
    await apply.click()

    const dialog = page.getByRole('dialog')
    await expect(dialog.getByText('应用这份 YAML？')).toBeVisible()
    await dialog.getByRole('button', { name: '应用配置' }).click()

    await expect(page.getByText('配置已应用，代理与规则已重建')).toBeVisible()
    // The draft is cleared after a successful apply.
    await expect(page.locator('.cm-line')).toHaveCount(1)
  })

  test('重载配置给出结果反馈', async ({ page }) => {
    await page.goto('/config?demo')
    // Wait for the lazy editor chunk: its mount reflows the card on small screens.
    await expect(page.locator('.cm-editor')).toBeVisible()

    await page.getByRole('button', { name: '重载配置' }).click()
    await expect(page.getByText('已按默认配置文件重载')).toBeVisible()
  })
})
