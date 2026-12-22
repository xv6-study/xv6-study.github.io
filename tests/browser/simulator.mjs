import assert from 'node:assert/strict'
import {before, after, test} from 'node:test'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright-core'
import {termDiagrams} from '../../dist/term-diagrams.js'

let browser
before(async () => {
  const executablePath = process.env.CHROME_PATH
  browser = await chromium.launch(executablePath ? {executablePath} : {channel:'chrome'})
})
after(async () => browser?.close())

async function openLab(t, hash = '', owner = browser) {
  const page = await owner.newPage()
  t.after(() => page.close())
  page.setDefaultTimeout(4000)
  // Serve the real modules locally without reserving a TCP port.
  await page.context().route('http://tty.test/**', route => {
    const name = new URL(route.request().url()).pathname.slice(1) || 'index.html'
    if (!/^[\w-]+\.\w+$/.test(name)) return route.abort()
    return route.fulfill({path:fileURLToPath(new URL('../../dist/' + name, import.meta.url))})
  })
  await page.goto('http://tty.test/' + hash)
  await page.locator('#nodes .on').waitFor({state:'attached'})
  return page
}

async function sampleKey(page,byte){
  const key=page.locator('[data-byte="'+byte+'"]')
  if(!await key.isVisible())await page.click('#more')
  await key.click()
}

async function resetLab(page){
 if(!await page.locator('#reset').isVisible())await page.click('#more')
 await page.click('#reset')
}

const finish = page => page.click('#nodes [data-index="8"]')
async function enterAndRead(page) {
  await sampleKey(page,13)
  await finish(page)
  await page.click('#openHistory')
  return page.locator('.history code').allTextContents()
}

test('navigation to step 1 does not submit the preview', async t => {
  const page = await openLab(t, '#lo-trinh/0')
  await page.click('#road a[href="#mo-phong/1"]')
  await page.waitForSelector('#sim')
  await page.keyboard.press('b')
  await finish(page)
  assert.deepEqual(await enterAndRead(page), ['b\\n'])
})

test('left at the first step leaves the initial key untouched', async t => {
  const page = await openLab(t)
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('b')
  await finish(page)
  assert.equal(await page.textContent('#screen'), 'b')
})

test('on-screen Enter keeps a physical key paused at step 1', async t => {
  const page = await openLab(t)
  await page.keyboard.press('x')
  await page.click('#play')
  assert.equal(await page.getAttribute('#nodes .on button', 'data-index'), '1')
  assert.deepEqual(await enterAndRead(page), ['x\\n'])
})

test('manual advance keeps the last queued byte exactly once', async t => {
  const page = await openLab(t)
  await page.keyboard.type('xy')
  await finish(page)
  await page.click('#next')
  assert.deepEqual(await enterAndRead(page), ['xy\\n'])
})

test('Back closes simulation dialogs before returning to the roadmap', async t => {
  const page = await openLab(t, '#lo-trinh')
  for (const id of ['openBuffer', 'openTTY', 'scope']) {
    await page.click('[data-page="sim"]')
    await page.click('#' + id)
    await page.waitForSelector('#modal[open]')
    await page.goBack()
    await page.waitForSelector('#road')
    assert.equal(await page.locator('#modal').isVisible(), false, id)
  }
})

