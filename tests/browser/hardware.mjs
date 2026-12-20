import assert from 'node:assert/strict'
import {test} from 'node:test'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright-core'
import {blocks} from '../../dist/blocks-data.js'
import {blockLessons} from '../../dist/block-lessons.js'
import {base} from '../../dist/learn.js'

test('Hardware groups fit narrow diagrams and preserve all five device details',async t=>{
 const executablePath=process.env.CHROME_PATH
 const browser=await chromium.launch(executablePath?{executablePath}:{channel:'chrome'})
 t.after(()=>browser.close())
 const page=await browser.newPage({reducedMotion:'reduce'})
 page.setDefaultTimeout(4000)
 await page.route('http://tty.test/**',route=>{
  const name=new URL(route.request().url()).pathname.slice(1)||'index.html'
  if(!/^[\w-]+\.\w+$/.test(name))return route.abort()
  return route.fulfill({path:fileURLToPath(new URL('../../dist/'+name,import.meta.url))})
 })
 await page.goto('http://tty.test/#so-do/kien-truc')
 const hardware=page.locator('#mapcontent .architectureHardware')
 await hardware.waitFor()
 await page.evaluate(()=>document.fonts.ready)
 const groups=hardware.locator('[role=group]')
 assert.deepEqual(await groups.locator('h4').allTextContents(),['Processing and Memory','I/O Devices','Interrupt Control'])
 assert.deepEqual(await hardware.locator('strong').allTextContents(),['CPU','RAM','UART0','VirtIO','PLIC'])
 assert.deepEqual(await hardware.locator('small').allTextContents(),['RISC-V','128 MiB','IRQ 10','Đĩa · IRQ 1','Interrupt Controller'])
 for(const width of [320,390,768,1021,1440]){
  await page.setViewportSize({width,height:850})
  const stacked=await hardware.evaluate(el=>el.closest('.blueprints').clientWidth<=620)
  const bounds=await groups.evaluateAll(nodes=>nodes.map(node=>{
   const {left,right,top,bottom}=node.getBoundingClientRect()
   const fits=[node,...node.querySelectorAll('*')].every(el=>
    el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1)
   return {left,right,top,bottom,fits}
  }))
  for(const [i,b] of bounds.entries()){
   assert.ok(b.left>=0 && b.right<=width && b.fits,JSON.stringify({width,b}))
   if(i)assert.ok(stacked?b.top>bounds[i-1].bottom:b.left>bounds[i-1].right)
  }
  if(width===768||width===1021)continue
  const compact=width<=1020
  const panel=page.locator(compact?'#unitdialog[open] #compactinfo':'#unitbody')
  for(const id of ['cpu','ram','uart','disk','plic']){
   const button=hardware.locator('[data-unit="'+id+'"]')
   await button.click()
   assert.equal(await button.getAttribute('aria-pressed'),'true')
   assert.equal(new URL(page.url()).hash,'#so-do/kien-truc/'+id)
   const {title,refs,related}=blocks[id]
   assert.equal(await panel.locator(compact?'summary':'h2').textContent(),title)
   const concept=panel.locator('[data-lesson-section="concept"] p')
   assert.equal(await concept.textContent(),blockLessons[id].concept.replaceAll('`',''),id)
   const [file,start,end]=refs[0]
   assert.equal(await panel.locator('.githubline').getAttribute('href'),base+file+'#L'+start+'-L'+end)
   if(related){
    assert.equal(await panel.locator('a[href="#mo-phong/'+related+'"]').count(),1)
    assert.equal(await panel.locator('a[href^="#thanh-ghi/"]').count(),1)
   }
   if(compact)await page.click('#unitdialog .bare')
  }
 }
})
