import { test, expect } from '@playwright/test'

for (const viewport of [
  { width: 3840, height: 2088 },
  { width: 1440, height: 900 },
  { width: 768, height: 1024 },
  { width: 430, height: 932 },
  { width: 390, height: 844 },
  { width: 320, height: 700 },
]) {
  test(`portfolio usable at ${viewport.width}px`, async ({ page }) => {
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.setViewportSize(viewport)
    await page.goto('/')

    await expect(page.getByRole('heading', { name: /Bryan Castaño/ })).toBeVisible()
    if (viewport.width < 1024) {
      const name = page.locator('.hero-title h1 > span')
      const first = await name.nth(0).boundingBox()
      const second = await name.nth(1).boundingBox()
      expect(Math.abs(first.y - second.y)).toBeLessThan(2)
      expect(second.x + second.width).toBeLessThanOrEqual(viewport.width)
    }
    await expect(page.getByText('Inteligencia Artificial y Big Data', { exact: false }).first()).toBeAttached()
    await expect(page.locator('.project-card')).toHaveCount(10)
    await expect(page.locator('.project-card').nth(2)).toContainText('MySQL')
    await expect(page.locator('.project-card').nth(0)).toContainText('Spring AI')
    await expect(page.locator('#inicio').getByRole('link', { name: /Descargar CV/ })).toHaveAttribute('href', /\.pdf(?:\?|$)/)
    await expect(page.locator('#inicio').getByRole('link', { name: /LinkedIn/ })).toBeVisible()
    await expect(page.locator('#inicio').getByRole('link', { name: /GitHub/ })).toBeVisible()
    await expect(page.locator('#formacion')).not.toContainText(/\b20\d{2}\b/)
    if (viewport.width < 640) {
      const cv = await page.locator('#inicio').getByRole('link', { name: /Descargar CV/ }).boundingBox()
      const linkedin = await page.locator('#inicio').getByRole('link', { name: /LinkedIn/ }).boundingBox()
      const github = await page.locator('#inicio').getByRole('link', { name: /GitHub/ }).boundingBox()
      expect(cv.y).toBeLessThan(linkedin.y)
      expect(Math.abs(linkedin.y - github.y)).toBeLessThan(2)
      expect(Math.abs(linkedin.width - github.width)).toBeLessThan(2)
    }
    if (viewport.height > 1500) {
      const hero = await page.locator('#inicio').boundingBox()
      expect(hero.height).toBeLessThan(1100)
    }

    if (viewport.width >= 768) {
      await page.locator('.project-card').first().scrollIntoViewIfNeeded()
      await page.waitForTimeout(950)
      const first = await page.locator('.project-visual').nth(0).boundingBox()
      const second = await page.locator('.project-visual').nth(1).boundingBox()
      expect(Math.abs(first.y - second.y)).toBeLessThan(2)
    }

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(1)
    expect(errors).toEqual([])

    if (viewport.width < 768) {
      await page.getByRole('button', { name: 'Abrir menú' }).click()
      await expect(page.getByRole('navigation', { name: 'Navegación móvil' })).toBeVisible()
      await page.getByRole('navigation', { name: 'Navegación móvil' }).getByRole('link', { name: 'Formación' }).click()
      await expect(page).toHaveURL(/#formacion$/)
      await expect(page.getByRole('navigation', { name: 'Navegación móvil' })).toHaveCount(0)
    }
  })
}

test('project hover responds with motion and an accent edge', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const project = page.locator('.project-visual').first()
  await project.scrollIntoViewIfNeeded()
  await page.waitForTimeout(950)
  await project.hover()
  await expect(project).toHaveCSS('border-top-color', 'rgb(217, 149, 120)')
  await expect(project).not.toHaveCSS('transform', 'none')
  await expect(project).not.toHaveCSS('box-shadow', 'none')
})

test('language selector translates the portfolio and switches back', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Switch to English' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('heading', { name: 'Selected work' })).toBeAttached()
  await expect(page.getByRole('heading', { name: 'Development with artificial intelligence' })).toBeAttached()
  await expect(page.getByText('Desktop application').first()).toBeAttached()
  await expect(page.getByRole('link', { name: /Download CV \(Spanish\)/ }).first()).toBeAttached()
  await page.getByRole('button', { name: 'Open menu' }).click()
  await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toContainText('Education')
  await page.getByRole('button', { name: 'Cambiar a español' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
  await expect(page.getByRole('heading', { name: 'Trabajo seleccionado' })).toBeAttached()
})

test('project links point to the right places', async ({ page }) => {
  await page.goto('/')
  const artist = page.locator('.project-card').filter({ has: page.getByRole('heading', { name: 'Esaú Donado' }) })
  const device = page.locator('.project-card').filter({ has: page.getByRole('heading', { name: 'Nexo Device Hub' }) })
  await expect(artist.getByRole('link', { name: /Ver proyecto/ })).toHaveAttribute('href', 'https://esau-donado-artist.vercel.app/')
  await expect(artist.getByRole('link', { name: /Código/ })).toHaveAttribute('href', 'https://github.com/bryancastanosansegundo5/EsauDonadoArtist')
  await expect(device.locator('a')).toHaveCount(0)
})


test('desktop project demos open with a clear notice', async ({ page }) => {
  await page.goto('/')
  for (const [name, path] of [['CheckAgent', 'checkagent'], ['Publicador de Reels', 'publicador']]) {
    const card = page.locator('.project-card').filter({ has: page.getByRole('heading', { name, exact: true }) })
    await expect(card.getByRole('link', { name: /Demo web/ })).toHaveAttribute('href', `/demos/${path}/index.html`)
    await expect(card.locator('a.project-visual')).toHaveAttribute('href', `/demos/${path}/index.html`)
    await page.goto(`/demos/${path}/index.html`)
    await expect(page.getByText(/demo.*web/i).first()).toBeVisible()
    await page.goto('/')
  }
})
