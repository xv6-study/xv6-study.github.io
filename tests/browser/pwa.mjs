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

// On touch screens the install, theme and GitHub controls live in the ⋮ sheet.
async function openTool(page, id) {
  if (await page.isVisible('#openTools')) {
    await page.click('#openTools')
    await page.waitForSelector('#mobileTools[open]')
  }
  await page.click(id)
}
async function toolVisible(page, id) {
  if (!await page.isVisible('#openTools')) return page.isVisible(id)
  await page.click('#openTools')
  await page.waitForSelector('#mobileTools[open]')
  const visible = await page.isVisible(id)
  await page.keyboard.press('Escape')
  await page.waitForSelector('#mobileTools:not([open])',{state:'attached'})
  return visible
}

test('install instructions and navigation fit both phone and tablet orientations', async t => {
  for (const [device,platform] of [['iPhone 13','Safari'],['iPad (gen 7)','Safari'],['Pixel 5','Chrome']]) {
    const context = await browser.newContext(devices[device])
    t.after(() => context.close())
    const page = await context.newPage()
    page.setDefaultTimeout(8000)
    await page.goto(url)
    await openTool(page, '#installApp')
    assert.equal(await page.isVisible('#mobileTools[open]'), false)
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
        // The tab bar floats inside the screen, above the bottom edge.
        const bar = await page.locator('header nav').boundingBox()
        assert.ok(bar.x>=0 && bar.x+bar.width<=viewport.width && bar.y+bar.height<viewport.height,
          device+' '+tab+' tab bar at '+JSON.stringify(bar))
      }
      await openTool(page, '#installApp')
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

test('app fullscreen covers the document across tabs and leaves diagram zoom independent',async t=>{
  for (const device of ['Pixel 5','iPad (gen 7)']) {
    const page=await browser.newPage(devices[device])
    t.after(()=>page.close())
    page.setDefaultTimeout(6500)
    await page.goto(url)
    await page.tap('#appFullscreen')
    await page.waitForFunction(()=>document.fullscreenElement===document.documentElement)
    await page.waitForSelector('#appFullscreen[data-mode="exit"]')
    assert.equal(await toolVisible(page,'#installApp'),false)
    await page.tap('#expand')
    await page.waitForSelector('body.zoom')
    await page.tap('#expand')
    const {width,height}=page.viewportSize()
    await page.setViewportSize({width:height,height:width})
    for(const tab of ['terms','road','blocks','sim']){
      await page.tap('nav [data-page="'+tab+'"]')
      await page.waitForSelector('#'+tab+':not([hidden])')
      assert.ok(await page.evaluate(()=>document.fullscreenElement===document.documentElement))
    }
    await page.tap('#appFullscreen')
    await page.waitForSelector('#appFullscreen[data-mode="enter"]')
    assert.ok(await page.evaluate(()=>!document.fullscreenElement))
    await page.tap('#appFullscreen')
    await page.waitForSelector('#appFullscreen[data-mode="exit"]')
    await page.evaluate(()=>document.exitFullscreen())
    await page.waitForSelector('#appFullscreen[data-mode="enter"]')
    assert.equal(await toolVisible(page,'#installApp'),true)
    await page.close()
  }
})

test('installed fullscreen, unavailable APIs and rejected requests keep the four tabs usable',async t=>{
  for(const scenario of ['installed','unsupported','denied']){
    const page=await browser.newPage({...devices['iPhone 13'],viewport:{width:320,height:650}})
    t.after(()=>page.close())
    page.setDefaultTimeout(6000)
    await page.addInitScript(mode=>{
      if(mode==='installed'){
        const media=window.matchMedia.bind(window)
        window.matchMedia=query=>query==='(display-mode: fullscreen)' ? media('all') : media(query)
      }else if(mode==='unsupported'){
        Object.defineProperty(document,'fullscreenEnabled',{value:false})
        Object.defineProperty(document,'webkitFullscreenEnabled',{value:false})
      }else{
        Element.prototype.requestFullscreen=()=>Promise.reject(new TypeError('policy'))
      }
    },scenario)
    await page.goto(url)
    await page.waitForSelector('#appFullscreen')
    if(scenario==='installed')assert.equal(await toolVisible(page,'#installApp'),false)
    await page.tap('#appFullscreen')
    await page.waitForSelector('html.compactToolbar')
    assert.equal(await page.locator('nav [data-page]:visible').count(),4)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await page.tap('nav [data-page="road"]')
    await page.waitForSelector('#courseTitle')
    await page.tap('#appFullscreen')
    assert.ok(await toolVisible(page,'#theme'))
    await page.close()
  }
})

test('all eight step tiles center their icons and captions across rotations and zoom',async t=>{
  const page=await browser.newPage(devices['iPhone 13'])
  t.after(()=>page.close())
  page.setDefaultTimeout(6000)
  await page.goto(url)
  await page.waitForSelector('#nodes .on')
  await page.evaluate(()=>document.fonts.ready)
  for(const [width,height,side] of [[320,640,0],[390,844,0],[430,932,0],[667,375,44],[844,390,47],[768,1024,0],[1024,768,0]]){
    await page.setViewportSize({width,height})
    await page.evaluate(side=>{
      document.documentElement.style.setProperty('--safe-side',side+'px')
      document.documentElement.style.setProperty('--safe-bottom','22px')
    },side)
    for(const zoom of [false,true]){
      if(zoom)await page.tap('#expand')
      const issues=await page.evaluate(({side,zoom})=>{
        const problems=[]
        const buttons=document.querySelectorAll('#nodes button')
        if(buttons.length!==8)problems.push('count')
        for(const button of buttons){
          const box=button.getBoundingClientRect()
          const [icon,name,value]=[...button.children].map(el=>el.getBoundingClientRect())
          if(Math.abs((icon.top-box.top)-(box.bottom-value.bottom))>1 ||
             [icon,name,value].some(r=>Math.abs(r.left+r.right-box.left-box.right)>2) ||
             icon.top<box.top || value.bottom>box.bottom)problems.push(button.dataset.index)
        }
        const area=document.querySelector(zoom?'.simulator':'.top').getBoundingClientRect()
        if(area.left<side-1||area.right>innerWidth-side+1||(zoom&&area.bottom>innerHeight-21))problems.push('insets')
        if(document.documentElement.scrollWidth>innerWidth+1)problems.push('overflow')
        return problems
      },{side,zoom})
      assert.deepEqual(issues,[],width+' zoom='+zoom+' '+issues)
      if(zoom)await page.tap('#expand')
    }
  }
})

test('floating menus open lessons and tools, then hand the controls back to a desktop header',async t=>{
  const context=await browser.newContext(devices['iPhone 13'])
  t.after(()=>context.close())
  const page=await context.newPage()
  page.setDefaultTimeout(6000)
  await page.goto(url)
  await page.tap('#openShortcuts')
  await page.waitForSelector('#shortcuts[open]')
  const links=page.locator('#stageLinks a')
  assert.equal(await links.count(),5)
  const href=await links.nth(2).getAttribute('href')
  await links.nth(2).tap()
  await page.waitForSelector('#road:not([hidden])')
  await page.waitForSelector('#shortcuts:not([open])',{state:'attached'})
  assert.equal(await page.evaluate(()=>location.hash),href)
  assert.equal(await page.getAttribute('nav [data-page="road"]','aria-current'),'page')

  await page.tap('#openTools')
  await page.waitForSelector('#mobileTools[open]')
  const before=await page.getAttribute('#theme','aria-pressed')
  await page.tap('#theme')
  assert.notEqual(await page.getAttribute('#theme','aria-pressed'),before)
  // A tap on the backdrop closes the sheet.
  const {height}=page.viewportSize()
  await page.mouse.click(10,height-120)
  await page.waitForSelector('#mobileTools:not([open])',{state:'attached'})
  await context.close()

  const desktop=await browser.newPage({viewport:{width:1280,height:800}})
  t.after(()=>desktop.close())
  desktop.setDefaultTimeout(6000)
  await desktop.goto(url)
  await desktop.waitForSelector('#theme')
  assert.equal(await desktop.isVisible('#openShortcuts'),false)
  assert.equal(await desktop.isVisible('#theme'),true)
  await desktop.setViewportSize({width:500,height:800})
  await desktop.waitForSelector('#openTools',{state:'visible'})
  assert.equal(await desktop.isVisible('#theme'),false)
  await desktop.setViewportSize({width:1280,height:800})
  await desktop.waitForSelector('#theme',{state:'visible'})
  assert.equal(await desktop.isVisible('#openTools'),false)
})