test('queueing a key keeps the selected source and its GitHub link', async t => {
  const page = await openLab(t)
  await page.keyboard.type('ab')
  await page.click('#play')
  await page.click('#source')
  await page.selectOption('#file', '1')
  const link = await page.getAttribute('#openSource', 'href')
  await sampleKey(page,99)
  assert.equal(await page.inputValue('#file'), '1')
  assert.equal(await page.getAttribute('#openSource', 'href'), link)
  await page.click('#explain')
  await page.click('#source')
  assert.equal(await page.inputValue('#file'), '1')
  await page.click('#next')
  assert.match(await page.getAttribute('#openSource', 'href'), /uart\.c#L25-L29$/)
})

test('glossary opens registers on demand and searches their names', async t => {
  const page = await openLab(t)
  assert.equal(await page.locator('nav [data-page="registers"]').count(), 0)
  await page.click('nav [data-page="terms"]')
  await page.waitForSelector('#registerPanel > summary')
  assert.equal(await page.locator('#registerPanel[open]').count(), 0)
  await page.fill('#search', 'SEPC')
  await page.click('#registerPanel > summary')
  await page.waitForSelector('#regInspector h2')
  assert.equal(await page.textContent('#regInspector h2'), 'sepc')
  await page.selectOption('#regMode','raw')
  await page.click('#theme')
  assert.equal(await page.inputValue('#regMode'), 'raw')
  assert.equal(await page.textContent('#regInspector h2'), 'sepc')
  assert.equal(await page.inputValue('#search'), 'SEPC')
  await page.click('#registerPanel > summary')
  await page.waitForURL('**/#thuat-ngu')
  await page.fill('#search', 'xyz123')
  assert.ok(await page.isVisible('#empty'))
  await page.click('[data-page="sim"]')
  await page.evaluate(()=>location.hash='thanh-ghi/gpr/a7')
  await page.waitForSelector('#regInspector h2')
  assert.equal(await page.textContent('#regInspector h2'), 'a7')
  assert.equal(await page.inputValue('#search'), '')
})

test('old register links open the glossary with the requested row on mobile', async t => {
  const page = await openLab(t,'#thanh-ghi/3')
  await page.setViewportSize({width:360,height:780})
  assert.equal(await page.getAttribute('nav [aria-current]', 'data-page'), 'terms')
  assert.equal(await page.textContent('#regInspector h2'), 'PLIC_PENDING')
  await page.click('[data-group="csr"]')
  await page.click('#regList button:has-text("sepc")')
  await page.reload()
  assert.equal(await page.textContent('#regInspector h2'), 'sepc')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.click('nav [data-page="terms"]')
  await page.waitForSelector('#registerPanel:not([open])')
})

test('input modes fit a phone and support keyboard navigation without stepping the simulator',async t=>{
  const page=await openLab(t)
  const modes=page.getByRole('radiogroup',{name:'Terminal Modes'})
  assert.deepEqual(await modes.locator('span').allTextContents(),['Cooked','Raw','No-Echo'])
  for(const width of [320,360,390,768]){
    await page.setViewportSize({width,height:800})
    const row=await modes.boundingBox()
    const label=await page.locator('.mode > span').boundingBox()
    assert.ok(row.x>=label.x+label.width && row.x+row.width<=width)
    assert.ok(Math.abs(row.y+row.height/2-label.y-label.height/2)<1)
  }
  await modes.getByRole('radio',{name:'Cooked'}).focus()
  for(const name of ['Raw','No-Echo','Cooked']){
    await page.keyboard.press('ArrowRight')
    assert.ok(await modes.getByRole('radio',{name}).isChecked())
    assert.equal(await page.textContent('#notice'),'Phiên mới · '+name)
    assert.equal(await page.getAttribute('#outputPath','data-stage'),'1')
  }
  await modes.getByRole('radio',{name:'Raw'}).click()
  await page.keyboard.press('b')
  assert.equal(await page.textContent('#keyLetter'),'B')
  await finish(page)
  assert.equal(await page.textContent('#appData'),'b')
})

test('opening Registers from the glossary preserves the live byte and mode', async t => {
  const page = await openLab(t)
  await page.getByRole('radio',{name:'Raw'}).check()
  await sampleKey(page,98)
  await page.click('#nodes [data-index="2"]')
  await page.click('nav [data-page="terms"]')
  await page.click('#registerPanel > summary')
  await page.waitForSelector('#regInspector h2')
  assert.equal(await page.textContent('#regInspector h2'), 'RHR')
  assert.equal(await page.textContent('#regByte'), '0x62')
  assert.equal(await page.inputValue('#regMode'), 'raw')
  await page.selectOption('#regFile','1')
  await page.selectOption('#regKey','97')
  assert.equal(await page.inputValue('#regFile'), '1')
  await page.click('#regNext')
  await page.click('#registerPanel > summary')
  await page.waitForURL('**/#thuat-ngu')
  await page.click('#registerPanel > summary')
  await page.waitForURL('**/#thanh-ghi/plic/plic_pending')
  await page.click('.regnote a')
  await page.waitForSelector('#sim')
  assert.equal(await page.getAttribute('#nodes .on button','data-index'), '2')
  assert.equal(await page.getAttribute('[data-byte="98"]','aria-pressed'), 'true')
})

test('automatic playback drains input once and reset restores the preview', async t => {
  const page = await openLab(t)
  await page.clock.install()
  await page.keyboard.type('ab')
  await page.keyboard.press('Enter')
  await page.clock.runFor(59000)
  await page.click('#openHistory')
  assert.deepEqual(await page.locator('.history code').allTextContents(), ['ab\\n'])
  await page.click('#close')
  await resetLab(page)
  await page.keyboard.press('x')
  await finish(page)
  assert.deepEqual(await enterAndRead(page), ['x\\n'])
})

test('Vietnamese UI keeps technical names and bilingual glossary search', async t => {
  const page = await openLab(t)
  const nav = () => page.locator('nav button').allTextContents()
  const labels = ['Mô phỏng','Sơ đồ khối','Lộ trình','Thuật ngữ']
  assert.deepEqual(await nav(), labels)
  assert.equal(await page.textContent('.memory h2'), 'Input Buffer')
  await page.click('#nodes [data-index="7"]')
  assert.equal(await page.textContent('#nodes .on .name'), 'Input Buffer')
  assert.match(await page.textContent('#detail h2'), /Input Buffer/)
  await page.click('#openBuffer')
  assert.match(await page.textContent('#modtitle'), /^Input Buffer/)
  await page.click('#close')
  await page.click('[data-page="blocks"]')
  await page.click('[data-view="tty"]')
  await page.waitForSelector('[data-unit="input"]')
  assert.equal(await page.textContent('[data-unit="input"] small'), 'Input Buffer')
  assert.equal(await page.textContent('[data-unit="out"] small'), 'Output Buffer')
  await page.click('[data-page="terms"]')
  await page.waitForSelector('#search')
  assert.equal(await page.getAttribute('#terms','lang'), 'vi')
  for(const q of ['bo dem dau vao','Input Buffer','Ring Buffer']){
    await page.fill('#search',q)
    assert.ok(await page.isVisible('summary:has-text("Input Buffer")'))
  }
  await page.fill('#search','thanh ghi')
  assert.ok(await page.isVisible('#registerPanel'))
  await page.evaluate(()=>localStorage.setItem('hust.tty.language','en'))
  await page.reload()
  await page.waitForSelector('#search')
  assert.equal(await page.locator('[data-lang],.languages').count(),0)
  assert.equal(await page.getAttribute('#terms','lang'), 'vi')
  assert.equal(await page.textContent('#terms h1'),'Thuật ngữ')
  assert.deepEqual(await nav(), labels)
  assert.equal(await page.getAttribute('#blocks','lang'), 'vi')
  assert.equal(await page.textContent('#blocks h1'),'Sơ đồ khối')
})

test('glossary diagram controls update independently and preserve state when the theme changes', async t => {
  const page = await openLab(t)
  await page.keyboard.press('x')
  await finish(page)
  await page.click('[data-page="terms"]')
  await page.waitForSelector('#terms')
  const diagramIds = await page.locator('#terms .term-diagram').evaluateAll(nodes => nodes.map(el => el.dataset.diagram))
  assert.deepEqual(diagramIds.sort(), Object.keys(termDiagrams('vi')).sort())
  const figure = id => page.locator('[data-diagram="'+id+'"]')
  const expand = id => page.locator('details:has([data-diagram="'+id+'"]) > summary').click()
  const choose = (id,i) => figure(id).locator('button').nth(i).click()
  await expand('buffer')
  const ring = figure('buffer')
  assert.deepEqual(await ring.locator('.editing b').allTextContents(), ['a','b'])
  await choose('buffer',1)
  assert.deepEqual(await ring.locator('.ready b').allTextContents(), ['a','b','\\n'])
  assert.deepEqual(await ring.locator('.ready span').allTextContents(), ['[126]','[127]','[0]'])
  await expand('irq')
  await choose('irq',1)
  assert.match(await figure('irq').textContent(),/uartgetc/)
  await page.click('#theme')
  assert.equal(await ring.getAttribute('data-stage'),'1')
  assert.equal(await figure('irq').getAttribute('data-stage'),'1')
  await choose('buffer',2)
  assert.equal(await ring.locator('.empty').count(),6)
  await page.locator('details:has([data-diagram="buffer"]) .term-links a[href^="#so-do"]').click()
  await page.waitForSelector('#blocks')
  assert.equal(await page.getAttribute('[data-unit="input"]','aria-pressed'),'true')
  await page.click('[data-page="sim"]')
  await page.waitForSelector('#sim')
  assert.equal(await page.textContent('#screen'),'x')
})

test('all glossary examples fit narrow screens in both themes', async t => {
  const page = await openLab(t, '#thuat-ngu')
  await page.setViewportSize({width:320,height:680})
  for(const theme of ['light','dark']){
    if(theme==='dark')await page.click('#theme')
    assert.equal(await page.getAttribute('html','data-theme'),theme)
    const issues=await page.evaluate(()=>{
      const issues=[]
      for(const f of document.querySelectorAll('.term-diagram')){
        f.closest('details').open=true
        for(const button of f.querySelectorAll('button')){
          button.click()
          if(button.getAttribute('aria-pressed')!=='true'||f.scrollWidth>f.clientWidth+1||
            !f.querySelector('.td-note')?.textContent.trim())issues.push([f.dataset.diagram,button.textContent])
        }
      }
      return issues
    })
    assert.deepEqual(issues,[])
  }
})

test('step, arrow and speed use one pausable clock', async t => {
  const page=await openLab(t)
  await page.clock.install({time:new Date('2026-01-01T12:00:00Z')})
  await page.clock.pauseAt(new Date('2026-01-01T12:00:01Z'))
  const position=()=>page.evaluate(()=>{
    const packet=document.querySelector('.node.on .packet')
    return [+document.querySelector('.node.on button').dataset.index,
      packet.getAnimations()[0]?.currentTime,parseFloat(getComputedStyle(packet).top)]
  })
  assert.deepEqual(await position(),[1,0,0])
  await page.click('#play')
  await page.clock.runFor(800)
  const mid=await position()
  assert.ok(mid[1]>770&&mid[1]<=800&&mid[2]>0)
  await page.click('#play')
  await page.clock.runFor(2500)
  assert.deepEqual(await position(),mid)
  await page.selectOption('#speed','4')
  await page.click('#play')
  await page.clock.runFor(100)
  assert.ok((await position())[2]>mid[2])
  await page.clock.runFor(120)
  assert.equal((await position())[0],2)
  await page.selectOption('#speed','0.5')
  await page.clock.runFor(2000)
  assert.equal((await position())[0],2)
  await page.clock.runFor(1100)
  assert.equal((await position())[0],3)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.click('#next')
  assert.equal(await page.locator('.node.on .packet').evaluate(el=>el.getAnimations().length),0)
})

test('register lookup and MMIO are independent in both themes', async t => {
  const page=await openLab(t,'#thuat-ngu')
  for(const theme of ['light','dark']){
    if(theme==='dark')await page.click('#theme')
    assert.equal(await page.getAttribute('html','data-theme'),theme)
    await page.fill('#search','mmio')
    assert.equal(await page.isVisible('#registerPanel'),false)
    const mmio=page.locator('details:has([data-diagram="mmio"])')
    await mmio.locator('summary').click()
    await mmio.locator('[data-stage-index="1"]').click()
    assert.match(await mmio.innerText(),/THR/)
    await mmio.locator('summary').click()
    await page.fill('#search','thanh ghi')
    assert.equal(await page.innerText('#registerPanel > summary > span'),'Registers')
    await page.click('#registerPanel > summary')
    await page.click('[data-diagram="registers"] [data-stage-index="1"]')
    assert.match(await page.innerText('#registerIntro'),/scause/)
    await page.click('#registerPanel > summary')
  }
})

test('the register diagram clears its sticky heading on mobile and desktop',async t=>{
  const page=await openLab(t,'#thuat-ngu')
  await page.click('#registerPanel > summary')
  for(const width of [320,768,1440]){
    await page.setViewportSize({width,height:800})
    const gap=await page.evaluate(()=>{
      const bounds=selector=>document.querySelector(selector).getBoundingClientRect()
      return bounds('#registerIntro .term-diagram').top-bounds('#registerPanel > summary').bottom
    })
    assert.ok(gap>=12, width+' px viewport, gap '+gap)
  }
})

test('zoom stays accessible after rotation and Escape restores focus',async t=>{
  const page=await openLab(t)
  for(const width of [320,390,1366]){
    await page.setViewportSize({width,height:740})
    await page.click('#expand')
    assert.equal(await page.locator('.inspector').evaluate(e=>e.inert),true)
    await page.setViewportSize({width:700,height:320})
    await page.locator('.simulator').evaluate(el=>el.scrollTop=el.scrollHeight)
    assert.ok((await page.locator('#expand').boundingBox()).y>=0)
    await page.focus('#speed')
    await page.keyboard.press('Escape')
    assert.equal(await page.evaluate(()=>document.activeElement.id),'expand')
    assert.equal(await page.locator('.inspector').evaluate(e=>e.inert),false)
  }
})

test('output connectors fit between the function labels and have a visible shaft',async t=>{
  const page=await openLab(t)
  await page.evaluate(()=>document.fonts.ready)
  for(const width of [320,360,380,390,630,768,1024,1050,1280,1440,1720]){
    await page.setViewportSize({width,height:800})
    const errors=await page.evaluate(()=>{
      const issues=[]
      for(const button of document.querySelectorAll('.lane button')){
        const prev=button.previousElementSibling
        if(button.scrollWidth>button.clientWidth+1)issues.push('overflow '+button.textContent)
        if(!prev.matches('button'))continue
        const a=prev.getBoundingClientRect(),b=button.getBoundingClientRect()
        const arrow=parseFloat(getComputedStyle(button,'::before').height)
        if(a.left!==b.left||arrow<12||Math.abs(b.top-a.bottom-arrow-6)>1)issues.push('arrow '+button.textContent)
      }
      const rect=s=>document.querySelector(s).getBoundingClientRect()
      const tx=rect('#txNode'),term=rect('#displayNode'),drop=rect('.displayLink')
      const center=r=>r.left+r.width/2
      if(document.querySelectorAll('.txLink').length!==2)issues.push('TX count')
      for(const [lane,label] of [['app','từ Application'],['echo','từ Kernel Echo']]){
        const port=document.querySelector('.'+lane+'Input')
        const link=port.querySelector('.txLink').getBoundingClientRect()
        const box=rect('.'+lane+'Lane')
        if(port.textContent!==label||box.bottom>port.getBoundingClientRect().top+1||
           Math.abs(center(link)-center(box))>1||link.height<14||link.bottom>tx.top)issues.push(lane)
      }
      if(Math.abs(center(drop)-center(tx))>1||Math.abs(center(drop)-center(term))>1||
         drop.top<tx.bottom||drop.bottom>term.top||drop.height<12||drop.height>24)issues.push('terminal')
      return issues
    })
    assert.deepEqual(errors,[],width+' '+errors.join(', '))
  }
})

test('input, echo and application share stable controls through the trace',async t=>{
  const page=await openLab(t)
  await page.emulateMedia({reducedMotion:'reduce'})
  for(const width of [1366,1024,768,390,320]){
    await page.setViewportSize({width,height:768})
    const rows=await page.evaluate(()=>{
      const get=id=>document.getElementById(id)
      window.scrollTo(0,0)
      get('reset').click()
      document.querySelector('[data-byte="13"]').click()
      return Array.from({length:17},(_,i)=>{
        if(i)get('next').click()
        if(i===3)get('source').click()
        if(i===7)get('explain').click()
        const board=document.querySelector('.simulator')
        const stage=document.querySelector('.routeStage')
        return [get('play').getBoundingClientRect().top+scrollY,board.scrollWidth-board.clientWidth,
          get('outputPath').dataset.stage,stage.scrollHeight-stage.clientHeight]
      })
    })
    assert.deepEqual(rows.map(r=>r[2]),'1 2 3 4 trap 5 6 tx display 7 8 9 10 11 12 13 14'.split(' '))
    assert.ok(rows.every(([y,w,,h])=>Math.abs(y-rows[0][0])<1&&w<2&&h<2),width+' '+JSON.stringify(rows))
    assert.match(await page.textContent('#screen'),/read\(\) returned 1 bytes/)
  }
})

test('live slots track edits, commit, consumption, wraparound and a full buffer',async t=>{
  const page=await openLab(t)
  const marker=index=>page.textContent('#cells [data-slot="'+index+'"] .markers')
  const key=b=>sampleKey(page,b)
  const slotChange=(i,action)=>page.locator('#cells [data-slot="'+i+'"][data-change="'+action+'"]').count()
  const seven=()=>page.click('#nodes [data-index="7"]')
  await seven()
  assert.equal(await slotChange(0,'write'),1)
  assert.equal(await marker(1),'e')
  await key(127)
  await seven()
  assert.equal(await slotChange(0,'erase'),1)
  assert.equal(await marker(0),'rwe')
  await key(98)
  await seven()
  await key(13)
  await seven()
  assert.equal(await page.locator('#cells .ready').count(),2)
  assert.equal(await marker(2),'we')
  await finish(page)
  assert.equal(await marker(2),'rwe')
  assert.equal(await slotChange(1,'read'),1)
  await page.evaluate(()=>{
    const a=document.querySelector('[data-byte="97"]')
    for(let i=0;i<128;i++)a.click()
    document.querySelector('#nodes [data-index="7"]').click()
  })
  assert.equal(await marker(2),'rwe')
  assert.equal(await page.textContent('#capacity'),'128 / 128 byte')
  await page.click('#openBuffer')
  assert.equal(await page.locator('.full .cell.ready').count(),128)
  await page.click('#close')
  await finish(page)
  assert.equal(await page.textContent('#capacity'),'0 / 128 byte')
})

test('all course diagrams, definitions, annotated source ranges and answers work on a phone',async t=>{
  const page=await openLab(t,'#lo-trinh/0')
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.setViewportSize({width:320,height:640})
  const report=await page.evaluate(()=>{
    const query=s=>document.querySelector('#road '+s)
    const all=s=>[...document.querySelectorAll('#road '+s)]
    const problems=[]
    let excerpts=0, lessons=0, answers=0, diagrams=0
    for(let i=0;i<6;i++){
     query('[data-stage-id="'+i+'"]').click()
     const n=all('[data-lesson]').length
     for(let k=0;k<n;k++){
      query('[data-lesson="'+k+'"]').click()
      lessons++
      if(!query('.readingList b')||query('a[href*="project_theory"]'))problems.push([i,k,'report'])
      if(i===5&&(all('.solution').length!==2||query('.readingList b').textContent!=='tr. 21'))problems.push([i,k,'limits'])
      if(i===0&&!query('.wordList'))problems.push([i,k,'terms'])
      if(i<3&&query('pre'))problems.push([i,k,'premature code'])
      if(query('.term-diagram'))diagrams++
      for(const stage of all('[data-stage-index]')){
        stage.click()
        if(!query('.td-note')?.textContent||query('.term-diagram').scrollWidth>query('.term-diagram').clientWidth+1)problems.push([i,'diagram'])
      }
      for(const word of all('[data-word]')){
        word.click()
        if(!query('dialog[open] p'))problems.push([i,word.textContent])
        query('dialog').close()
      }
      if(i===3){
      const field=query('.courseSelect select')
      for(let j=0;j<field.length;j++){
        field.selectedIndex=j
        field.dispatchEvent(new Event('change'))
        const range=query('.githubline').hash
        const numbers=all('pre em')
        if(!query('.codePurpose').textContent||range!=='#L'+numbers[0].textContent+'-L'+numbers.at(-1).textContent||
          numbers.some(n=>n.clientHeight>n.parentNode.clientHeight+1)||query('pre').textContent.includes('undefined'))problems.push([i,j,range])
        excerpts++
      }
      }
      if(i===4)answers+=all('.solution').length
      for(const solution of all('.solution')){
        if(solution.open||!solution.querySelector('p').textContent)problems.push([i,'answer'])
        solution.querySelector('summary').click()
        if(!solution.open)problems.push([i,'summary'])
      }
      if(document.documentElement.scrollWidth>320)problems.push([i,k,'overflow'])
     }
    }
    return {excerpts,lessons,answers,diagrams,problems}
  })
  assert.deepEqual(errors,[])
  assert.deepEqual(report,{excerpts:32,lessons:36,answers:16,diagrams:12,problems:[]})
})

test('roadmap presets load the correct input, mode and output and leave free input intact',async t=>{
  const {guides}=await import('../../dist/course-data.js')
  const page=await openLab(t)
  await sampleKey(page,98)
  await finish(page)
  for(const [i,guide] of guides.entries()){
    for(const [j,[,mode,,byte,position]] of guide.samples.entries()){
      await page.goto('http://tty.test/#lo-trinh/'+i+'/2')
      await page.click('#road .samples a[href="#mo-phong/bai/'+i+'/'+j+'"]')
      await page.waitForSelector('#returnLesson')
      assert.equal(await page.inputValue('#mode input:checked'),mode)
      assert.equal(await page.getAttribute('#outputPath','data-stage'),String(position))
      if(i===5&&j===0){
        assert.equal(await page.textContent('#cells [data-slot="0"] .cell'),'a')
        await page.click('#ticks [data-index="14"]')
        assert.match(await page.textContent('#screen'),/key 'a' = 97/)
      }
      if(i===1&&j===0)assert.deepEqual(await page.locator('#cells .edited').allTextContents(),['l','s'])
      if(byte===3)assert.equal(await page.textContent('#keyLetter'),'^C')
      if(i===4)assert.ok(await page.isVisible('#outputPath'))
      await page.click('#returnLesson')
      await page.waitForURL('**/#lo-trinh/'+i+'/2')
    }
  }
  await page.click('[data-page="sim"]')
  await page.waitForSelector('#sim')
  assert.equal(await page.textContent('#screen'),'b')
  assert.equal(await page.inputValue('#mode input:checked'),'cooked')
})

test('a local report links to the correct pages across lessons and stays out of saved progress',async t=>{
  const page=await openLab(t,'#lo-trinh/han-che/1')
  await page.locator('.solution summary').first().click()
  await page.setInputFiles('.reading input',{name:'local.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.7')})
  const first=page.locator('.readingList a').first()
  const href=await first.getAttribute('href')
  assert.match(href,/^blob:.*#page=21$/)
  assert.equal(await page.locator('.solution[open]').count(),1)
  await page.check('#passed')
  await page.click('[data-next]')
  assert.equal(await first.getAttribute('href'),href)
  assert.equal(await page.isChecked('#passed'),false)
  await page.goto('http://tty.test/#lo-trinh/thuc-hanh/4')
  await page.waitForSelector('.readingList a[href$="#page=17"]')
  assert.equal(await first.getAttribute('href'),href.replace('page=21','page=17'))
  await page.goto('http://tty.test/#lo-trinh/han-che/1')
  await page.reload()
  await page.waitForSelector('.readingList b')
  assert.equal(await first.count(),0)
  assert.equal(await page.isChecked('#passed'),true)
})

test('six stages restore legacy progress and export a partial course',async t=>{
  const page=await openLab(t)
  await page.evaluate(()=>localStorage.setItem('hust.tty.roadmap.v1',JSON.stringify({done:[true,false,false,false,false,false,false,false],active:1})))
  await page.goto('http://tty.test/?restore#lo-trinh')
  await page.waitForSelector('#passed')
  assert.equal(await page.textContent('.completion b'),'3 / 36 bài')
  assert.equal(await page.locator('[data-stage-id]').count(),6)
  assert.equal(await page.locator('[data-review]').count(),0)
  await page.check('#passed')
  const md=await page.locator('.download').evaluate(async a=>(await fetch(a.href)).text())
  assert.equal(md.match(/^- \[x\]/gm).length,4)
  assert.match(md,/#mo-phong\/bai\/4\/1/)
  await page.reload()
  assert.equal(await page.isChecked('#passed'),true)
  await page.goto('http://tty.test/#lo-trinh/0/3')
  await page.waitForSelector('#answered')
  assert.equal(await page.isChecked('#answered'),true)
  await page.uncheck('#answered')
  await page.reload()
  assert.equal(await page.isChecked('#answered'),false)
  assert.equal(await page.isChecked('#passed'),true)
})

test('mobile stage menu, resume position and simulation return links',async t=>{
  const page=await openLab(t,'#lo-trinh')
  await page.setViewportSize({width:390,height:800})
  await page.click('.menuToggle')
  await page.click('[data-stage-id="2"]')
  await page.waitForURL('**/#lo-trinh/kien-truc/1')
  assert.match(await page.innerText('#courseTitle'),/Đường đi của một phím/)
  for(let i=1;i<=3;i++){
    await page.locator('.samples a').first().click()
    await page.click('#returnLesson')
    await page.waitForURL('**/#lo-trinh/kien-truc/'+i)
    await page.click('[data-next]')
  }
  await page.waitForURL('**/#lo-trinh/ma-nguon/1')
  await page.goto('http://tty.test/?resume#lo-trinh')
  await page.waitForSelector('.lessonBody pre')
  await page.click('[data-back]')
  await page.waitForURL(url=>url.hash==='#lo-trinh/kien-truc/3')
})

test('independent tabs retain both checklist updates',async t=>{
  const context=await browser.newContext()
  t.after(()=>context.close())
  const a=await openLab(t,'#lo-trinh/1',context)
  const b=await openLab(t,'#lo-trinh/2',context)
  await Promise.all([a.check('#passed'),b.check('#passed')])
  await a.waitForFunction(()=>document.querySelector('#road progress').value===2)
  await b.reload()
  assert.equal(await b.locator('#road progress').evaluate(e=>e.value),2)
  await b.click('[data-lesson="0"]')
  assert.equal(await b.isChecked('#passed'),true)
})

test('advancing from a scrolled lesson always exposes the next heading',async t=>{
  const page=await openLab(t,'#lo-trinh/0')
  for(const width of [320,390,790,816,1366]){
    await page.setViewportSize({width,height:640})
    await page.goto('http://tty.test/#lo-trinh/tty/6')
    await page.waitForSelector('[data-stage-id="1"][aria-pressed=true]',{state:'attached'})
    for(let k=0;k<5;k++){
      await page.click('[data-next]')
      const box=await page.locator('#courseTitle').boundingBox()
      assert.ok(box.y>=0&&box.y+box.height<640,JSON.stringify({width,k,box}))
    }
    assert.match(await page.textContent('#courseTitle'),/Interrupt/)
  }
})

test('rounded controls stay aligned across the four views, including reduced motion',async t=>{
  const page=await openLab(t)
  await page.evaluate(()=>document.fonts.ready)
  const radius=selector=>page.locator(selector).first().evaluate(e=>parseFloat(getComputedStyle(e).borderTopLeftRadius))
  const pill=await radius('#theme')
  for(const width of [320,390,768,816,1024,1440]){
    await page.setViewportSize({width,height:820})
    for(const id of ['sim','blocks','road','terms']){
      await page.click('nav [data-page="'+id+'"]')
      await page.waitForSelector('#'+id+' h1')
      assert.equal(await radius('nav [aria-current]'),pill)
      assert.equal(await radius('#'+id+' .box'),20)
      for(const selector of {sim:['#mode','#mode span','.tabbar button','#play','#speed'],
        blocks:['.viewtabs button'],road:['.download','.advance'],terms:['#search']}[id]){
        assert.equal(await radius(selector),pill,selector)
      }
      const overflow=await page.evaluate(()=>[...document.querySelectorAll(
        'html,header .top,nav,nav button,.heading,.viewtabs,.tabbar>*,.controls,.keys'
      )].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1).map(e=>e.className||e.tagName))
      assert.deepEqual(overflow,[],id+' at '+width)
    }
    if(width===768)await page.click('#theme')
  }
  await page.fill('#search','Input Buffer')
  await page.click('#otherTerms summary:has-text("Input Buffer")')
  assert.equal(await radius('#otherTerms details[open] .term-diagram'),16)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.click('nav [data-page="sim"]')
  await page.click('#openHistory')
  assert.equal(await radius('#modal'),24)
  await page.click('#close')
  assert.equal(await radius('.keys button'),12)
  assert.equal(await page.locator('#mode span').first().evaluate(e=>getComputedStyle(e).transitionDuration),'0s')
})

test('source tree groups kernel files by subsystem, keeps lesson links and opens individual User Space files',async t=>{
 const page=await openLab(t)
 await page.setViewportSize({width:320,height:568})
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.goto('http://tty.test/#so-do/ma-nguon')
 const dir=name=>page.locator('[data-dir="'+name+'/"]')
 await dir('kernel').locator(':scope > summary').click()
 const paths=await dir('kernel').locator('[data-file]').evaluateAll(nodes=>nodes.map(b=>b.dataset.file))
 assert.equal(paths.length,48)
 assert(paths.every(p=>/^kernel\/[^/]+$/.test(p)))
 assert(paths.includes('kernel/trap.c')&&paths.includes('kernel/uart.c'))
 assert.equal(await dir('kernel').locator('[data-dir]').count(),0)
 const subsystem=name=>dir('kernel').locator('[data-kernel-group="'+name+'"]')
 assert.equal(await dir('kernel').locator('[data-kernel-group]').count(),13)
 await subsystem('File System').locator('summary').click()
 await subsystem('I/O Management').locator(':scope > summary').click()
 assert.match(await subsystem('File System').locator('.groupNote').innerText(),/sysfile\.c → file\.c/)
 assert.equal(await subsystem('File System').locator('.groupNote a').getAttribute('href'),'#so-do/kien-truc/files')
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await subsystem('TTY Layer').locator('summary').click()
 await dir('kernel').locator(':scope > summary').click()
 await dir('user').locator(':scope > summary').click()
 const rootFile=page.locator('[data-file="Makefile"]')
 assert.equal(await rootFile.evaluate(el=>getComputedStyle(el).borderWidth),'0px')
 const groups=dir('user').locator('[data-user-group]')
 assert.equal(await groups.count(),8)
 assert.equal(await groups.locator('[data-file]').count(),29)
 assert.equal(await dir('user').locator('[data-dir]').count(),0)
 const textGroup=dir('user').locator('[data-user-group="Text Utilities"]')
 await textGroup.locator('summary').click()
 const check=async (reader,path)=>{
   reader.setDefaultTimeout(4000)
   await reader.locator('#filePage pre.fullSource').waitFor()
   assert.equal(await reader.title(),path+' · TTY Lab')
   assert.equal(await reader.textContent('#filePage .refPath'),path)
   assert((await reader.getAttribute('#filePage .githubline','href')).includes('/'+path+'#L'))
   assert.equal(await reader.isVisible('#unitdialog'),false)
   assert.equal(await reader.isVisible('#diagramPage'),false)
   assert(await reader.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 // Files open in the same tab. Going back restores the open folders and scroll.
 const openFile=async (path,inspect,back=()=>page.click('.fileTitle a'))=>{
   const link=page.locator('[data-file="'+path+'"]')
   await link.evaluate(el=>el.scrollIntoView({block:'center'}))
   // The page may still be scrolling, so record the position at the click itself.
   await page.evaluate(()=>document.addEventListener('click',()=>{window.clickedAt=scrollY},{capture:true,once:true}))
   await link.click()
   const top=await page.evaluate(()=>window.clickedAt)
   await check(page,path)
   await inspect?.()
   assert.equal(page.context().pages().length,1)
   await back()
   await link.waitFor({state:'visible'})
   assert.equal(page.url(),'http://tty.test/#so-do/ma-nguon')
   assert.equal(await page.isVisible('#unitdialog'),false)
   assert(Math.abs(await page.evaluate(()=>scrollY)-top)<2)
 }
 const changed=page.locator('#filePage .changed')
 await openFile('user/echo.c',async()=>assert.equal(await page.locator('#filePage :is(.changed,.changeNote)').count(),0))
 assert(await textGroup.evaluate(d=>d.open))
 await dir('kernel').locator(':scope > summary').click()
 await openFile('kernel/termios.h',async()=>assert.equal(await page.locator('#filePage pre > span:not(.changed)').count(),0),()=>page.goBack())
 await openFile('kernel/console.c',async()=>assert.equal(await changed.count(),234))
 await page.setViewportSize({width:1280,height:800})
 await openFile('kernel/console.c')
 await page.goto('http://tty.test/#so-do/ma-nguon/file/user/echo.c')
 await page.reload()
 await check(page,'user/echo.c')
 await page.click('.fileTitle a')
 await page.locator('.sourceTree').waitFor()
 await page.goto('http://tty.test/#so-do/ma-nguon/interrupt')
 await check(page,'kernel/trap.c')
})

test('mobile trap and wakeup labels distinguish editing from waking the reader',async t=>{
 const page=await openLab(t)
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.setViewportSize({width:320,height:700})
 const step=n=>page.locator('#nodes [data-index="'+n+'"]').click()
 const state=async (expected,awake)=>{
  assert.equal(await page.textContent('#nodes [data-index="8"] .value'),expected)
  assert.equal(await page.locator('#nodes .wakeLabel + .wire').evaluate(el=>getComputedStyle(el).opacity==='1'),awake)
 }
 assert.equal(await page.locator('#nodes .node').count(),9)
 assert.deepEqual(await page.locator('#nodes .callLabel').allTextContents(),['trap','uartintr()',"consoleintr('a')"])
 assert.equal(await page.textContent('#nodes .wakeLabel'),'wakeup()')
 await step(7)
 await state('SLEEPING',false)
 await step(8)
 await page.click('[data-byte="13"]')
 await step(6)
 await state('SLEEPING',false)
 await step(7)
 await state('RUNNABLE',true)
 await step(8)
 await state('2 byte',true)
})

test('phone playback follows the current step, keeping inline controls visible when they fit',async t=>{
 const page=await openLab(t)
 await page.emulateMedia({reducedMotion:'reduce'})
 for(const [width,height] of [[320,568],[360,800],[390,844],[430,932],[768,1024]]){
  await page.setViewportSize({width,height})
  const issues=await page.evaluate(()=>{
   const el=s=>document.querySelector(s)
   const rect=s=>el(s).getBoundingClientRect()
   const issues=[]
   const check=()=>{
    const active=rect('.node.on button,.lane [aria-pressed=true],#txNode[aria-pressed=true],#displayNode[aria-pressed=true]')
    const play=rect('#play')
    const controls=rect('.keybar'),nav=rect('nav')
    const fits=controls.bottom-active.top<=nav.top-48
    const reachable=play.bottom<=nav.top&&el('#play').contains(document.elementFromPoint(play.x+8,play.y+15))
    if(active.top<0||active.bottom>Math.min(controls.top,nav.top)||(fits&&!reachable)||
     el('.simulator').scrollWidth>el('.simulator').clientWidth)issues.push(el('#outputPath').dataset.stage)
   }
   scrollTo(0,0)
   el('#tryDemo').click()
   check()
   el('#play').click()
   for(let i=0;i<6;i++){el('#next').click();check()}
   el('#reset').click()
   el('#play').click()
   check()
   el('#play').click()
   return issues
  })
  assert.deepEqual(issues,[],String(width))
 }
})

test('glossary reveals a newly opened diagram and the chosen register on short screens',async t=>{
 const page=await openLab(t,'#thuat-ngu')
 await page.setViewportSize({width:320,height:568})
 await page.emulateMedia({reducedMotion:'reduce'})
 const term=page.locator('#otherTerms details').filter({has:page.locator('summary',{hasText:'Input Buffer'})})
 await term.locator('summary').evaluate(e=>{scrollTo(0,e.getBoundingClientRect().top+scrollY-400);e.click()})
 await page.waitForFunction(()=>document.querySelector('#otherTerms details[open] .td-scene')?.getBoundingClientRect().top<350)
 await page.click('#registerPanel summary')
 await page.click('#regList [data-reg="1"]')
 await page.waitForFunction(()=>{
  const top=document.querySelector('#regInspector').getBoundingClientRect().top
  return top>=document.querySelector('#registerPanel summary').getBoundingClientRect().bottom&&top<240
 })
})

test('mobile output animation uses visible buttons and respects reduced motion', async t=>{
 const page=await openLab(t)
 await page.setViewportSize({width:320,height:568})
 for(const reduce of [false,true]){
  await page.emulateMedia({reducedMotion:reduce?'reduce':'no-preference'})
  const tracks=await page.evaluate(()=>{
   document.querySelector('#tryDemo').click()
   document.querySelector('#play').click()
   return Array.from({length:6},()=>{
    document.querySelector('#next').click()
    const button=document.querySelector('[data-out][aria-pressed=true],#txNode[aria-pressed=true],#displayNode[aria-pressed=true]')
    return button.getAnimations().some(a=>a.constructor.name==='Animation'&&button.offsetHeight>0)
   })
  })
  assert.deepEqual(tracks,Array(6).fill(!reduce))
 }
})

test('the Trap Handler is its own part and calls show the current key',async t=>{
 const page=await openLab(t)
 await page.emulateMedia({reducedMotion:'reduce'})
 const active=()=>page.getAttribute('#nodes .on button','data-index')
 const calls=()=>page.locator('#intrCall,#consCall,#syncCall').allTextContents()
 await page.click('#nodes [data-index="4"]')
 assert.match(await page.textContent('#counter'),/04a/)
 await page.click('#next')
 assert.equal(await active(),'trap')
 assert.match(await page.textContent('#counter'),/04b/)
 assert.match(await page.textContent('#detail'),/devintr\(\)/)
 await page.click('#next')
 assert.equal(await active(),'5')
 await page.click('#prev')
 assert.equal(await active(),'trap')
 await page.click('#prev')
 assert.equal(await active(),'4')
 await page.click('#nodes [data-index="trap"]')
 assert.equal(await active(),'trap')
 assert.deepEqual(await calls(),["consoleintr('a')","consputc('a')","uartputc_sync('a')"])
 await finish(page)
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:800})
  await resetLab(page)
  await finish(page)
  await sampleKey(page,127)
  assert.deepEqual(await calls(),["consoleintr('\\x7f')",'consputc(BACKSPACE)',"uartputc_sync('\\b')"])
  assert.ok(await page.locator('.echoLane button').evaluateAll(all=>all.every(b=>b.scrollWidth<=b.clientWidth)),String(width))
 }
 await finish(page)
 await sampleKey(page,13)
 assert.deepEqual(await calls(),["consoleintr('\\r')","consputc('\\n')","uartputc_sync('\\n')"])
 await page.getByRole('radio',{name:'Raw'}).check()
 assert.deepEqual(await calls(),["consoleintr('a')",'consputc()','uartputc_sync()'])
})

