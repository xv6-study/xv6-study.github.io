import {test, before, after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {chromium, devices} from 'playwright-core'

// A real secure context is required to exercise the service worker.
const mime = {
  html:'text/html', js:'text/javascript', css:'text/css', webmanifest:'application/manifest+json',
  woff2:'font/woff2', png:'image/png', svg:'image/svg+xml'
}
const server = createServer(async (req, res) => {
  const file = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html'
  if (/^[\w-]+\.\w+$/.test(file)) {
    try {
      const body = await readFile(new URL('../../dist/' + file, import.meta.url))
      res.setHeader('Content-Type', mime[file.split('.').pop()] || 'text/plain')
      res.end(body)
      return
    } catch {}
  }
  res.writeHead(404).end()
})
let browser, url
before(async () => {
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve))
  url = 'http://127.0.0.1:' + server.address().port + '/'
  browser = await chromium.launch(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {channel:'chrome'})
})
after(async () => {
  await browser?.close()
  server.close()
})

test('install instructions and navigation fit both phone and tablet orientations', async t => {
  for (const [device,platform] of [['iPhone 13','Safari'],['iPad (gen 7)','Safari'],['Pixel 5','Chrome']]) {
    const context = await browser.newContext(devices[device])
    t.after(() => context.close())
    const page = await context.newPage()
    page.setDefaultTimeout(8000)
    await page.goto(url)
    await page.click('#installApp')
    assert.match(await page.innerText('#installSteps'),new RegExp(platform))
    const {width,height} = page.viewportSize()
    for (const viewport of [{width,height},{width:height,height:width}]) {
      await page.setViewportSize(viewport)
      await page.waitForSelector('#installGuide[open]')
      const rect = await page.locator('#installGuide').boundingBox()
      assert.ok(rect.x>=0 && rect.x+rect.width<=viewport.width && rect.y>=0 && rect.y+rect.height<=viewport.height+1)
      await page.click('#installGuide button.bare')
      for (const tab of ['sim','blocks','road','terms']) {
        await page.click('nav [data-page="'+tab+'"]')
        await page.waitForSelector('#'+tab+':not([hidden])')
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
        assert.ok(overflow<=1,device+' '+tab+' overflow '+overflow+'px at '+viewport.width)
      }
      await page.click('#installApp')
    }
    await context.close()
  }
})

test('standalone can reopen a lesson offline, keep progress and navigate all tabs', async t => {
  const context = await browser.newContext(devices['iPad (gen 7)'])
  t.after(() => context.close())
  await context.addInitScript(() => Object.defineProperty(navigator,'standalone',{value:true}))
  context.setDefaultTimeout(10000)
  const page = await context.newPage()
  await page.goto(url+'#lo-trinh/1/1')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  assert.equal(await page.isVisible('#installApp'),false)
  await page.check('#passed')
  await context.setOffline(true)
  await page.close()
  const offline = await context.newPage()
  const errors = []
  offline.on('pageerror', error => errors.push(error.message))
  const response = await offline.goto(url+'?source=home#lo-trinh/1/1')
  assert.ok(response.fromServiceWorker())
  await offline.waitForSelector('.lessonBody pre')
  assert.ok(await offline.isChecked('#passed'))
  await offline.click('nav [data-page="blocks"]')
  await offline.waitForSelector('#mapcontent .unit')
  await offline.click('nav [data-page="terms"]')
  await offline.click('#registerPanel > summary')
  await offline.waitForSelector('#registerIntro .term-diagram')
  await offline.goto(url+'#mo-phong/bai/5/0')
  await offline.waitForSelector('#returnLesson')
  assert.equal(await offline.inputValue('#mode'),'raw')
  assert.deepEqual(errors,[])
})
