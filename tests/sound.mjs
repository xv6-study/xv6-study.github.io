import assert from 'node:assert/strict'
import {test} from 'node:test'
import {snapshot,blank} from '../dist/model.js'
import {createSounds,stepCue} from '../dist/sound.js'

function fixture(){
  const saved=new Map(),notes=[]
  let opened=0
  const storage=()=>({getItem:key=>saved.get(key),setItem:(key,value)=>saved.set(key,value)})
  const ctx={
    state:'running',currentTime:0,
    async close(){this.state='closed'},
    createOscillator(){
      const note={}
      return {
        frequency:{
          setValueAtTime(hz){note.from=hz},
          exponentialRampToValueAtTime(hz){note.to=hz}
        },
        connect(){},disconnect(){},start(t){note.start=t;notes.push(note)},
        stop(t){note.end=t;this.onended()}
      }
    },
    createGain(){
      return {connect(){},disconnect(){},gain:{
        setValueAtTime(){},exponentialRampToValueAtTime(){},
        linearRampToValueAtTime(peak){assert.ok(peak>0&&peak<=.04)}
      }}
    }
  }
  return {ctx,notes,options:{storage,open(){opened++;return ctx}},get opened(){return opened}}
}

test('silent by default; restoring the setting and playback never unlock audio',async()=>{
  const f=fixture()
  const audio=createSounds(f.options)
  assert.equal(audio.enabled,false)
  await audio.gesture('key')
  assert.equal(f.opened,0)
  audio.toggle()
  assert.equal(f.opened,1)
  const restored=createSounds(f.options)
  assert.equal(restored.enabled,true)
  restored.play('irq')
  assert.equal(f.opened,1)
  assert.deepEqual(f.notes,[])
  await restored.gesture('key')
  restored.play('key')
  f.ctx.currentTime=.1
  restored.play('irq')
  f.ctx.currentTime=.2
  restored.play('read')
  f.ctx.currentTime=.22
  restored.play('key')
  assert.equal(f.notes.length,3)
  assert.equal(new Set(f.notes.map(note=>note.from)).size,3)
  assert.ok(f.notes.every(n=>n.end>n.start&&n.end-n.start<.1))
  restored.toggle()
  assert.equal(f.ctx.state,'closed')
  assert.equal(createSounds(f.options).enabled,false)
})

test('only new visits to PLIC and a nonempty read produce cues',()=>{
  assert.equal(stepCue(2,1,[]),undefined)
  assert.equal(stepCue(3,2,[]),'irq')
  assert.equal(stepCue(3,3,[]),undefined)
  assert.equal(stepCue(3,7,[]),undefined)
  const read=(byte,mode='cooked',prior=blank())=>snapshot(prior,byte,mode,8)
  const pending=read(97)
  for(const empty of [pending,read(4),read(97,'noecho')])
    assert.equal(stepCue(8,7,empty.results),undefined)
  for(const data of [read(97,'raw'),read(13),read(13,'noecho'),read(4,'cooked',pending.s)]){
    assert.equal(stepCue(8,7,data.results),'read')
    assert.equal(stepCue(8,8,data.results),undefined)
    assert.equal(stepCue(9,8,data.results),undefined)
  }
})

test('mute cancels a pending resume; storage and audio failures are nonfatal',async()=>{
  const f=fixture()
  const denied=()=>{throw Error('blocked')}
  const audio=createSounds({...f.options,storage:denied})
  audio.toggle()
  assert.equal(audio.enabled,true)
  let resolve
  f.ctx.state='suspended'
  f.ctx.resume=()=>new Promise(done=>{resolve=done})
  const pending=audio.gesture('key')
  audio.toggle()
  resolve()
  await pending
  assert.deepEqual(f.notes,[])
  for(const open of [denied,()=>({state:'suspended',resume:async()=>denied()})]){
    let errors=0
    const blocked=createSounds({open,storage:denied,unavailable:()=>errors++})
    blocked.toggle()
    await new Promise(resolve=>setImmediate(resolve))
    assert.equal(errors,1)
    assert.equal(blocked.enabled,false)
  }
})