test('Echo branches right from TTY, then only forward arrows animate',async t=>{
 const page=await openLab(t)
 await page.evaluate(()=>document.fonts.ready)
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:800})
  const result=await page.evaluate(()=>{
   const get=s=>document.querySelector(s)
   const rect=s=>get(s).getBoundingClientRect()
   const link=get('#echoLink')
   const track=s=>get(s).getAnimations()[0]?.effect
   get('#reset').click()
   get('#nodes [data-index="6"]').click()
   const stem=rect('#echoLink'),tty=rect('#nodes [data-index="6"]'),lane=rect('.echoLane')
   const forward=link.className==='sending'&&!!track('#echoLink .packet')
   get('#next').click()
   const tx=!!track('.echoInput .txLink .packet')&&!!track('#txChip .tx')&&!!track('.callLink .packet')
   const call=rect('.callLink')
   const order=call.top>=rect('#consNode').bottom&&call.bottom<=rect('#syncNode').top
   get('#next').click()
   const display=rect('.displayLink')
   const output=!!track('.displayLink .packet')&&Math.abs(display.top-rect('#txNode').bottom-3)<1&&
    Math.abs(rect('#displayNode').top-display.bottom-3)<1
   get('#next').click()
   const buffer=track('#nodes .node:has([data-index="6"]) .wire .packet')
   return {
    aligned:stem.left>=tty.right&&stem.right<=lane.left&&stem.width>=12&&
     stem.top>=tty.top&&stem.bottom<=tty.bottom&&Math.abs(lane.top-tty.top)<1,
    forward,tx,output,order,resumed:!!buffer&&!track('.callLink .packet')&&!track('#echoLink .packet')
   }
  })
  assert.deepEqual(result,{aligned:true,forward:true,tx:true,output:true,order:true,resumed:true},String(width))
 }
 await page.emulateMedia({reducedMotion:'reduce'})
 await resetLab(page)
 await page.click('#nodes [data-index="6"]')
 assert.equal(await page.textContent('#echoLabel'),'ECHO on')
 assert.equal(await page.locator('#echoLink .packet').evaluate(el=>el.getAnimations().length),0)
 await resetLab(page)
 await sampleKey(page,127)
 await page.click('#nodes [data-index="6"]')
 assert.equal(await page.textContent('#echoLabel'),'Bỏ qua')
 for(const mode of ['raw','noecho']){
  await page.locator('#mode input[value="'+mode+'"]').check({force:true})
  await page.click('#nodes [data-index="6"]')
  assert.equal(await page.textContent('#echoLabel'),'ECHO off')
  assert.equal(await page.locator('#echoLink .packet').evaluate(el=>el.getAnimations().length),0)
  await page.click('#next')
  assert.equal(await page.getAttribute('#outputPath','data-stage'),'7')
  assert.equal(await page.locator('#outputPath.returning').count(),0)
 }
})

