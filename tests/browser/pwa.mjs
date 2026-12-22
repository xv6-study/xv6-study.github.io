import {test, before, after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {chromium, devices} from 'playwright-core'

// A real secure context is required to exercise the service worker.
const mime = {
  html:'text/html', json:'application/json', js:'text/javascript', css:'text/css', webmanifest:'application/manifest+json',
  woff2:'font/woff2', png:'image/png', svg:'image/svg+xml'
}
let release
const server = createServer(async (req, res) => {
  const file = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html'
  if (/^[\w-]+\.\w+$/.test(file)) {
    try {
      const body = release?.[file] ?? await readFile(new URL('../../dist/' + file, import.meta.url))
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

// Phones and tablets keep only the floating tab bar. The desktop header holds the other controls.
const desktopSize = {viewport:{width:1100,height:760}, hasTouch:false, isMobile:false}

test('phones and tablets show only the floating tab bar in both orientations', async t => {
  for (const device of ['iPhone 13','iPad (gen 7)','Pixel 5']) {
    const context = await browser.newContext(devices[device])
    t.after(() => context.close())
    const page = await context.newPage()
    page.setDefaultTimeout(8000)
    await page.goto(url)
    await page.waitForSelector('#nodes .on')
    const {width,height} = page.viewportSize()
    for (const viewport of [{width,height},{width:height,height:width}]) {
      await page.setViewportSize(viewport)
      for (const tab of ['sim','blocks','road','terms']) {
        await page.click('nav [data-page="'+tab+'"]')
        await page.waitForSelector('#'+tab+':not([hidden])')
        const state = await page.evaluate(() => ({
          overflow: document.documentElement.scrollWidth - innerWidth,
          header: getComputedStyle(document.querySelector('header')).backgroundColor,
          fade: parseFloat(getComputedStyle(document.querySelector('header'),'::before').height)
        }))
        const where = device+' '+tab+' at '+viewport.width
        assert.ok(state.overflow<=1, where+' overflow '+state.overflow+'px')
        assert.equal(await page.isVisible('.header-actions'), false, where+' top controls')
        assert.equal(await page.isVisible('header .brand'), false, where+' brand')
        assert.equal(state.header, 'rgba(0, 0, 0, 0)', where+' header must not cover content')
        assert.ok(state.fade < 40, where+' top fade '+state.fade+'px')
        const bar = await page.locator('header nav').boundingBox()
        assert.ok(bar.x>=0 && bar.x+bar.width<=viewport.width && bar.y+bar.height<viewport.height,
          where+' tab bar at '+JSON.stringify(bar))
      }
    }
    await context.close()
  }
})

test('install is available only in Glossary on desktop and mobile', async t => {
  for (const options of [desktopSize, devices['Pixel 5'], { ...devices['Pixel 5'], viewport: { width:320,height:640 } }]) {
    const page=await browser.newPage(options)
    t.after(()=>page.close())
    await page.goto(url)
    await page.waitForSelector('#nodes .on')
    assert.equal(await page.textContent('header .brand'),'TTY Lab')
    for (const tab of ['sim','blocks','road','terms','sim','terms']) {
      await page.click('nav [data-page="'+tab+'"]')
      await page.waitForSelector('#'+tab+':not([hidden])')
      assert.equal(await page.isVisible('#installApp'),tab==='terms')
    }
    await page.click('#installApp')
    await page.waitForSelector('#installGuide[open]')
    await page.click('#installGuide button.bare')
    await page.goto(url+'#thanh-ghi')
    await page.waitForSelector('#installApp')
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await page.close()
  }
})

test('install instructions match the platform and fit the window', async t => {
  for (const [device,platform] of [['iPhone 13','Safari'],['iPad (gen 7)','Safari'],['Pixel 5','Chrome']]) {
    const context = await browser.newContext({userAgent:devices[device].userAgent, ...desktopSize})
    t.after(() => context.close())
    const page = await context.newPage()
    page.setDefaultTimeout(8000)
    await page.goto(url+'#thuat-ngu')
    await page.click('#installApp')
    assert.match(await page.innerText('#installSteps'),new RegExp(platform))
    for (const viewport of [{width:1100,height:760},{width:860,height:560}]) {
      await page.setViewportSize(viewport)
      const rect = await page.locator('#installGuide').boundingBox()
      assert.ok(rect.x>=0 && rect.x+rect.width<=viewport.width && rect.y>=0 && rect.y+rect.height<=viewport.height+1)
    }
    await page.click('#installGuide button.bare')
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
  assert.equal(await offline.locator('a.fileRow:not([target])').count(),91)
  await offline.goto(url+'#so-do/ma-nguon/file/user/usertests.c')
  await offline.waitForSelector('#filePage pre.fullSource')
  assert.equal(await offline.locator('#filePage pre.fullSource > span').count(),3538)
  assert.equal(await offline.isVisible('#unitdialog'),false)
  await offline.click('nav [data-page="terms"]')
  await offline.waitForSelector("#terms:not([hidden])")
  assert.equal(await offline.isVisible("#installApp"),false)
  await offline.click('#registerPanel > summary')
  await offline.waitForSelector('#registerIntro .term-diagram')
  await offline.goto(url+'#mo-phong/bai/5/0')
  await offline.waitForSelector('#returnLesson')
  assert.equal(await offline.inputValue('#mode input:checked'),'raw')
  assert.deepEqual(errors,[])
})

test('standalone source reader stays in the app and returns to the open tree',async t=>{
  const context=await browser.newContext({...devices['Pixel 5'],reducedMotion:'reduce'})
  t.after(()=>context.close())
  context.setDefaultTimeout(8000)
  await context.addInitScript(()=>{
    const media=window.matchMedia.bind(window)
    window.matchMedia=query=>query==='(display-mode: standalone)'?media('all'):media(query)
  })
  const page=await context.newPage()
  await page.goto(url+'#so-do/ma-nguon')
  const folder=page.locator('[data-dir="kernel/"]')
  await folder.locator(':scope > summary').click()
  for(const name of ['I/O Management','TTY Layer','Traps & System Calls'])
    await folder.locator('[data-kernel-group="'+name+'"] > summary').click()
  for(const path of ['kernel/console.c','kernel/trap.c']){
    const link=folder.locator('[data-file="'+path+'"]')
    assert.equal(await link.getAttribute('target'),null)
    assert.equal(await link.getAttribute('title'),path)
    await link.evaluate(el=>el.scrollIntoView({block:'center'}))
    const top=await page.evaluate(()=>window.scrollY)
    await link.tap()
    await page.waitForSelector('#filePage pre.fullSource')
    assert.equal(page.url(),url+'#so-do/ma-nguon/file/'+path)
    assert.equal(context.pages().length,1)
    assert.equal(await page.isVisible('#unitdialog'),false)
    if(path==='kernel/console.c'){
      assert.equal(await page.locator('#filePage .changed').count(),234)
      assert.equal(await page.locator('#filePage .refPath').textContent(),path)
      assert.equal(await page.locator('#filePage .quick').count(),0)
      const code=await page.locator('#filePage pre').boundingBox()
      const nav=await page.locator('header nav').boundingBox()
      const gap=nav.y-code.y-code.height
      assert.ok(gap>=0&&gap<40,'Khoảng trống dưới mã là '+gap+'px')
      await page.locator('.fileTitle a').tap()
    }else await page.goBack()
    await link.waitFor({state:'visible'})
    assert.equal(page.url(),url+'#so-do/ma-nguon')
    assert.equal(await folder.evaluate(el=>el.open),true)
    assert.ok(Math.abs(await page.evaluate(()=>window.scrollY)-top)<2)
  }
})

test('app fullscreen covers the document across tabs and leaves diagram zoom independent',async t=>{
  const page=await browser.newPage(desktopSize)
  t.after(()=>page.close())
  page.setDefaultTimeout(6500)
  await page.setViewportSize({width:960,height:900})
  await page.goto(url)
  await page.click('#appFullscreen')
  await page.waitForFunction(()=>document.fullscreenElement===document.documentElement)
  await page.waitForSelector('#appFullscreen[data-mode="exit"]')
  assert.equal(await page.isVisible('#installApp'),false)
  await page.click('#expand')
  await page.waitForSelector('body.zoom')
  await page.click('#expand')
  for(const tab of ['terms','road','blocks','sim']){
    await page.click('nav [data-page="'+tab+'"]')
    await page.waitForSelector('#'+tab+':not([hidden])')
    assert.ok(await page.evaluate(()=>document.fullscreenElement===document.documentElement))
  }
  await page.click('#appFullscreen')
  await page.waitForSelector('#appFullscreen[data-mode="enter"]')
  assert.ok(await page.evaluate(()=>!document.fullscreenElement))
  await page.click('#appFullscreen')
  await page.waitForSelector('#appFullscreen[data-mode="exit"]')
  await page.evaluate(()=>document.exitFullscreen())
  await page.waitForSelector('#appFullscreen[data-mode="enter"]')
  assert.equal(await page.isVisible('#installApp'),false)
  await page.click('nav [data-page=terms]')
  await page.waitForSelector('#installApp')
})

test('opening a source file keeps app fullscreen and adds no browser tab',async t=>{
  const context=await browser.newContext(desktopSize)
  t.after(()=>context.close())
  const page=await context.newPage()
  page.setDefaultTimeout(6500)
  await page.goto(url+'#so-do/ma-nguon')
  await page.waitForSelector('.sourceTree')
  await page.click('#appFullscreen')
  await page.waitForSelector('#appFullscreen[data-mode="exit"]')
  await page.click('[data-file="Makefile"]')
  await page.waitForSelector('#filePage pre.fullSource')
  assert.equal(context.pages().length,1)
  assert.ok(await page.evaluate(()=>document.fullscreenElement===document.documentElement))
})

test('installed fullscreen, unavailable APIs and rejected requests keep the four tabs usable',async t=>{
  for(const scenario of ['installed','unsupported','denied']){
    const page=await browser.newPage({...desktopSize,viewport:{width:860,height:650}})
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
    if(scenario==='installed')assert.equal(await page.isVisible('#installApp'),false)
    await page.click('#appFullscreen')
    await page.waitForSelector('html.compactToolbar')
    assert.equal(await page.locator('nav [data-page]:visible').count(),4)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await page.click('nav [data-page="road"]')
    await page.waitForSelector('#courseTitle')
    await page.click('#appFullscreen')
    assert.ok(await page.isVisible('#repo'))
    await page.close()
  }
})

test('all nine nodes form a single vertical path across rotations and zoom',async t=>{
  const page=await browser.newPage(devices['iPhone 13'])
  t.after(()=>page.close())
  page.setDefaultTimeout(6000)
  await page.goto(url)
  await page.waitForSelector('#nodes .on')
  await page.evaluate(()=>document.fonts.ready)
  for(const [width,height,side] of [[320,640,0],[380,820,0],[390,844,0],[430,932,0],[667,375,44],[844,390,47],[768,1024,0],[1024,768,0]]){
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
        if(buttons.length!==9)problems.push('count')
        for(const [index,button] of buttons.entries()){
          const box=button.getBoundingClientRect()
          const [icon,name,value]=[...button.children].map(el=>el.getBoundingClientRect())
          if([icon,name,value].some(r=>r.top<box.top-1||r.bottom>box.bottom+1||r.left<box.left-1||r.right>box.right+1)||
             icon.right>name.left||name.right>value.left&&name.bottom>value.top+1)problems.push(button.dataset.index)
          const next=buttons[index+1]
          if(!next)continue
          const wire=button.parentElement.querySelector('.wire').getBoundingClientRect()
          const nextBox=next.getBoundingClientRect()
          const first=document.querySelector('#nodes .wire').getBoundingClientRect()
          if(wire.top<box.bottom||wire.bottom>nextBox.top||wire.height<12||Math.abs(first.x-wire.x)>1||
             wire.left<nextBox.left||wire.right>nextBox.right)problems.push('wire '+button.dataset.index)
          const label=button.parentElement.querySelector('.callLabel,.wakeLabel')?.getBoundingClientRect()
          if(label&&(label.top<box.bottom||label.bottom>nextBox.top||label.left<wire.right))problems.push('label '+button.dataset.index)
        }
        const area=document.querySelector(zoom?'.simulator':'header nav').getBoundingClientRect()
        if(area.left<side-1||area.right>innerWidth-side+1||(zoom&&area.bottom>innerHeight-21))problems.push('insets')
        if(document.documentElement.scrollWidth>innerWidth+1)problems.push('overflow')
        return problems
      },{side,zoom})
      assert.deepEqual(issues,[],width+' zoom='+zoom+' '+issues)
      if(zoom)await page.tap('#expand')
    }
  }
})

test('a narrowing desktop window hands the header over to the floating tab bar and back',async t=>{
  const page=await browser.newPage(desktopSize)
  t.after(()=>page.close())
  page.setDefaultTimeout(6000)
  await page.goto(url)
  await page.waitForSelector('header .brand',{state:'visible'})
  assert.equal(await page.isVisible('header .brand'),true)
  await page.setViewportSize({width:500,height:800})
  await page.waitForSelector('.header-actions',{state:'hidden'})
  const bar=await page.locator('header nav').boundingBox()
  assert.ok(bar.y+bar.height<800 && bar.y>600,'tab bar at '+JSON.stringify(bar))
  await page.setViewportSize({width:1100,height:760})
  await page.waitForSelector('header .brand',{state:'visible'})
})

test('the keyboard is colored as Host, apart from the kernel, and the legend says so',async t=>{
  for(const theme of ['light','dark']){
    for(const width of [1100,320]){
      const page=await browser.newPage({...desktopSize,viewport:{width,height:760}})
      t.after(()=>page.close())
      await page.addInitScript(theme=>localStorage.setItem('hust.tty.theme',theme),theme)
      await page.goto(url)
      await page.waitForSelector('#nodes .on')
      const colors=await page.evaluate(()=>{
        const type=sel=>getComputedStyle(document.querySelector(sel)).getPropertyValue('--type').trim()
        const dot=sel=>getComputedStyle(document.querySelector(sel),'::before').backgroundColor
        const legend=document.querySelector('.legend')
        return {
          names:[...legend.children].map(s=>s.className+':'+s.textContent),
          keyboard:type('#nodes .node'),kernel:type('#nodes .node.os'),
          keyboardDot:getComputedStyle(document.querySelector('#nodes .node.host .value')).color,
          hostDot:dot('.legend .host'),kernelDot:dot('.legend .os'),
          overflow:legend.scrollWidth-legend.clientWidth
        }
      })
      const where=theme+' '+width
      assert.deepEqual(colors.names,['host:Host','hw:Virtual Hardware','os:Kernel Space','us:User Space'],where)
      assert.notEqual(colors.keyboard,colors.kernel,where+' keyboard uses the kernel color')
      assert.equal(colors.keyboardDot,colors.hostDot,where+' keyboard value and Host dot differ')
      assert.notEqual(colors.hostDot,colors.kernelDot,where)
      assert.ok(colors.overflow<=0,where+' legend overflows')
      await page.close()
    }
  }
})

test('input and output share one stage, only wakeup has a dashed shaft, phones follow the echo',async t=>{
  for(const [name,opts] of [['desktop',desktopSize],['phone',devices['iPhone 13']]]){
    const page=await browser.newPage(opts)
    t.after(()=>page.close())
    page.setDefaultTimeout(6000)
    await page.goto(url)
    await page.waitForSelector('#nodes .on')
    assert.equal(await page.locator('#inputRoute,#outputRoute').count(),0,name+' route toggle')
    assert.ok(await page.isVisible('#nodes') && await page.isVisible('#outputPath'),name+' both directions visible')
    const arrows=await page.evaluate(()=>[...document.querySelectorAll('#nodes .wire')].map(w=>{
      const shaft=getComputedStyle(w,'::after')
      return shaft.backgroundImage.includes('repeating-linear-gradient')?'dashed':shaft.clipPath.startsWith('polygon')?'solid':'missing'
    }))
    assert.deepEqual(arrows,[...Array(7).fill('solid'),'dashed'],name)
    // Step to the kernel echo (6b): the output strip must be on screen.
    for(let i=0;i<7;i++)await page.click('#next')
    await page.waitForSelector('#syncNode[aria-pressed="true"]')
    await page.waitForTimeout(700)
    const box=await page.locator('#syncNode').boundingBox()
    const height=page.viewportSize().height
    assert.ok(box.y>=0 && box.y<height-80,name+' output strip at '+JSON.stringify(box))
    await page.close()
  }
})

test('Light/Dark appears only in the glossary and keeps the theme when offline or resized',async t=>{
  const ctx=await browser.newContext(desktopSize)
  t.after(()=>ctx.close())
  ctx.setDefaultTimeout(6500)
  const page=await ctx.newPage()
  const other=await ctx.newPage()
  await page.goto(url)
  await other.goto(url+'#thuat-ngu')
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
  await page.click('[data-page=terms]')
  await page.click('#terms #theme')
  await other.waitForSelector('html[data-theme="dark"] #theme[aria-checked="true"]')
  await ctx.setOffline(true)
  await page.reload()
  await page.waitForSelector('#theme[aria-checked="true"]')
  await page.setViewportSize({width:390,height:844})
  for(const id of ['sim','blocks','terms','road']){
    await page.click('nav [data-page="'+id+'"]')
    await page.waitForSelector('#'+id+' .heading')
    assert.equal(await page.isVisible('#theme'),id==='terms')
    assert.equal(await page.getAttribute('html','data-theme'),'dark')
    assert.equal(await page.locator('#theme').count(),1)
    assert.equal(await page.locator('[data-lang]').count(),0)
  }
  await page.click('#road [data-next]')
  assert.equal(await page.isVisible('#theme'),false)
  await page.setViewportSize({width:1100,height:760})
  await page.click('[data-page=terms]')
  await page.waitForSelector('#terms #theme')
  await page.click('#theme')
  await other.waitForSelector('html[data-theme="light"]')
})

// Serve successive releases on one origin, each with its own cache and HTML integrity hash.
async function publish(version) {
  const read=file=>readFile(new URL('../../dist/'+file,import.meta.url),'utf8')
  let html=(await read('index.html')).replace('<html ',`<html data-release="${version}" `)
  if(version==='legacy')html=html
    .replace(/<aside id="appUpdate"[\s\S]*?<\/aside>/,'')
    .replace('<script defer src="pwa.js"></script>', '<script>navigator.serviceWorker.register("./sw.js")</script>')
  const hash=createHash('sha256').update(html).digest('base64')
  const sw=(await read('sw.js')).replace(/^const VERSION = .+/, 'const VERSION = "' + version + '"')
    .replace(/"index.html":"[^"]+"/,'"index.html":"sha256-'+hash+'"')
  release={'sw.js':sw,'index.html':version==='broken'?'incomplete release':html}
}

test('legacy tabs can update on the next navigation without closing other windows',async t=>{
  const context=await browser.newContext(desktopSize)
  t.after(async()=>{release=null;await context.close()})
  context.setDefaultTimeout(9000)
  await publish('legacy')
  const page=await context.newPage()
  await page.goto(url)
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
  await page.click('#more')
  await page.click('[data-byte="98"]')
  await publish('current')
  await page.evaluate(async()=>{
    window.previousWorker=navigator.serviceWorker.controller
    await (await navigator.serviceWorker.ready).update()
  })
  await page.waitForFunction(()=>navigator.serviceWorker.controller!==window.previousWorker)
  assert.equal(await page.textContent('#keyLetter'),'B')
  assert.equal(await page.getAttribute('html','data-release'),'legacy')
  const next=await context.newPage()
  await next.goto(url)
  await next.waitForSelector('html[data-release="current"]')
  assert.equal(await next.isVisible('#appUpdate'),false)
})

test('a complete update can be deferred or applied offline in just one tab',async t=>{
  const context=await browser.newContext(devices['Pixel 5'])
  t.after(async()=>{release=null;await context.close()})
  context.setDefaultTimeout(9000)
  await publish('first')
  const page=await context.newPage()
  await page.goto(url+'#lo-trinh/1/1')
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
  assert.equal(await page.isVisible('#appUpdate'),false)
  await page.check('#passed')
  await page.tap('[data-page=terms]')
  await page.tap('#theme')
  await page.goBack()
  await page.waitForSelector('#passed:checked')
  const sim=await context.newPage()
  await sim.goto(url)
  await sim.tap('#more')
  await sim.tap('[data-byte="98"]')
  await publish('broken')
  await sim.evaluate(async()=>{
    const reg=await navigator.serviceWorker.ready
    await reg.update()
  })
  await sim.waitForFunction(async()=>!(await navigator.serviceWorker.ready).installing)
  assert.equal(await sim.isVisible('#appUpdate'),false)
  await publish('second')
  await sim.evaluate(()=>window.dispatchEvent(new Event('online')))
  await sim.waitForSelector('#appUpdate')
  await page.waitForSelector('#appUpdate')
  for(const width of [320,390,820,1100]){
    await sim.setViewportSize({width,height:740})
    const box=await sim.locator('#appUpdate').boundingBox()
    const bar=await sim.locator('header nav').boundingBox()
    assert.ok(box.x>=0&&box.x+box.width<=width&&box.y+box.height<=bar.y)
  }
  await sim.tap('#updateLater')
  assert.equal(await sim.isVisible('#appUpdate'),false)
  assert.equal(await sim.textContent('#keyLetter'),'B')
  await page.reload()
  await page.waitForSelector('#appUpdate')
  await context.setOffline(true)
  await page.tap('#updateNow')
  await page.waitForSelector('html[data-release="second"] #passed:checked')
  assert.equal(await page.getAttribute('html','data-theme'),'dark')
  assert.equal(await page.isVisible('#appUpdate'),false)
  assert.equal(await sim.getAttribute('html','data-release'),'first')
  assert.equal(await sim.textContent('#keyLetter'),'B')
  assert.equal(await sim.isVisible('#appUpdate'),false)
})
