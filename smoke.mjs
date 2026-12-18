import { rootCertificates } from 'node:tls'
import { preview } from 'vite'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import qr from 'qrcode'
const server = await preview({ preview: { port: 4188, host: '127.0.0.1', strictPort: true } })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ locale: 'it-IT', viewport: { width: 1366, height: 900 } })
  page.setDefaultTimeout(4000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const go = (id) => page.goto('http://127.0.0.1:4188/' + id)
  await go('')
  await page.waitForSelector('.tile')
  const ids = await page.locator('.tile a').evaluateAll((as) => as.map((a) => a.pathname.slice(1)))
  assert.equal(ids.length, 41)
  for (const [path, marker] of [['uiverse.txt', '2023 Uiverse.io'], ['licenses.html', '<b>react</b>']]) {
    const url = await page.locator('footer a[href="/'+path+'"]').getAttribute('href')
    const response = await page.request.get(new URL(url, page.url()).href)
    assert.ok((await response.text()).includes(marker))
  }
  if (process.env.SCREENSHOT) {
    await go('json')
    await page.locator('textarea[readonly]').waitFor()
    await page.screenshot({path:'json-test.png'})
    await go('')
    await page.waitForSelector('.tile')
  }
  if (process.env.SCREENSHOT) await page.screenshot({ path: 'home-test.png' })
  await page.setViewportSize({ width: 360, height: 800 })
  const overflow = async () =>
    page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
  if (await overflow()) errors.push('home width')
  const png = await qr.toBuffer('OmniTool')
  const inputs = {
    hash: 'abc',
    slug: 'Hello World',
    casing: 'Hello World',
    escape: 'a"b',
    lines: 'b\na',
    url: 'https://example.com',
    diff: 'one',
    aes: 'hello',
  }
  for (const id of ids) {
    try {
      await go(id)
      await page.locator('h1').first().waitFor()
      assert.ok(await page.locator('.tool-box').count() >= 2, id)
      if (await overflow()) errors.push(id + ' width')
      if (id === 'qr') {
        await page.locator('#qr-content').fill('OmniTool')
        await page.locator('form button[type=submit]').click()
        await page.locator('a[download]').waitFor()
        if (await overflow()) errors.push('QR preview width')
        continue
      }
      if (id === 'jwt') {
        await page.locator('textarea').fill('invalid')
        await page.locator('[role=alert]').waitFor()
        continue
      }
      if (id === 'units') {
        assert.match(await page.locator('output').innerText(), /100 cm/)
        continue
      }
      if (id === 'base64') {
        await page.locator('textarea').first().fill('abc')
        assert.equal(await page.locator('textarea').last().inputValue(), 'YWJj')
        continue
      }
      if (id === 'certificate') await page.locator('textarea').first().fill(rootCertificates[0])
      if (inputs[id]) await page.locator('textarea').first().fill(inputs[id])
      if (id === 'aes') await page.locator('[type=password]').fill('demo')
      if (['image', 'compress', 'reader', 'favicon', 'checksum'].includes(id))
        await page
          .locator('[type=file]')
          .setInputFiles({ name: 'qr.png', mimeType: 'image/png', buffer: png })
      const run = page.getByText('Esegui', { exact: true })
      if (await run.count()) await run.click()
      const output = page
        .locator('.tool textarea[readonly],.tool [role=alert],.tool img,.preview')
        .first()
      await output.waitFor()
      if (await page.locator('.tool [role=alert]').count())
        errors.push(id + ' ' + (await output.textContent()))
      else if (await page.locator('textarea[readonly]').count()) {
        const value = await output.inputValue()
        if (id === 'certificate') assert(value.includes('issuer'))
        if (id === 'reader') assert.equal(value, 'OmniTool')
        if (id === 'calc') assert.equal(value, '10')
        if (id === 'hash') assert(value.startsWith('ba7816'))
        if (id === 'aes') {
          await page.locator('form select').selectOption('Decrypt')
          await page.locator('textarea').first().fill(value)
          await run.click()
          assert.equal(await output.inputValue(), 'hello')
        }
      }
    } catch (e) {
      errors.push(id + ' ' + e.message.slice(0, 140))
    }
  }
  await go('reader')
  await page.evaluate(async (src) => {
    const img = new Image()
    img.src = src
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = img.width
    navigator.mediaDevices.getUserMedia = async () => {
      const stream = canvas.captureStream(10)
      const timer = setInterval(() => {
        canvas.getContext('2d').drawImage(img, 0, 0)
        if (!stream.active) clearInterval(timer)
      }, 100)
      return stream
    }
  }, await qr.toDataURL('Camera test'))
  await page.getByText('Usa fotocamera').click()
  assert.equal(await page.locator('textarea[readonly]').inputValue(), 'Camera test')
  await page.keyboard.press('Control+k')
  await page.waitForSelector('.finder input:focus')
  await page.keyboard.type('jwt')
  assert.equal(await page.locator('.tile').count(), 1)
  await page.locator('.tile .star').click()
  await page.reload()
  await page.getByText('Preferiti', {exact:true}).click()
  assert.equal(await page.locator('.tile a').getAttribute('href'), '/jwt')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await page.context().setOffline(true)
  await go('json')
  await page.locator('textarea[readonly]').waitFor()
  await page.locator('footer a[href="/licenses.html"]').click()
  await page.locator('summary').first().waitFor()
  const direct = await page.locator('summary b').allTextContents()
  assert.ok(direct.includes('mathjs') && direct.includes('react'))
  assert.ok(!direct.includes('scheduler') && !direct.includes('typescript'))
  await page.locator('summary').first().click()
  await page.locator('details[open] pre').waitFor()
  await page.locator('a[href="third-party.txt"]').click()
  await page.waitForURL('**/third-party.txt')
  const notices = await page.locator('body').innerText()
  for (const name of ['scheduler', 'mathjs', 'workbox-core', 'tailwindcss']) {
    assert.ok(notices.includes(name + '@'))
  }
  assert.doesNotMatch(notices, /^(typescript|oxlint|vite|playwright-core)@/m)
  console.log('offline OK')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