test('play controls are aligned and speed and sound have the same compact size',async t=>{
 const page=await openLab(t)
 for(const width of [320,360,390,430,768,1024,1440]){
  await page.setViewportSize({width,height:800})
  const issues=await page.evaluate(()=>{
   const rect=s=>document.querySelector(s).getBoundingClientRect()
   const center=s=>rect(s).left+rect(s).width/2
   const midY=s=>rect(s).top+rect(s).height/2
   const issues=[]
   if(Math.abs(center('#prev')+center('#next')-2*center('#play'))>1)issues.push('play')
   if(Math.abs(rect('#speed').width-rect('#sound').width)>1||Math.abs(rect('#speed').height-rect('#sound').height)>1)issues.push('tool size')
   if(Math.abs(midY('#play')-midY('#sound'))>1)issues.push('vertical center')
   if(rect('#next').right>rect('#speed').left||rect('#speed').right>rect('#sound').left)issues.push('overlap')
   if(document.querySelector('.controls #reset')||!document.querySelector('#morePanel #reset'))issues.push('reset location')
   return issues
  })
  assert.deepEqual(issues,[],String(width))
 }
 await page.selectOption('#speed','1.5')
 assert.equal(await page.inputValue('#speed'),'1.5')
 await page.click('#play')
 assert.equal(await page.getAttribute('#play','aria-label'),'Tạm dừng')
 await page.click('#play')
 assert.equal(await page.getAttribute('#play','aria-label'),'Tự chạy')
})

