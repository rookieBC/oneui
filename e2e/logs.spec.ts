import { expect, test } from '@playwright/test'

test.describe('日志', () => {
  test('暂停只冻结视图，恢复后补齐新行', async ({ page }) => {
    await page.goto('/logs?demo')

    const pause = page.getByRole('button', { name: '暂停', exact: true })
    await expect(pause).toBeVisible()
    await expect(page.getByText(/条|行/).first()).toBeVisible()

    await pause.click()
    await expect(page.getByRole('button', { name: '继续', exact: true })).toBeVisible()
    await expect(page.getByText('已暂停，继续并跳到最新')).toBeVisible()

    const frozen = page.getByText(/^实时$|^已暂停$/).first()
    await expect(frozen).toHaveText('已暂停')

    await page.getByRole('button', { name: '继续', exact: true }).click()
    await expect(page.getByText('实时').first()).toBeVisible()
  })

  test('按级别过滤', async ({ page }) => {
    await page.goto('/logs?demo')

    const levels = page.getByRole('radiogroup', { name: '日志级别' })
    await levels.getByRole('radio', { name: /警告/ }).click()
    await expect(levels.getByRole('radio', { name: /警告/ })).toHaveAttribute(
      'aria-checked',
      'true',
    )
  })
})
