import { expect, test } from '@playwright/test'

test.describe('节点别名', () => {
  test('导入映射后代理页显示友好名字', async ({ page }) => {
    await page.goto('/settings?demo')

    await page.getByLabel('选择节点别名文件').setInputFiles({
      name: 'store.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ '🇭🇰 香港 02 | IPLC 1x': '香港二号线' })),
    })

    await expect(page.getByText('已导入 1 条')).toBeVisible()

    await page.goto('/proxies?demo')
    await expect(page.getByText('香港二号线').first()).toBeVisible()
    await expect(page.getByText('🇭🇰 香港 02 | IPLC 1x')).toHaveCount(0)
  })

  test('支持客户端 store 结构并能清除', async ({ page }) => {
    await page.goto('/settings?demo')

    const input = page.getByLabel('选择节点别名文件')
    await input.setInputFiles({
      name: 'store.json',
      mimeType: 'application/json',
      buffer: Buffer.from(
        JSON.stringify({ nodes: [{ id: 'abcdef0123456789abcdef', name: '🇸🇬 狮城' }] }),
      ),
    })
    await expect(page.getByText('已导入 1 条')).toBeVisible()

    await page.getByRole('button', { name: '清除别名' }).click()
    await expect(page.getByText('尚未导入')).toBeVisible()
  })

  test('无效文件给出提示', async ({ page }) => {
    await page.goto('/settings?demo')

    await page.getByLabel('选择节点别名文件').setInputFiles({
      name: 'bad.json',
      mimeType: 'application/json',
      buffer: Buffer.from('not json'),
    })
    await expect(page.getByText('不是有效的 JSON 文件')).toBeVisible()
  })
})