test('control key popup follows the active theme even while open',async t=>{
 const page=await openLab(t)
 await page.setViewportSize({width:320,height:568})
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.click('#more')
 for(const theme of ['light','dark','light']){
  const result=await page.evaluate(theme=>{
   window.dispatchEvent(new StorageEvent('storage',{key:'hust.tty.theme',newValue:theme}))
   const panel=document.querySelector('#morePanel')
   const color=(el,property)=>getComputedStyle(el)[property]
   return {
    theme:document.documentElement.dataset.theme,open:!panel.hidden,
    matches:color(panel,'backgroundColor')===color(document.querySelector('.simulator'),'backgroundColor'),
    visible:panel.getBoundingClientRect().bottom<=document.querySelector('nav').getBoundingClientRect().top
   }
  },theme)
  assert.deepEqual(result,{theme,open:true,matches:true,visible:true})
 }
})

test('simulator has two equal tabs and playback controls scroll with the board',async t=>{
 const page=await openLab(t)
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.evaluate(()=>document.fonts.ready)
 assert.deepEqual(await page.locator('#sim .tabbar > *').allTextContents(),['Chi tiết bước','Mã nguồn'])
 assert.equal(await page.locator('#sim a[href^="#thanh-ghi"]').count(),0)
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:568})
  const [detail,code]=await page.locator('.tabbar button').evaluateAll(buttons=>buttons.map(b=>b.getBoundingClientRect().width))
  assert.ok(Math.abs(detail-code)<1,String(width))
  const offset=await page.evaluate(()=>{
   const y=()=>document.querySelector('.controls').getBoundingClientRect().top
   scrollTo(0,0)
   const before=y()
   scrollBy(0,120)
   return before-y()
  })
  assert.equal(offset,120,String(width))
 }
 await page.click('#source')
 await page.waitForSelector('#codeview')
 await page.click('#explain')
 await page.waitForSelector('#detail')
 await page.setViewportSize({width:390,height:568})
 await page.click('#expand')
 assert.equal(await page.locator('.controls').evaluate(el=>getComputedStyle(el).position),'relative')
})

