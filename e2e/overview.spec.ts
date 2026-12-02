import { expect, test } from '@playwright/test'

test.describe('概览', () => {
  test('展示当前出口与运行状态', async ({ page }) => {
    await page.goto('/?demo')

    await expect(page.getByRole('heading', { name: '概览', level: 1 })).toBeAttached()
    await expect(page.getByRole('button', { name: /切换节点/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /全部代理/ })).toBeVisible()
    await expect(page.getByText('运行状态')).toBeVisible()
  })

  test('通过快速切换对话框更换出口节点', async ({ page }) => {
    await page.goto('/?demo')

    // The big clickable node block (also opens the switcher) carries the node name.
    const nodeBlock = page.locator('main button.group').first()
    await expect(nodeBlock).toContainText('香港 01')

    await page.getByRole('button', { name: /切换节点/ }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog.getByText('节点选择')).toBeVisible()

    await dialog.getByRole('button', { name: /香港 02/ }).click()
    await expect(dialog).toBeHidden()
    await expect(nodeBlock).toContainText('香港 02')
  })

  test('切换路由模式会反映在分段控件上', async ({ page }) => {
    await page.goto('/?demo')

    const routing = page.getByRole('radiogroup', { name: '路由模式' })
    await routing.getByRole('radio', { name: '全局' }).click()
    await expect(routing.getByRole('radio', { name: '全局' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
  })
})
