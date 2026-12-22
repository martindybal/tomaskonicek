import { expect, test, type Page, type Locator } from '@playwright/test'

const warranty = 'clanky-a-novinky/klimatizace/8-let-zaruky-na-klimatizaci-na-ktere-hisense-plati/'

const blocked = new WeakMap<Page, string[]>()
test.beforeEach(async ({ page }) => {
  const requests: string[] = []
  blocked.set(page, requests)
  await page.addInitScript(() => localStorage.setItem('tk-consent', 'no'))
  await page.route('**/*', route => {
    const req = route.request()
    const url = new URL(req.url())
    if (req.method() !== 'GET' || /tomaskonicek\.cz$|recaptcha|googletagmanager/.test(url.hostname) ||
        url.searchParams.has('do') || url.href.includes('example.invalid')) {
      requests.push(req.method() + ' ' + url.pathname)
      return route.abort()
    }
    return route.continue()
  })
})
test.afterEach(async ({ page }) => expect(blocked.get(page)).toEqual([]))

async function open(page: Page, path: string, width = 1440) {
  await page.setViewportSize({ width, height: width < 500 ? 844 : 900 })
  await page.goto(path, { waitUntil: 'domcontentloaded' })
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true')
}

async function validate(form: Locator) {
  const submit = form.locator('[type=submit]')
  await expect(submit).toBeEnabled()
  await submit.click()
  await expect(form.locator(':invalid').first()).toBeVisible()
  for (const field of await form.locator('input[required], textarea[required]').all()) {
    const type = await field.getAttribute('type')
    if (type === 'checkbox') await field.check()
    else if (type === 'email') {
      await field.fill('test')
      await expect(field.and(form.locator(':invalid'))).toHaveCount(1)
      await field.fill('zkouska@example.invalid')
    } else await field.fill('Test')
  }
  await expect(form.locator(':invalid')).toHaveCount(0)
  await submit.click()
  await expect(form.locator('..').locator('.tk-preview').first()).toContainText('nic neodesílá')
}

test('Průvodce zachová volbu po návratu a sdílí veřejný výsledek bez kontaktu', async ({page}) => {
  await open(page, 'pruvodce-start/', 390)
  await page.getByText('Začínáme', { exact: true }).click()
  const guide = page.locator('[data-guide]')
  const choose = async (option: number) => {
    await guide.locator('label[for="test-' + option + '"]').click()
    await guide.locator('[name=next]').click()
  }
  await expect(guide.locator('input[type=radio]')).toHaveCount(7)
  await choose(62)
  await expect(guide.locator('input[type=radio]')).toHaveCount(5)
  let reloads = 0
  await page.route('**/pruvodce/', async route => {
    reloads++
    await new Promise(resolve => setTimeout(resolve, 300))
    await route.continue()
  })
  await guide.locator('.guider-button-back').click()
  await expect(guide.locator('#test-62')).toBeChecked()
  await choose(61)
  await expect(page).toHaveURL(/pruvodce\/\?where=61$/)
  await page.goBack()
  await expect(guide.locator('#test-61')).toBeChecked()
  await page.goForward()
  await expect(guide.locator('input[type=radio]')).toHaveCount(5)
  expect(reloads).toBe(0)
  await page.unroute('**/pruvodce/')
  await choose(63)
  await choose(68)
  await choose(70)
  await guide.locator('label[for="test-1"]').click()
  await expect(guide.locator('[name=phone]')).toHaveAttribute('required', '')
  await guide.locator('[name=next]').click()
  await expect(guide.locator('[name=phone]:invalid')).toBeVisible()
  await choose(0)
  await expect(guide.locator('.c-head h2')).toHaveText(['Hisense Unipure 25', 'Samsung Elite S2 AR70F09CAAW'])
  await expect(guide.locator('[readonly]')).toHaveValue(page.url())
  await page.reload()
  await expect(guide.locator('.c-head')).toHaveCount(2)
  await guide.getByText('Poradenství zdarma').click()
  await expect(page).toHaveURL(/pruvodce-kontakt\/\?where=61&room_quantity=63&heat=68&aesthetics=70$/)
  await validate(page.locator('[data-preview=guide-contact]'))
  await open(page, 'pruvodce/?where=76&room_quantity=63&heat=69&aesthetics=71&form=0')
  await expect(guide.locator('[data-results]')).toContainText('neuvádí žádný model')
})