test('sample keys occupy the second row and the popup handles extra controls',async t=>{
 const page=await openLab(t)
 await page.setViewportSize({width:320,height:568})
 await page.emulateMedia({reducedMotion:'reduce'})
 assert.deepEqual(await page.locator('#keys button').evaluateAll(btns=>btns.map(b=>b.dataset.byte||b.id)),['97','98','99','32','127','13','more'])
 await page.focus('#more')
 await page.keyboard.press('Enter')
 await page.keyboard.press('Tab')
 assert.equal(await page.evaluate(()=>document.activeElement.id),'reset')
 await page.keyboard.press('Escape')
 assert.equal(await page.evaluate(()=>document.activeElement.id),'more')
 for(const byte of [98,99,32,127,13,21,23,4,97]){
  await sampleKey(page,byte)
  assert.equal(await page.getAttribute('#more','aria-expanded'),'false')
  assert.equal(await page.locator('[data-byte][aria-pressed=true]').getAttribute('data-byte'),String(byte))
  assert.equal(await page.locator('#more.selected').count(),[21,23,4].includes(byte)?1:0)
 }
})

test('the inline toolbar keeps the demo in the key menu and the explanation in step details',async t=>{
 const page=await openLab(t)
 await page.emulateMedia({reducedMotion:'reduce'})
 assert.equal(await page.locator('#flowNote').count(),0)
 assert.equal(await page.textContent('#nodes [data-index="6"] .name'),'TTY Layer')
 for(const width of [320,360,390,768,1440]){
  await page.setViewportSize({width,height:800})
  assert.equal(await page.locator('.map + .keybar :is(#keys,.controls,#expand)').count(),3)
  assert.equal(await page.locator('#tryDemo').isVisible(),false)
  await sampleKey(page,98)
  assert.match(await page.textContent('#detail'),/0x62/)
  await page.click('#next')
  assert.match(await page.textContent('#announce'),/UART nhận byte/)
  await page.click('#more')
  await page.click('#morePanel #tryDemo')
  assert.equal(await page.locator('#morePanel').isVisible(),false)
  await page.click('#play')
  assert.equal(await page.textContent('#appData'),'abc\\n')
  await resetLab(page)
 }
 await page.getByRole('radio',{name:'Raw'}).check()
 await page.click('#more')
 assert.equal(await page.textContent('#tryDemo'),'Thử phím A')
 await page.click('#tryDemo')
 assert.equal(await page.textContent('#appData'),'a')
})

test('mobile diagram picker is the diagram title and preserves desktop tabs',async t=>{
 const page=await openLab(t,'#so-do/ma-nguon')
 const select=page.locator('#diagramView'), title=page.locator('#mapname')
 assert.equal(await page.locator('.studyhead select').count(),0)
 for(const width of [320,390,768,1021,1440]){
  await page.setViewportSize({width,height:800})
  if(width<=1020){
   const header=await page.locator('.bluehead').boundingBox(), picker=await select.boundingBox()
   const name=await title.boundingBox()
   assert.ok(picker&&picker.x>=header.x&&picker.y>=header.y&&picker.x+picker.width<=width)
   assert.ok(name.x>=picker.x&&name.y>=picker.y&&name.x+name.width<=picker.x+picker.width)
   assert.ok(await select.evaluate(el=>el.closest('.bluehead')===document.querySelector('.bluehead')))
  }else{
   assert.equal(await select.isVisible(),false)
   assert.equal(await page.locator('.viewtabs').isVisible(),true)
  }
  if(width===320)await select.selectOption('kien-truc')
  await page.locator('#mapcontent[data-map=kien-truc]').waitFor()
  assert.equal(await title.textContent(),'Kiến trúc dự án')
 }
 await page.click('[data-view=tty]')
 await page.waitForURL('**/#so-do/tty')
 await page.waitForSelector('[data-view=tty][aria-pressed=true]')
 assert.equal(await select.inputValue(),'tty')
 assert.equal(await title.textContent(),'Bên trong console.c')
})

test('TTY function groups use three coloured columns and stack on phones',async t=>{
 const page=await openLab(t,'#so-do/tty-functions')
 const overview=page.locator('.ttyFunctionOverview'), groups=overview.locator('.functionBranches > section')
 assert.deepEqual(await groups.locator('.fnGroup strong').allTextContents(),['Data Management','Terminal Management','Process Coordination'])
 assert.deepEqual(await groups.locator('.fnItem strong').allTextContents(),[
  'Input/Output','Line Discipline','Terminal Configuration','Multi-TTY','Job Control & Signals','Synchronization'
 ])
 for(const width of [320,390,1021,1440]){
  await page.setViewportSize({width,height:900})
  const [first,second,third]=await Promise.all((await groups.all()).map(group=>group.boundingBox()))
  const root=await overview.locator('.fnRoot').boundingBox()
  const tree=await overview.locator('.functionBranches').boundingBox()
  assert.ok(Math.abs(root.width-tree.width)<1)
  if(width<=390){
   assert.ok(first.y<second.y&&second.y<third.y)
   // Each heading must reach the same vertical rail, including the bottom two.
   assert.ok(await overview.evaluate(el=>{
    const fork=el.querySelector('.functionFork')
    const elbow=getComputedStyle(fork,'::after')
    if(elbow.display==='none'||!parseFloat(elbow.borderLeftWidth))return false
    const rail=fork.getBoundingClientRect().left+parseFloat(elbow.left)
    return [...el.querySelectorAll('.functionBranches > section')].every(group=>{
     const head=group.querySelector('.fnGroup'), arm=getComputedStyle(head,'::before')
     const end=head.getBoundingClientRect().right-head.clientLeft-parseFloat(arm.right)
     const stem=group.nextElementSibling?getComputedStyle(group,'::before'):arm
     return parseFloat(stem.borderLeftWidth)>0 && parseFloat(arm.borderBottomWidth)>0 &&
      Math.abs(end-group.getBoundingClientRect().left)<1 && Math.abs(end-parseFloat(arm.width)-rail)<1
    })
   }))
  }else assert.ok(first.x<second.x&&second.x<third.x&&Math.abs(first.y-third.y)<1)
  assert.ok(await overview.evaluate(el=>el.scrollWidth<=el.clientWidth))
 }
})

test('Kernel deep views remain reachable without a separate top-level tab',async t=>{
 const page=await openLab(t,'#so-do/kien-truc/syscall')
 assert.equal(await page.locator('.viewtabs [data-view="kernel"]').count(),0)
 assert.equal(await page.locator('#diagramView option[value="kernel"]:not([hidden])').count(),0)
 await page.locator('#unitinfo').getByRole('link',{name:'Xem luồng chi tiết Kernel'}).click()
 await page.waitForURL('**/#so-do/kernel/kTrap')
 await page.locator('#mapcontent[data-map=kernel] [data-unit=kTrap][aria-pressed=true]').waitFor()
 assert.equal(await page.locator('#mapcontent').getAttribute('data-map'),'kernel')
 assert.equal(await page.locator('#mapcontent [data-unit=kTrap]').getAttribute('aria-pressed'),'true')
 await page.setViewportSize({width:390,height:844})
 await page.goto('http://tty.test/#so-do/kernel/kUART')
 await page.locator('#unitdialog[open]').waitFor()
 assert.equal(await page.locator('#compactinfo .refPath').textContent(),'kernel/uart.c')
})

