import { expect, test } from '@playwright/test'

const ROUTES = [
  { link: '概览', path: '/', heading: '概览' },
  { link: '代理', path: '/proxies', heading: '代理' },
  { link: '连接', path: '/connections', heading: '连接' },
  { link: '订阅', path: '/providers', heading: '订阅' },
  { link: '规则', path: '/rules', heading: '规则' },
  { link: '日志', path: '/logs', heading: '日志' },
  { link: '配置', path: '/config', heading: '配置' },
  { link: '设置', path: '/settings', heading: '设置' },
]

test.describe('导航', () => {
  test('所有页面都能打开且不抛前端错误', async ({ page, isMobile }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))

    await page.goto('/?demo')

    for (const route of ROUTES) {
      if (isMobile) {
        await page.getByRole('button', { name: '打开菜单' }).click()
      }
      await page
        .getByRole(isMobile ? 'dialog' : 'navigation')
        .getByRole('link', { name: route.link, exact: true })
        .click()

      await expect(page).toHaveURL(new RegExp(`${route.path.replace('/', '\\/')}(\\?|$)`))
      await expect(
        page.getByRole('heading', { name: route.heading, level: 1, exact: true }),
      ).toBeAttached()
    }

    expect(errors).toEqual([])
  })

  test('深链接直接打开也能渲染', async ({ page }) => {
    await page.goto('/rules?demo')
    await expect(page.getByRole('heading', { name: '规则', level: 1 })).toBeAttached()
    await expect(page.locator('div.cursor-pointer').first()).toBeVisible()
  })
})