test('Poptávky z článku mění ID, cenu i název, zavření vrací fokus', async ({page}) => {
  await open(page, warranty, 390)
  const dialog = page.locator('#poptavka')
  const entries = page.locator('a[data-request=model]')
  const prices = new Set<string>()
  for (const id of ['166', '139', '171']) {
    const link = entries.and(page.locator('[data-model-id="' + id + '"]')).first()
    await link.focus()
    await link.press('Enter')
    await expect(dialog).toBeVisible()
    await expect(dialog.locator('[name=productId]')).toHaveValue(id)
    await expect(dialog.locator('.popup-title h3')).toBeVisible()
    await expect(dialog.locator('[name=subject]')).toHaveValue(await dialog.locator('.popup-title h3').innerText())
    await expect(dialog.locator('[name=source]')).toHaveValue(new URL(page.url()).pathname)
    prices.add(await dialog.locator('[data-price]').innerText())
    if (id === '166') {
      await expect(dialog.locator('[name=subject]')).toHaveValue('Hisense Max 35')
      await expect(dialog.locator('[data-price]')).toHaveText('37 490 Kč')
      await expect(dialog.locator('del')).toHaveText('44 990 Kč')
      await validate(dialog.locator('form'))
    }
    await page.keyboard.press('Escape')
    await expect(dialog).not.toBeVisible()
    await expect(link).toBeFocused()
  }
  expect(prices.size).toBeGreaterThan(1)
  await validate(page.locator('[data-preview=newsletter]'))
})

test('Obecná poptávka, servis a schůzka mají správný účel', async ({ page }) => {
  for (const [path, type, title] of [
    ['servis-klimatizace/', 'service', 'Rezervovat servis'],
    ['showroom/', 'appointment', 'Rezervace návštěvy'],
    ['o-firme/', 'appointment', 'Rezervace'],
    ['kontakt/', 'appointment', 'Rezervace'],
    ['rekuperace/', 'offer', 'Poptat rekuperaci']
  ]) {
    await open(page, path)
    const dialog = page.locator('#poptavka')
    await page.locator('[data-request=' + type + ']:visible').first().click()
    await expect(dialog.locator('form')).toHaveAttribute('data-preview', type)
    await expect(dialog.locator('h3').first()).toHaveText(title)
    await expect(dialog.locator('[name=subject]')).toHaveValue(title)
    await expect(dialog.locator('[name=productId]')).toHaveValue('')
    await expect(dialog.locator('[required]')).toHaveCount(6)
    if (path === 'servis-klimatizace/' || path === 'showroom/') await validate(dialog.locator('form'))
    await dialog.locator('.anyDialog-btnClose').click()
    await expect(dialog).not.toBeVisible()
  }
})

test('Zpětný kontakt a konzultace zůstávají pouze místní', async ({ page }) => {
  await open(page, './')
  await validate(page.locator('[data-preview=callback]'))
  await open(page, 'spotreba-klimatizaci/')
  await validate(page.locator('[data-preview=consultation]'))
})

test('Bez JavaScriptu zůstává odesílání zakázané', async ({browser, baseURL}) => {
  const context = await browser.newContext({javaScriptEnabled: false, baseURL})
  try {
    const page = await context.newPage()
    await page.goto('./')
    const form = page.locator('[data-preview=callback]')
    await expect(form).toHaveAttribute('method', 'dialog')
    await expect(form.locator('[type=submit]')).toBeDisabled()
    await expect(form.locator('a[href^="tel:"]')).toBeVisible()
  } finally { await context.close() }
})