test('All Architecture and TTY Functions blocks have seven ordered learning sections',async t=>{
 const page=await openLab(t,'#so-do/kien-truc')
 const expected=['Khái niệm','Mục đích','Ví dụ trực quan','Nguyên lý hoạt động','Thuật ngữ và cấu trúc dữ liệu','Mã nguồn','Mối liên hệ']
 const selector='#mapcontent [data-unit]'
 const detail=page.locator('#unitbody')
 for(const view of ['kien-truc','tty-functions']){
  await page.goto('http://tty.test/#so-do/'+view)
  await page.locator('#mapcontent[data-map="'+view+'"]').waitFor()
  const ids=await page.locator(selector).evaluateAll(nodes=>nodes.map(el=>el.dataset.unit))
  assert.ok(ids.length>=10,view)
  for(const id of ids){
   await page.locator(`#mapcontent [data-unit="${id}"]`).evaluate(el=>el.click())
   assert.deepEqual(await detail.locator('.lessonSection h3').allTextContents(),expected,id)
   assert.ok(await detail.locator('.lessonTerms dt').count()>=1,id)
   assert.match(await detail.locator('.githubline').getAttribute('href'),/#L\d+-L\d+$/,id)
   assert.ok(await detail.locator('.lessonRelations a[href^="#so-do/"]').count()>=1,id)
  }
 }
 await page.goto('http://tty.test/#so-do/kien-truc/process')
 const select=detail.locator('select')
 await select.selectOption({label:'sh.c · L287–299'})
 await detail.locator('pre').getByText(/give the terminal to job/).waitFor()
 assert.match(await detail.locator('pre').textContent(),/tcsetpgrp/)
 await page.goto('http://tty.test/#so-do/tty-functions/lineRules')
 assert.match(await detail.locator('[data-lesson-section="example"]').textContent(),/ttydemo cooked.*abd/)
 assert.match(await detail.locator('[data-lesson-section="source"] pre').textContent(),/echoerase/)
 await detail.locator('.lessonRelations a[href="#so-do/tty-functions/ttyIO"]').click()
 await detail.getByRole('heading',{name:'Quản lý đầu vào và đầu ra',exact:true}).waitFor()
 assert.equal(await detail.locator('h2').textContent(),'Quản lý đầu vào và đầu ra')
 await page.setViewportSize({width:390,height:844})
 await page.locator('#mapcontent [data-unit="lineRules"]').click()
 const dialog=page.locator('#unitdialog[open]')
 assert.deepEqual(await dialog.locator('.lessonSection h3').allTextContents(),expected)
 assert.equal(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true)
 await dialog.locator('.dialog-heading button').click()
 await page.goto('http://tty.test/#so-do/ma-nguon/tty')
 await page.locator('#filePage .refPath').waitFor()
 assert.equal(await page.locator('#filePage .lessonSection').count(),0)
 assert.equal(await page.isVisible('#unitdialog'),false)
})

test('TTY function diagram keeps input and output together without losing code links',async t=>{
 const page=await openLab(t,'#so-do/tty-functions')
 const unit=page.locator('#blocks [data-unit="ttyIO"]')
 assert.equal(await unit.locator('strong').textContent(),'Input/Output')
 assert.equal(await page.locator('#blocks [data-unit="ttyInput"], #blocks [data-unit="ttyOutput"]').count(),0)
 await unit.click()
 assert.equal(await page.locator('#unitinfo h2').textContent(),'Quản lý đầu vào và đầu ra')
 const detail=page.locator('#unitinfo')
 assert.match(await detail.locator('pre').textContent(),/either_copyout/)
 await detail.locator('select').selectOption('1')
 assert.match(await detail.locator('pre').textContent(),/uartwrite/)
 for(const target of ['input','writer'])assert.equal(await detail.locator(`a[href="#so-do/tty/${target}"]`).count(),1)
 await page.goto('http://tty.test/#so-do/tty-functions/ttyOutput')
 await unit.and(page.locator('[aria-pressed="true"]')).waitFor()
 await page.setViewportSize({width:390,height:844})
 await unit.click()
 assert.equal(await page.locator('#unitdialog[open] .sourceNote summary').textContent(),'Quản lý đầu vào và đầu ra')
})

test('TTY input mini-diagram opens the four source slices in data-flow order',async t=>{
 const page=await openLab(t,'#so-do/tty-functions/ttyIO')
 const detail=page.locator('#unitinfo'), figure=detail.locator('.ttyInputFlow')
 assert.deepEqual(await figure.locator('button code').allTextContents(),['uartintr()','consoleintr()','struct tty','consoleread()'])
 assert.match(await figure.textContent(),/dữ liệu, không phải hàm/)
 for(const [i,file,line,fragment] of [
  [0,'kernel/uart.c',148,'consoleintr'],
  [1,'kernel/console.c',353,'wakeup'],
  [2,'kernel/console.c',38,'INPUT_BUF_SIZE'],
  [3,'kernel/console.c',169,'either_copyout']
 ]){
  const button=figure.locator('button').nth(i)
  await button.click()
  assert.equal(await button.getAttribute('aria-pressed'),'true')
  assert.equal(await detail.locator('.refPath').textContent(),file)
  assert.equal(await detail.locator('pre em').first().textContent(),String(line))
  assert.ok((await detail.locator('pre').textContent()).includes(fragment))
 }
 await detail.locator('select').selectOption('1')
 assert.equal(await figure.locator('[aria-pressed=true]').count(),0)
 await page.setViewportSize({width:390,height:844})
 await page.locator('#blocks [data-unit=ttyIO]').click()
 const modal=page.locator('#unitdialog[open]')
 await modal.getByRole('button',{name:/uartintr/}).click()
 assert.equal(await modal.locator('pre em').first().textContent(),'148')
 assert.equal(await modal.locator('.ttyInputFlow').evaluate(el=>el.scrollWidth<=el.clientWidth),true)
})

test('Architecture groups TTY and its drivers without moving hardware PLIC',async t=>{
 const page=await openLab(t,'#so-do/kien-truc')
 const group=page.locator('#blocks .architectureIO')
 const file=page.locator('#blocks [data-unit="files"]')
 await group.waitFor()
 assert.equal(await group.locator('.gtitle h3').textContent(),'I/O Management')
 assert.deepEqual(await group.locator('[data-unit]').evaluateAll(nodes=>nodes.map(node=>node.dataset.unit)),['tty','drivers'])
 assert.equal(await file.locator('strong').textContent(),'File System')
 assert.equal(await group.locator('[data-unit="files"],[data-unit="plic"],[data-unit="syscall"]').count(),0)
 assert.equal(await page.locator('#blocks [data-unit="plic"]').evaluate(node=>node.closest('.cluster').querySelector('.gtitle h3').textContent),'Hardware')
 assert.equal(await page.locator('#blocks [data-unit="syscall"]').evaluate(node=>node.closest('.cluster').querySelector('.gtitle h3').textContent),'Kernel Space')
 for(const width of [320,390,768,1440]){
  await page.setViewportSize({width,height:900})
  const frame=await group.boundingBox()
  assert.ok(frame.x>=0&&frame.x+frame.width<=width)
  for(const unit of await group.locator('[data-unit]').all()){
   const box=await unit.boundingBox()
   assert.ok(box.x>=frame.x&&box.x+box.width<=frame.x+frame.width)
  }
 }
 await group.locator('[data-unit="tty"]').click()
 await page.waitForSelector('#unitinfo h2')
 assert.equal(await page.textContent('#unitinfo h2'),'TTY Layer')
})

test('Architecture separates firmware and xv6 startup and labels each privilege mode',async t=>{
 const page=await openLab(t,'#so-do/kien-truc')
 const stages=page.locator('#blocks .architectureBootStage')
 await stages.first().waitFor()
 // The entrance animation translates the diagram; measure only after it settles.
 await page.locator('#blocks').evaluate(async el=>{
  await document.fonts.ready
  const finite=el.getAnimations({subtree:true}).filter(a=>a.effect.getComputedTiming().endTime<Infinity)
  await Promise.allSettled(finite.map(a=>a.finished))
 })
 const core=page.locator('#blocks [data-unit="core"]')
 assert.equal(await core.evaluate(el=>el.closest('.cluster').querySelector('.gtitle h3').textContent),'Kernel Space')
 assert.equal(await core.evaluate(el=>el.closest('.cluster').querySelector('.gtitle>span').textContent),'S-mode')
 const frame=page.locator('#blocks .architectureBootFrame')
 const arm=page.locator('#blocks .architectureBootCap')
 const exit=page.locator('#blocks .architectureBootExit')
 assert.equal(await arm.locator('.architectureBootTitle').textContent(),'Chỉ lúc khởi động')
 assert.equal(await frame.locator('.architectureBootMachine > .architectureMode').textContent(),'M-mode')
 assert.equal(await arm.locator('.architectureBootSupervisor > .architectureMode').textContent(),'S-mode')
 assert.equal(await frame.locator('.architectureBootStage').count(),2)
 assert.equal(await frame.locator('.direct, .architectureMret, [data-unit="core"]').count(),0)
 assert.deepEqual(await stages.evaluateAll(nodes=>nodes.map(node=>node.dataset.unit)),['firmware','boot'])
 assert.match(await stages.nth(1).locator('.architectureFileNames').textContent(),/entry\.S.*start\.c/)
 assert.deepEqual(await stages.locator('strong').allTextContents(),['Firmware (QEMU Boot ROM)','Mã khởi động kernel'])
 const mret=page.locator('#blocks .architectureMret .arrow.up')
 assert.equal(await exit.evaluate(el=>getComputedStyle(el,'::before').content),'none')
 const supervisor=arm.locator('.architectureBootSupervisor'), machine=frame.locator('.architectureBootMachine')
 for(const zone of [supervisor,machine]){
  assert.equal(await zone.evaluate(el=>getComputedStyle(el).borderTopStyle),'solid')
  assert.equal(await zone.locator('.architectureMode').evaluate(el=>getComputedStyle(el).writingMode),'horizontal-tb')
 }
 for(const width of [320,390,768,1021,1440]){
  await page.setViewportSize({width,height:900})
  const border=await frame.boundingBox(), cap=await arm.boundingBox(), join=await exit.boundingBox()
  const badge=await frame.locator('.architectureBootMachine > .architectureMode').boundingBox()
  const heading=await arm.locator('.architectureBootTitle').boundingBox()
  const runtime=await page.locator('#blocks .bootrow .direct').boundingBox()
  const right=r=>r.x+r.width, bottom=r=>r.y+r.height
  assert.ok(right(runtime)<=border.x && right(border)<=width)
  // Both halves of the boot outline meet at the kernel boundary.
  for(const part of [cap,join]){
   assert.ok(Math.abs(part.x-border.x)<1 && Math.abs(right(part)-right(border))<1)
  }
  assert.ok(Math.abs(bottom(cap)-join.y)<1 && Math.abs(bottom(join)-border.y)<1)
  const sZone=await supervisor.boundingBox(), mZone=await machine.boundingBox()
  assert.ok(heading.x>=cap.x && bottom(heading)<=sZone.y)
  assert.ok(bottom(cap)-bottom(sZone)>=4, "S-mode card must clear the Kernel Space border")
  assert.ok(badge.y>=mZone.y && bottom(badge)<bottom(mZone))
  assert.ok(Math.abs(sZone.x-mZone.x)<1 && Math.abs(right(sZone)-right(mZone))<1)
  for(const part of await frame.locator('.architectureBootStage, .architectureBootArrow').all()){
   const box=await part.boundingBox()
   assert.ok(box.x>=mZone.x && right(box)<=right(mZone))
   assert.ok(box.y>=bottom(badge) && bottom(box)<=bottom(mZone))
  }
  const target=await core.boundingBox(), arrow=await mret.boundingBox(), startup=await stages.nth(1).boundingBox()
  const x=arrow.x+arrow.width/2
  assert.ok(target.y+target.height<=arrow.y && arrow.y+arrow.height<=border.y)
  assert.ok(Math.abs(x-target.x-target.width/2)<1, JSON.stringify({width, target, arrow, badge, join, cap}))
  assert.ok(target.x>=sZone.x && right(target)<=right(sZone) && target.y>=sZone.y && bottom(target)<=bottom(sZone))
  assert.ok(x>target.x && x<target.x+target.width && x>startup.x && x<startup.x+startup.width)
  assert.equal(await mret.evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).d),-1)
  const shared=await page.locator('#blocks .architectureShared').boundingBox()
  assert.ok(bottom(shared)<=cap.y && shared.width>cap.width)
  assert.ok(await page.locator('#blocks .architectureSharedNotes').evaluate(el=>{
   const outer=el.getBoundingClientRect(), rows=new Map()
   for(const item of el.children){
    const rect=item.getBoundingClientRect(), y=Math.round(rect.top)
    const [left,right]=rows.get(y)??[Infinity,-Infinity]
    rows.set(y,[Math.min(left,rect.left),Math.max(right,rect.right)])
   }
   return Array.from(rows.values(),([left,right])=>Math.abs((right+left)/2-(outer.left+outer.right)/2)).every(delta=>delta<2)
  }))

  for(const role of await page.locator('#blocks .sessionRole').all()){
   assert.ok(await role.evaluate(el=>{
    const box=el.getBoundingClientRect(), parts=Array.from(el.children,c=>c.getBoundingClientRect())
    const center=(Math.min(...parts.map(r=>r.left))+Math.max(...parts.map(r=>r.right)))/2
    return Math.abs(center-box.x-box.width/2)<1 && el.scrollWidth<=el.clientWidth+1
   }))
  }
 }
 await core.click()
 await page.waitForSelector('#unitinfo h2')
 assert.equal(await page.textContent('#unitinfo h2'),'Khởi tạo và tài nguyên')
 assert.match(await page.textContent('#unitinfo'),/main\(\)/)
})

