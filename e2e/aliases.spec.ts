import { expect, test } from '@playwright/test'

test.describe('节点别名', () => {
  test('导入映射后代理页显示友好名字', async ({ page }) => {
    await page.goto('/settings?demo')

    await page.getByLabel('选择节点别名文件').setInputFiles({
      name: 'store.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ '🇭🇰 香港 02 | IPLC 1x': '香港二号线' })),
    })

    await expect(page.getByText('当前生效 1 条')).toBeVisible()

    await page.goto('/proxies?demo')
    await expect(page.getByText('香港二号线').first()).toBeVisible()
    await expect(page.getByText('🇭🇰 香港 02 | IPLC 1x')).toHaveCount(0)
  })

  test('支持客户端 store 结构并能清除', async ({ page }) => {
    await page.goto('/settings?demo')

    await page.getByLabel('选择节点别名文件').setInputFiles({
      name: 'store.json',
      mimeType: 'application/json',
      buffer: Buffer.from(
        JSON.stringify({ nodes: [{ id: 'abcdef0123456789abcdef', name: '🇸🇬 狮城' }] }),
      ),
    })
    await expect(page.getByText('当前生效 1 条')).toBeVisible()

    await page.getByRole('button', { name: '清除别名' }).click()
    await expect(page.getByText('尚未导入')).toBeVisible()
  })

  test('粘贴 JSON 也能导入', async ({ page }) => {
    await page.goto('/settings?demo')

    await page.getByText('或者直接粘贴 JSON').click()
    await page
      .getByLabel('粘贴节点别名 JSON')
      .fill(JSON.stringify({ '🇸🇬 新加坡 01 | IPLC': '狮城一号' }))
    await page.getByRole('button', { name: '应用粘贴内容' }).click()

    await expect(page.getByText('当前生效 1 条')).toBeVisible()
    await page.goto('/proxies?demo')
    await expect(page.getByText('狮城一号').first()).toBeVisible()
  })

  test('无效 JSON 给出提示', async ({ page }) => {
    await page.goto('/settings?demo')

    await page.getByText('或者直接粘贴 JSON').click()
    await page.getByLabel('粘贴节点别名 JSON').fill('not json')
    await page.getByRole('button', { name: '应用粘贴内容' }).click()

    await expect(page.getByText('不是有效的 JSON')).toBeVisible()
  })
})
