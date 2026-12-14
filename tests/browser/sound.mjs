import assert from 'node:assert/strict'
import {test} from 'node:test'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright-core'

test('touch and keyboard share optional cues; navigation and rewinds stay silent',async t=>{
  const executablePath=process.env.CHROME_PATH
  const browser=await chromium.launch(executablePath?{executablePath}:{channel:'chrome'})
  t.after(()=>browser.close())
  const page=await browser.newPage({hasTouch:true,viewport:{width:390,height:844},reducedMotion:'reduce'})
  page.setDefaultTimeout(5000)
  await page.route('http://tty.test/**',route=>{
    const name=new URL(route.request().url()).pathname.slice(1)||'index.html'
    if(!/^[\w-]+\.\w+$/.test(name))return route.abort()
    return route.fulfill({path:fileURLToPath(new URL('../../dist/'+name,import.meta.url))})
  })
  await page.addInitScript(()=>{
    window.audioLog={opened:0,notes:[]}
    window.AudioContext=class {
      constructor(){window.audioLog.opened++;this.state='running';this.time=0}
      get currentTime(){return ++this.time}
      createGain(){
        return {connect(){},disconnect(){},gain:{
          setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}
        }}
      }
      createOscillator(){
        let pitch
        return {connect(){},disconnect(){},frequency:{
          setValueAtTime(hz){pitch=hz},exponentialRampToValueAtTime(){}
        },start(){window.audioLog.notes.push(pitch)},stop(){this.onended()}}
      }
      async close(){this.state='closed'}
    }
  })
  const log=()=>page.evaluate(()=>window.audioLog)
  const jump=k=>page.click('#nodes [data-index="'+k+'"]')
  const sound=page.getByRole('button',{name:'Âm thanh mô phỏng'})
  await page.goto('http://tty.test/')
  await page.waitForSelector('#nodes .on')
  assert.equal(await sound.getAttribute('aria-pressed'),'false')
  await page.tap('[data-byte="97"]')
  await jump(3)
  assert.deepEqual(await log(),{opened:0,notes:[]})
  await sound.tap()
  assert.equal(await sound.getAttribute('aria-pressed'),'true')
  assert.deepEqual(await log(),{opened:1,notes:[]})
  await page.tap('[data-byte="97"]')
  await jump(3)
  await jump(3)
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowRight')
  await jump(8)
  const {notes:[key,irq]}=await log()
  assert.notEqual(key,irq)
  assert.deepEqual((await log()).notes,[key,irq])
  await page.tap('[data-byte="13"]')
  await jump(8)
  await jump(7)
  await jump(8)
  const read=(await log()).notes[3]
  assert.equal(new Set([key,irq,read]).size,3)
  assert.deepEqual((await log()).notes,[key,irq,key,read])

  await page.goto('http://tty.test/#mo-phong/output')
  await page.reload()
  await page.waitForSelector('#nodes [data-index="8"][aria-pressed="true"]')
  assert.equal(await sound.getAttribute('aria-pressed'),'true')
  assert.deepEqual(await log(),{opened:0,notes:[]})
  await page.clock.install({time:new Date('2026-01-01T12:00:00Z')})
  await page.clock.pauseAt(new Date('2026-01-01T12:00:01Z'))
  await page.getByRole('radio',{name:'Raw'}).check()
  await page.selectOption('#speed','4')
  await page.click('#more')
  await page.click('#reset')
  await page.keyboard.type('xy')
  await page.clock.runFor(12000)
  assert.deepEqual((await log()).notes,[key,key,irq,read,irq,read])
  await page.focus('#speed')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Space')
  assert.equal(await sound.getAttribute('aria-pressed'),'false')
  await page.keyboard.press('z')
  assert.equal((await log()).notes.length,6)
})