test('Architecture fits details within the viewport and gives code the remaining space',async t=>{
 const page=await openLab(t,'#so-do/kien-truc')
 const diagram=page.locator('.blueprints'), panel=page.locator('#unitinfo'), body=panel.locator('#unitbody')
 const unit=id=>diagram.locator('[data-unit="'+id+'"]')
 await unit('firmware').waitFor()
 await page.evaluate(()=>document.fonts.ready)
 for(const width of [1021,1280,1600]){
  await page.setViewportSize({width,height:600})
  const height=(await diagram.boundingBox()).height
  for(const id of ['firmware','core']){
   await unit(id).click()
   const left=await diagram.boundingBox(), right=await panel.boundingBox()
   assert.equal(left.height,height)
   assert.equal(right.height,568)
   assert.ok(right.y>=0 && right.y+right.height<=600, JSON.stringify({width,id,left,right}))
   assert.equal(await panel.evaluate(el=>getComputedStyle(el).position),'sticky')
   const title=await body.locator('h2').boundingBox()
   assert.ok(title.y>=0 && title.y+title.height<=600)
  }
  await body.locator('select').selectOption('1')
  assert.equal(await body.locator('.refPath').textContent(),'kernel/vm.c')
  assert.equal((await panel.boundingBox()).height,568)
  const layout=await body.evaluate(el=>{
   const code=el.querySelector('pre'), footer=el.lastElementChild
   return {bodyHeight:el.clientHeight, panelHeight:el.parentElement.clientHeight, maxCode:getComputedStyle(code).maxHeight,
    codeHeight:code.clientHeight, bottomGap:el.getBoundingClientRect().bottom-footer.getBoundingClientRect().bottom,
    paddingBottom:parseFloat(getComputedStyle(el).paddingBottom)}
  })
  assert.equal(layout.bodyHeight,layout.panelHeight)
  assert.equal(layout.maxCode,'none')
  assert.ok(layout.codeHeight>=96 && layout.bottomGap<=layout.paddingBottom+1)
 }
 await page.setViewportSize({width:1280,height:450})
 await unit('uart').click()
 assert.ok(await body.evaluate(el=>{el.scrollTop=el.scrollHeight;return el.scrollTop>0}))
 await unit('boot').click()
 assert.equal(await body.evaluate(el=>el.scrollTop),0)
 assert.equal(await body.locator('.refPath').textContent(),'kernel/entry.S')
 await page.goto('http://tty.test/#so-do/ma-nguon')
 await page.waitForSelector('.sourceTree')
 assert.equal(await panel.evaluate(el=>getComputedStyle(el).position),'sticky')
 for(const width of [1020,390]){
  await page.setViewportSize({width,height:844})
  await page.goto('http://tty.test/#so-do/kien-truc')
  await unit('core').click()
  assert.equal(await panel.isVisible(),false)
  assert.equal(await page.isVisible('#unitdialog'),true)
  assert.equal(await page.textContent('#compactinfo .refPath'),'kernel/main.c')
  await page.click('#unitdialog .dialog-heading button')
 }
})

// Reload is a state restore, not a fresh request to inspect the block.
test('mobile diagram reload keeps File System selected without reopening details',async t=>{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 t.after(()=>context.close())
 const page=await openLab(t,'#so-do/kien-truc/files',context)
 const dialog=page.locator('#unitdialog')
 await dialog.waitFor({state:'visible'})
 await dialog.getByRole('button',{name:'Đóng chi tiết'}).click()
 await page.reload()
 const file=page.locator('#mapcontent [data-unit="files"]')
 await file.waitFor({state:'visible'})
 assert.equal(await file.getAttribute('aria-pressed'),'true')
 assert.equal(await dialog.isVisible(),false)
 assert.match(page.url(),/#so-do\/kien-truc\/files$/)
 await file.click()
 await dialog.waitFor({state:'visible'})
})

test('the source tree shows full Files and jumps to ranges without changing Architecture excerpts',async t=>{
 const page=await openLab(t,'#so-do/ma-nguon/tty')
 const pre=page.locator('#filePage pre.fullSource')
 await pre.waitFor()
 assert.equal(await pre.locator(':scope > span').count(),393)
 const changed=pre.locator('.changed')
 assert.equal(await changed.count(),234)
 assert.doesNotMatch(await pre.textContent(),/erase the last output|send one character|Print process list/)
 assert.equal(await pre.locator('span:nth-child(19)').isVisible(),false)
 assert.equal(await pre.locator('span:nth-child(25) em').textContent(),'25')
 assert.equal(await changed.first().locator('em').textContent(),'13')
 assert.equal(await changed.first().evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(255, 242, 180)')
 assert.equal(await page.locator('#filePage .changeNote button').count(),0)
 assert.equal(await page.locator('#filePage .changeNote').textContent(),'Dòng thêm hoặc sửa so với xv6 gốc')
 const link=page.locator('#filePage .githubline')
 assert.match(await link.getAttribute('href'),/console\.c#L1-L393$/)
 const range=page.locator('#filePage .source-head select')
 await range.selectOption('1')
 const hits=pre.locator('.hit em')
 assert.equal(await hits.first().textContent(),'285')
 assert.equal(await pre.locator('.changed.hit').count(),14)
 assert.equal(await hits.last().textContent(),'303')
 assert.ok(await pre.evaluate(e=>e.scrollTop>0))
 assert.match(await link.getAttribute('href'),/console\.c#L285-L303$/)
 await range.selectOption('all')
 assert.equal(await pre.evaluate(e=>e.scrollTop),0)
 assert.equal(await hits.count(),0)
 assert.equal(await changed.count(),234)
 await page.goto('http://tty.test/#so-do/kien-truc/tty')
 await page.waitForSelector('#mapcontent[data-map="kien-truc"]')
 assert.equal(await pre.count(),0)
 assert.equal(await page.locator('#unitinfo pre > span').count(),26)
})

test('a failed source pack leaves a usable excerpt and can be retried',async t=>{
 const page=await openLab(t)
 await page.route('**/source-pack-*.json',route=>route.abort(),{times:1})
 await page.goto('http://tty.test/#so-do/ma-nguon/file/user/usertests.c')
 const retry=page.locator('#filePage .fileLoad button')
 await retry.waitFor()
 assert.equal(await page.locator('#filePage pre > span').count(),24)
 await retry.click()
 await page.waitForSelector('#filePage pre.fullSource')
 assert.equal(await page.locator('#filePage pre > span').count(),3538)
})

test('playback is above the sample key row at every viewport width',async t=>{
 const page=await openLab(t)
 for(const width of [320,360,390,768,1440]){
  await page.setViewportSize({width,height:720})
  const pos=await page.locator('.keybar').evaluate(el=>{
   const r=child=>child.getBoundingClientRect()
   const controls=r(el.querySelector('.controls')),keys=r(el.querySelector('#keys'))
   const bar=r(el)
   return {ordered:controls.bottom<=keys.top,fit:[...el.querySelectorAll('#keys button, .controls button, #speed')].every(node=>r(node).left>=bar.left-1&&r(node).right<=bar.right+1)}
  })
  assert.deepEqual(pos,{ordered:true,fit:true},String(width))
 }
})
